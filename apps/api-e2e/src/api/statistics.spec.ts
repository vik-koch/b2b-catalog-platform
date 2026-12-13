import { hash } from '@node-rs/argon2';
import axios from 'axios';
import { Client } from 'pg';

import { consentVersion } from '../support/consent';
import { requireEnv } from '../support/env';

const ADMIN_EMAIL = 'e2e-statistics-admin@example.com';
const MANAGER_EMAIL = 'e2e-statistics-manager@example.com';
const PASSWORD = 'e2e-statistics-password';
const REGISTRANT_EMAIL = `e2e-statistics-registrant-${Date.now()}@example.com`;

async function login(email: string): Promise<string> {
  const res = await axios.post('/auth/login', { email, password: PASSWORD });
  const cookie = (res.headers['set-cookie'] as string[] | undefined)
    ?.find((c) => c.startsWith('session='))
    ?.split(';')[0];
  if (!cookie) throw new Error('login did not return a session cookie');
  return cookie;
}

/** A day either side of today, so the shop's zone cannot put today outside. */
function aroundToday(): { from: string; to: string } {
  const day = (offset: number) =>
    new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  return { from: day(-1), to: day(1) };
}

describe('statistics (FR-ADM-24)', () => {
  let client: Client;
  let adminCookie: string;
  let managerCookie: string;

  beforeAll(async () => {
    client = new Client({ connectionString: requireEnv('DATABASE_URL') });
    await client.connect();
    await client.query(
      `DELETE FROM daily_counts WHERE kind IN ('arrival', 'arrival-campaign', 'search', 'search-empty', 'search-suggested')`,
    );
    const passwordHash = await hash(PASSWORD);
    for (const [email, role] of [
      [ADMIN_EMAIL, 'admin'],
      [MANAGER_EMAIL, 'manager'],
    ] as const) {
      await client.query('DELETE FROM users WHERE email = $1', [email]);
      await client.query(
        `INSERT INTO users (email, "passwordHash", role, status)
         VALUES ($1, $2, $3, 'active')`,
        [email, passwordHash, role],
      );
    }
    adminCookie = await login(ADMIN_EMAIL);
    managerCookie = await login(MANAGER_EMAIL);
  });

  afterAll(async () => {
    await client.query(
      `DELETE FROM daily_counts WHERE kind IN ('arrival', 'arrival-campaign', 'search', 'search-empty', 'search-suggested')`,
    );
    await client.query('DELETE FROM users WHERE email = ANY($1)', [
      [ADMIN_EMAIL, MANAGER_EMAIL, REGISTRANT_EMAIL],
    ]);
    await client.end();
  });

  it('adds arrivals to the day’s totals, leaving staff out', async () => {
    const send = (body: object, cookie?: string) =>
      axios.post('/statistics/arrival', body, {
        headers: cookie ? { Cookie: cookie } : {},
      });

    await send({ referrerHost: 'www.google.de' });
    await send({ referrerHost: 'www.google.com' });
    await send({
      referrerHost: 'www.google.com',
      source: 'google',
      medium: 'maps',
      campaign: 'Opening-Week',
    });
    await send({});
    await send({ referrerHost: 'www.google.de' }, adminCookie);
    await send({ referrerHost: 'www.google.de' }, managerCookie);

    const rows = await client.query(
      `SELECT key, sum(count)::int AS count FROM daily_counts
       WHERE kind = 'arrival' GROUP BY key ORDER BY key`,
    );
    expect(rows.rows).toEqual([
      { key: 'direct:', count: 1 },
      { key: 'map:google', count: 1 },
      { key: 'search:google', count: 2 },
    ]);
    const campaigns = await client.query(
      `SELECT key, sum(count)::int AS count FROM daily_counts
       WHERE kind = 'arrival-campaign' GROUP BY key`,
    );
    expect(campaigns.rows).toEqual([
      { key: '["map","google","opening-week"]', count: 1 },
    ]);
  });

  it('reports them by channel and day to an admin', async () => {
    const res = await axios.get('/admin/statistics/arrivals', {
      params: aroundToday(),
      headers: { Cookie: adminCookie },
    });

    expect(res.status).toBe(200);
    const search = res.data.channels.find(
      (line: { channel: string }) => line.channel === 'search',
    );
    expect(search).toEqual({
      channel: 'search',
      count: 2,
      sources: [{ source: 'google', count: 2, campaigns: [] }],
    });
    const map = res.data.channels.find(
      (line: { channel: string }) => line.channel === 'map',
    );
    expect(map.sources).toEqual([
      {
        source: 'google',
        count: 1,
        campaigns: [{ campaign: 'opening-week', count: 1 }],
      },
    ]);
    expect(res.data.unit).toBe('day');
    const daily = res.data.series.reduce(
      (sum: number, day: { arrivals: number }) => sum + day.arrivals,
      0,
    );
    expect(daily).toBe(4);
  });

  it('reports a long period by the week', async () => {
    const { to } = aroundToday();
    const from = new Date(Date.now() - 100 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const res = await axios.get('/admin/statistics/arrivals', {
      params: { from, to },
      headers: { Cookie: adminCookie },
    });

    expect(res.data.unit).toBe('week');
    const weekly = res.data.series.reduce(
      (sum: number, week: { arrivals: number }) => sum + week.arrivals,
      0,
    );
    expect(weekly).toBe(4);
  });

  it('counts an ad network’s click as an ad', async () => {
    await axios.post('/statistics/arrival', {
      referrerHost: 'www.google.com',
      adNetwork: 'google',
    });

    const rows = await client.query(
      `SELECT count::int FROM daily_counts WHERE kind = 'arrival' AND key = 'ad:google'`,
    );
    expect(rows.rows).toEqual([{ count: 1 }]);
  });

  it('counts searches by their query and reports them to an admin', async () => {
    const search = (
      query: string,
      results: number,
      { cookie, via }: { cookie?: string; via?: string } = {},
    ) =>
      axios.post(
        '/statistics/search',
        { query, results, via },
        { headers: cookie ? { Cookie: cookie } : {} },
      );
    await search('Espresso', 4);
    await search('  espresso ', 4, { via: 'suggestions' });
    await search('grinder', 2, { via: 'suggestions' });
    await search('esspreso', 0);
    await search('esspreso', 0, { cookie: adminCookie });

    const res = await axios.get('/admin/statistics/searches', {
      params: { ...aroundToday(), queries: 2 },
      headers: { Cookie: adminCookie },
    });

    // Of the two counted once, the tie goes to the query first in order.
    expect(res.data).toEqual({
      keptDays: 90,
      searches: 4,
      suggested: 2,
      queries: {
        ranked: [
          { query: 'espresso', count: 2 },
          { query: 'esspreso', count: 1 },
        ],
        distinct: 3,
      },
      empty: { ranked: [{ query: 'esspreso', count: 1 }], distinct: 1 },
    });
  });

  it('refuses a list read deeper than allowed', async () => {
    const res = await axios.get('/admin/statistics/searches', {
      params: { ...aroundToday(), empty: 1001 },
      headers: { Cookie: adminCookie },
      validateStatus: () => true,
    });

    expect(res.status).toBe(400);
  });

  it('counts registrations and inquiries as they arrive, beside the orders', async () => {
    const figures = async () =>
      (
        await axios.get('/admin/statistics/figures', {
          params: aroundToday(),
          headers: { Cookie: adminCookie },
        })
      ).data;
    // Other suites register and write in at the same time, so by how much
    // each grew at least, never to what.
    const before = await figures();

    await axios.post('/auth/register', {
      consentVersion: await consentVersion('account'),
      email: REGISTRANT_EMAIL,
      firstName: 'Ada',
      lastName: 'Lovelace',
      phone: '+494076543210',
      customerType: 'person',
    });
    await axios.post('/inquiry', {
      consentVersion: await consentVersion('contact'),
      name: 'Jane Doe',
      email: 'jane@example.com',
      preferredContact: 'email',
      message: 'Do you deliver to Altona?',
    });
    const after = await figures();

    expect(after.registrations - before.registrations).toBeGreaterThanOrEqual(
      1,
    );
    expect(after.inquiries - before.inquiries).toBeGreaterThanOrEqual(1);
    expect(after.orders).toBeGreaterThanOrEqual(before.orders);
    expect(after.countedSince).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('refuses the report to a manager', async () => {
    const res = await axios.get('/admin/statistics/arrivals', {
      params: aroundToday(),
      headers: { Cookie: managerCookie },
      validateStatus: () => true,
    });

    expect(res.status).toBe(403);
  });

  it('refuses a period that ends before it starts', async () => {
    const res = await axios.get('/admin/statistics/arrivals', {
      params: { from: '2026-12-10', to: '2026-12-01' },
      headers: { Cookie: adminCookie },
      validateStatus: () => true,
    });

    expect(res.status).toBe(400);
  });
});
