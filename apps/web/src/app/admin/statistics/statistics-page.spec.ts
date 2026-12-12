import { TestBed } from '@angular/core/testing';

import { ArrivalReport } from '@b2b-catalog-platform/shared/admin/statistics';
import { ARRIVAL_CHANNELS } from '@b2b-catalog-platform/shared/core/statistics';
import type { DeploymentConfigFile } from '@b2b-catalog-platform/shared/deployment';

import { DEPLOYMENT_CONFIG } from '../../platform/config/deployment-config';
import { StatisticsPage } from './statistics-page';
import { ADMIN_STATISTICS_TEXT } from './statistics-text';
import { defaultAdminStatisticsText } from './statistics-text.fixture';
import { StatisticsService } from './statistics.service';

const text = defaultAdminStatisticsText;

const config = {
  locale: 'en-GB',
  timeZone: 'Europe/Berlin',
  branding: { name: 'Test Shop', tagline: 'Test tagline' },
} as unknown as DeploymentConfigFile;

const emptyChannels = () =>
  ARRIVAL_CHANNELS.map((channel) => ({ channel, count: 0, sources: [] }));

const report = (over: Partial<ArrivalReport> = {}): ArrivalReport => ({
  unit: 'week',
  series: [
    { start: '2026-11-30', arrivals: 2 },
    { start: '2026-12-07', arrivals: 7 },
  ],
  channels: [
    {
      channel: 'search',
      count: 6,
      sources: [
        { source: 'google', count: 5 },
        { source: 'bing', count: 1 },
      ],
    },
    { channel: 'direct', count: 3, sources: [] },
    ...emptyChannels().filter(
      ({ channel }) => channel !== 'search' && channel !== 'direct',
    ),
  ],
  ...over,
});

async function render(
  answer: () => Promise<ArrivalReport>,
  arrivals = vi.fn(answer),
) {
  TestBed.configureTestingModule({
    imports: [StatisticsPage],
    providers: [
      { provide: ADMIN_STATISTICS_TEXT, useValue: text },
      { provide: DEPLOYMENT_CONFIG, useValue: config },
      {
        provide: StatisticsService,
        useValue: {
          arrivals,
          searches: async () => ({
            keptDays: 90,
            searches: 0,
            suggested: 0,
            queries: { ranked: [], distinct: 0 },
            empty: { ranked: [], distinct: 0 },
          }),
          figures: async () => ({
            orders: 0,
            registrations: 0,
            inquiries: 0,
            countedSince: null,
          }),
          interest: async () => ({
            productOpenings: 0,
            categoryOpenings: 0,
            products: { ranked: [], distinct: 0 },
            categories: { ranked: [], distinct: 0 },
          }),
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(StatisticsPage);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement, arrivals };
}

function pick(el: HTMLElement, key: string): void {
  const select = el.querySelector('select') as HTMLSelectElement;
  select.value = key;
  select.dispatchEvent(new Event('change'));
}

describe('StatisticsPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-10T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('asks for the last 28 days up to today', async () => {
    const { arrivals } = await render(async () => report());

    expect(arrivals).toHaveBeenCalledWith({
      from: '2026-11-13',
      to: '2026-12-10',
    });
  });

  it('shows the period it reads as picked', async () => {
    const { el } = await render(async () => report());

    expect((el.querySelector('select') as HTMLSelectElement).value).toBe(
      'days-28',
    );
  });

  it.each([
    ['today', '2026-12-10'],
    ['days-7', '2026-12-04'],
    ['weeks-13', '2026-09-17'],
  ])('asks again for the period picked: %s', async (key, from) => {
    const { el, fixture, arrivals } = await render(async () => report());

    pick(el, key);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(arrivals).toHaveBeenLastCalledWith({ from, to: '2026-12-10' });
  });

  it('keeps the last figures in place while the next period loads', async () => {
    let release: (value: ArrivalReport) => void = () => undefined;
    const arrivals = vi
      .fn()
      .mockResolvedValueOnce(report())
      .mockReturnValueOnce(new Promise((resolve) => (release = resolve)));
    const { el, fixture } = await render(async () => report(), arrivals);

    pick(el, 'weeks-13');
    fixture.detectChanges();

    expect(el.querySelectorAll('rect.fill-accent')).toHaveLength(2);
    expect(el.querySelector('[aria-busy="true"]')).not.toBeNull();

    release(report({ series: [{ start: '2026-12-07', arrivals: 7 }] }));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelector('[aria-busy="true"]')).toBeNull();
  });

  it('draws no chart for a single day, only its total', async () => {
    const { el } = await render(async () =>
      report({ unit: 'day', series: [{ start: '2026-12-10', arrivals: 9 }] }),
    );

    expect(el.querySelector('app-series-bars')).toBeNull();
    expect(el.textContent).toContain(
      text.arrivals.total.replace('{count}', '9'),
    );
  });

  it('names a day by its date alone', async () => {
    const { el } = await render(async () =>
      report({
        unit: 'day',
        series: [
          { start: '2026-12-09', arrivals: 2 },
          { start: '2026-12-10', arrivals: 7 },
        ],
      }),
    );

    expect(el.querySelector('table caption')?.textContent?.trim()).toBe(
      text.arrivals.perDay,
    );
    expect(el.querySelector('table tr')?.textContent?.trim()).toBe(
      '09/12/2026: 2',
    );
  });

  it('draws a bar per week and names each in the table', async () => {
    const { el } = await render(async () => report());

    expect(el.querySelectorAll('rect.fill-accent')).toHaveLength(2);
    const rows = [...el.querySelectorAll('table tr')].map((row) =>
      row.textContent?.trim(),
    );
    expect(rows).toEqual([
      `${text.arrivals.weekOf.replace('{date}', '30/11/2026')}: 2`,
      `${text.arrivals.weekOf.replace('{date}', '07/12/2026')}: 7`,
    ]);
  });

  it('lists the channels with their sources, a direct visit with none', async () => {
    const { el } = await render(async () => report());

    const lines = el.querySelectorAll('app-ranked-list > ul > li');
    expect(lines[0].textContent).toContain(text.arrivals.channels.search);
    expect(lines[0].textContent).toContain('google');
    expect(lines[1].textContent).toContain(text.arrivals.channels.direct);
    expect(lines[1].querySelector('ul')).toBeNull();
    expect(el.textContent).toContain(
      text.arrivals.total.replace('{count}', '9'),
    );
  });

  it('says so when nothing was counted, and draws nothing', async () => {
    const { el } = await render(async () =>
      report({
        series: [{ start: '2026-12-07', arrivals: 0 }],
        channels: emptyChannels(),
      }),
    );

    expect(el.textContent).toContain(text.arrivals.empty);
    expect(el.querySelector('app-series-bars')).toBeNull();
  });

  it('says so when the figures could not be read', async () => {
    const { el } = await render(() => Promise.reject(new Error('down')));

    expect(el.textContent).toContain(text.loadError);
  });

  it('shows how to tag a link for a map listing or an advertisement', async () => {
    const { el } = await render(async () => report());

    expect(el.textContent).toContain('utm_medium=maps');
    expect(el.textContent).toContain('utm_medium=cpc');
  });
});
