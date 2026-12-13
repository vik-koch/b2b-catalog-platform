import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';

import { SignedInAs, withSession } from '../../platform/auth/session.fixture';
import { DailyTally } from '../../platform/tally/daily-tally';
import { ArrivalController } from './arrival.controller';

const BOT =
  'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)';

describe('ArrivalController', () => {
  let app: INestApplication;
  let baseUrl: string;
  const tally = { add: vi.fn(async () => undefined) };
  let signedInAs: SignedInAs | null = null;

  beforeAll(async () => {
    const moduleRef = await withSession(
      Test.createTestingModule({
        controllers: [ArrivalController],
        providers: [{ provide: DailyTally, useValue: tally }],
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
    tally.add.mockClear();
  });

  const send = (body: object, userAgent = 'Mozilla/5.0 Firefox/146.0') =>
    fetch(`${baseUrl}/api/statistics/arrival`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'user-agent': userAgent },
      body: JSON.stringify(body),
    });

  it("counts a guest's arrival under its channel and source", async () => {
    const response = await send({ referrerHost: 'www.google.de' });

    expect(response.status).toBe(200);
    expect(tally.add).toHaveBeenCalledWith('arrival', 'search:google');
  });

  it('counts a signed-in customer as any visitor', async () => {
    signedInAs = { id: 'user-1', role: 'user' };

    await send({});

    expect(tally.add).toHaveBeenCalledWith('arrival', 'direct:');
  });

  it.each(['admin', 'manager'] as const)(
    'leaves out a %s and answers the same',
    async (role) => {
      signedInAs = { id: 'staff-1', role };

      const response = await send({ referrerHost: 'www.google.de' });

      expect(response.status).toBe(200);
      expect(tally.add).not.toHaveBeenCalled();
    },
  );

  it('counts a tagged campaign beside its source', async () => {
    await send({
      referrerHost: 'www.google.de',
      source: 'google',
      medium: 'cpc',
      campaign: 'Spring-Sale',
    });

    expect(tally.add.mock.calls).toEqual([
      ['arrival', 'ad:google'],
      ['arrival-campaign', '["ad","google","spring-sale"]'],
    ]);
  });

  it('leaves out a crawler that runs the page and answers the same', async () => {
    const response = await send({ referrerHost: 'www.bing.com' }, BOT);

    expect(response.status).toBe(200);
    expect(tally.add).not.toHaveBeenCalled();
  });

  it('refuses a field it does not know, so nothing else is sent', async () => {
    const response = await send({ page: '/checkout' });

    expect(response.status).toBe(400);
    expect(tally.add).not.toHaveBeenCalled();
  });
});
