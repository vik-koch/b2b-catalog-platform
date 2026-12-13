import { TestBed } from '@angular/core/testing';

import { ArrivalReport } from '@b2b-catalog-platform/shared/admin/statistics';
import { ARRIVAL_CHANNELS } from '@b2b-catalog-platform/shared/core/statistics';
import type { DeploymentConfigFile } from '@b2b-catalog-platform/shared/deployment';

import { DEPLOYMENT_CONFIG } from '../../platform/config/deployment-config';
import { ArrivalsCard } from './arrivals-card';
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
        { source: 'google', count: 5, campaigns: [] },
        { source: 'bing', count: 1, campaigns: [] },
      ],
    },
    { channel: 'direct', count: 3, sources: [] },
    {
      channel: 'ad',
      count: 2,
      sources: [
        {
          source: 'google',
          count: 2,
          campaigns: [
            { campaign: 'spring-sale', count: 1 },
            { campaign: 'autumn', count: 1 },
          ],
        },
      ],
    },
    ...emptyChannels().filter(
      ({ channel }) => !['search', 'direct', 'ad'].includes(channel),
    ),
  ],
  ...over,
});

const weeks13 = { from: '2026-09-17', to: '2026-12-10' };

async function render(
  answer: () => Promise<ArrivalReport>,
  arrivals = vi.fn(answer),
) {
  TestBed.configureTestingModule({
    imports: [ArrivalsCard],
    providers: [
      { provide: ADMIN_STATISTICS_TEXT, useValue: text },
      { provide: DEPLOYMENT_CONFIG, useValue: config },
      { provide: StatisticsService, useValue: { arrivals } },
    ],
  });
  const fixture = TestBed.createComponent(ArrivalsCard);
  fixture.componentRef.setInput('period', weeks13);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement, arrivals };
}

describe('ArrivalsCard', () => {
  it('asks for the period it is given', async () => {
    const { arrivals } = await render(async () => report());

    expect(arrivals).toHaveBeenCalledWith(weeks13);
  });

  it('keeps the last figures in place while the next period loads', async () => {
    let release: (value: ArrivalReport) => void = () => undefined;
    const arrivals = vi
      .fn()
      .mockResolvedValueOnce(report())
      .mockReturnValueOnce(new Promise((resolve) => (release = resolve)));
    const { el, fixture } = await render(async () => report(), arrivals);

    fixture.componentRef.setInput('period', {
      from: '2026-06-18',
      to: '2026-12-10',
    });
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
      text.arrivals.total.replace('{count}', '11'),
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
      text.arrivals.total.replace('{count}', '11'),
    );
  });

  it('lists the campaigns beside their source, and none where untagged', async () => {
    const { el } = await render(async () => report());

    const lines = [...el.querySelectorAll('app-ranked-list > ul > li')];
    const ad = lines.find((line) =>
      line.textContent?.includes(text.arrivals.channels.ad),
    );
    expect(
      ad?.querySelector('ul')?.textContent?.replace(/\s+/g, ' '),
    ).toContain('google 2 (spring-sale 1, autumn 1)');
    // Each campaign stays with its count when the line wraps.
    expect(ad?.textContent).toContain('spring-sale\u00a01');
    expect(lines[0].textContent).not.toContain('(');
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
    expect(el.textContent).toContain(text.arrivals.tagging.campaign);
  });
});
