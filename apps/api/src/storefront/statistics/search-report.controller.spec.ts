import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';

import { SignedInAs, withSession } from '../../platform/auth/session.fixture';
import { DailyTally } from '../../platform/tally/daily-tally';
import { SearchReportController } from './search-report.controller';

describe('SearchReportController', () => {
  let app: INestApplication;
  let baseUrl: string;
  const tally = { add: vi.fn(async () => undefined) };
  let signedInAs: SignedInAs | null = null;

  beforeAll(async () => {
    const moduleRef = await withSession(
      Test.createTestingModule({
        controllers: [SearchReportController],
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

  const send = (body: object) =>
    fetch(`${baseUrl}/api/statistics/search`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

  it('counts a search under the query as it ran', async () => {
    const response = await send({ query: '  Espresso   MACHINE ', results: 4 });

    expect(response.status).toBe(200);
    expect(tally.add.mock.calls).toEqual([['search', 'espresso machine']]);
  });

  it('counts a search that found nothing among the empty ones too', async () => {
    await send({ query: 'esspreso', results: 0 });

    expect(tally.add.mock.calls).toEqual([
      ['search', 'esspreso'],
      ['search-empty', 'esspreso'],
    ]);
  });

  it('counts a search that ended on a suggestion among those too', async () => {
    await send({ query: 'grinder', results: 0, via: 'suggestions' });

    expect(tally.add.mock.calls).toEqual([
      ['search', 'grinder'],
      ['search-empty', 'grinder'],
      ['search-suggested', 'grinder'],
    ]);
  });

  it('counts no query too short to run', async () => {
    const response = await send({ query: 'a', results: 0 });

    expect(response.status).toBe(200);
    expect(tally.add).not.toHaveBeenCalled();
  });

  it('leaves staff out and answers the same', async () => {
    signedInAs = { id: 'staff-1', role: 'manager' };

    const response = await send({ query: 'espresso', results: 0 });

    expect(response.status).toBe(200);
    expect(tally.add).not.toHaveBeenCalled();
  });

  it('refuses anything but the query and its count', async () => {
    const response = await send({ query: 'espresso', results: 1, page: 2 });

    expect(response.status).toBe(400);
    expect(tally.add).not.toHaveBeenCalled();
  });
});
