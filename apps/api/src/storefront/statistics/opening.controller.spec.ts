import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';

import { SignedInAs, withSession } from '../../platform/auth/session.fixture';
import { DRIZZLE } from '../../platform/db/database.module';
import { DailyTally } from '../../platform/tally/daily-tally';
import { OpeningController } from './opening.controller';

const BOT =
  'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)';

describe('OpeningController', () => {
  let app: INestApplication;
  let baseUrl: string;
  const tally = { add: vi.fn(async () => undefined) };
  let signedInAs: SignedInAs | null = null;
  /** The ids the stubbed catalog holds, by slug. */
  const known: Record<string, string> = {
    'hafen-espresso': 'product-1',
    'coffee-beans': 'category-1',
  };
  let asked: string[] = [];
  const db = {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: async () => {
            const id = known[asked.at(-1) ?? ''];
            return id ? [{ id }] : [];
          },
        }),
      }),
    }),
  };

  beforeAll(async () => {
    const moduleRef = await withSession(
      Test.createTestingModule({
        controllers: [OpeningController],
        providers: [
          { provide: DailyTally, useValue: tally },
          { provide: DRIZZLE, useValue: db },
        ],
      })
        // The rate limits have their own spec.
        .overrideGuard(ThrottlerGuard)
        .useValue({ canActivate: () => true }),
      () => signedInAs,
    ).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.listen(0);
    baseUrl = await app.getUrl();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    signedInAs = null;
    asked = [];
    tally.add.mockClear();
  });

  const send = (
    body: { page?: string; slug?: string },
    userAgent = 'Mozilla/5.0 Firefox/146.0',
  ) => {
    if (body.slug) asked.push(body.slug);
    return fetch(`${baseUrl}/api/statistics/opening`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'user-agent': userAgent },
      body: JSON.stringify(body),
    });
  };

  it('counts a product page under the product it names', async () => {
    const response = await send({ page: 'product', slug: 'hafen-espresso' });

    expect(response.status).toBe(200);
    expect(tally.add.mock.calls).toEqual([['product-opened', 'product-1']]);
  });

  it('counts a category page under the category it names', async () => {
    await send({ page: 'category', slug: 'coffee-beans' });

    expect(tally.add.mock.calls).toEqual([['category-opened', 'category-1']]);
  });

  it('leaves out a crawler that runs the page', async () => {
    const response = await send(
      { page: 'product', slug: 'hafen-espresso' },
      BOT,
    );

    expect(response.status).toBe(200);
    expect(tally.add).not.toHaveBeenCalled();
  });

  it('counts nothing for a slug that names no record, and answers the same', async () => {
    const response = await send({ page: 'product', slug: 'gone' });

    expect(response.status).toBe(200);
    expect(tally.add).not.toHaveBeenCalled();
  });

  it('leaves staff out and answers the same', async () => {
    signedInAs = { id: 'staff-1', role: 'admin' };

    const response = await send({ page: 'product', slug: 'hafen-espresso' });

    expect(response.status).toBe(200);
    expect(tally.add).not.toHaveBeenCalled();
  });

  it('refuses a page of another kind', async () => {
    const response = await send({ page: 'search', slug: 'hafen-espresso' });

    expect(response.status).toBe(400);
    expect(tally.add).not.toHaveBeenCalled();
  });
});
