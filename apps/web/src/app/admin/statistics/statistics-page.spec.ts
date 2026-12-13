import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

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

const noRanking = { ranked: [], distinct: 0 };

function service() {
  return {
    figures: vi.fn(async () => ({
      orders: 0,
      registrations: 0,
      inquiries: 0,
      countedSince: null,
    })),
    interest: vi.fn(async () => ({
      productOpenings: 0,
      categoryOpenings: 0,
      products: noRanking,
      categories: noRanking,
    })),
    arrivals: vi.fn(async () => ({ unit: 'day', series: [], channels: [] })),
    searches: vi.fn(async () => ({
      keptDays: 90,
      searches: 0,
      suggested: 0,
      queries: noRanking,
      empty: noRanking,
    })),
  };
}

async function render(view?: string, period?: string) {
  const statistics = service();
  TestBed.configureTestingModule({
    imports: [StatisticsPage],
    providers: [
      provideRouter([]),
      { provide: ADMIN_STATISTICS_TEXT, useValue: text },
      { provide: DEPLOYMENT_CONFIG, useValue: config },
      { provide: StatisticsService, useValue: statistics },
    ],
  });
  const fixture = TestBed.createComponent(StatisticsPage);
  fixture.componentRef.setInput('view', view);
  fixture.componentRef.setInput('period', period);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement, statistics };
}

function pick(el: HTMLElement, key: string): void {
  const select = el.querySelector('select') as HTMLSelectElement;
  select.value = key;
  select.dispatchEvent(new Event('change'));
}

const current = (el: HTMLElement) =>
  el.querySelector('nav [aria-current="page"]')?.textContent?.trim();

describe('StatisticsPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-10T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('opens on the overview: the shop’s figures, then what was opened', async () => {
    const { el, statistics } = await render();

    expect(current(el)).toBe(text.views.overview);
    expect(el.querySelector('app-figures-card')).not.toBeNull();
    expect(el.querySelector('app-interest-cards')).not.toBeNull();
    expect(statistics.arrivals).not.toHaveBeenCalled();
    expect(statistics.searches).not.toHaveBeenCalled();
  });

  it.each([
    ['arrivals', 'app-arrivals-card', 'arrivals'],
    ['searches', 'app-searches-cards', 'searches'],
  ] as const)(
    'shows the view the address names: %s',
    async (view, card, read) => {
      const { el, statistics } = await render(view);

      expect(current(el)).toBe(text.views[view]);
      expect(el.querySelector(card)).not.toBeNull();
      expect(el.querySelector('app-figures-card')).toBeNull();
      expect(statistics[read]).toHaveBeenCalledOnce();
      expect(statistics.figures).not.toHaveBeenCalled();
    },
  );

  it('shows the overview for a view it does not know', async () => {
    const { el } = await render('elsewhere');

    expect(current(el)).toBe(text.views.overview);
  });

  it('links each view, the overview without a parameter', async () => {
    const { el } = await render('searches');

    const links = [...el.querySelectorAll('nav a')].map((link) =>
      link.getAttribute('href'),
    );
    expect(links).toEqual(['/', '/?view=arrivals', '/?view=searches']);
  });

  it('keeps the view shown until the next one has its figures', async () => {
    const { el, fixture, statistics } = await render();
    let answer: (value: unknown) => void = () => undefined;
    statistics.arrivals.mockReturnValueOnce(
      new Promise((resolve) => (answer = resolve)) as never,
    );

    fixture.componentRef.setInput('view', 'arrivals');
    fixture.detectChanges();

    // The switch answers at once; the overview stays until the visits load.
    expect(current(el)).toBe(text.views.arrivals);
    const shown = () =>
      [...el.querySelectorAll<HTMLElement>('[appreportgroup]')]
        .filter((pane) => !pane.hidden)
        .map((pane) => pane.firstElementChild?.tagName.toLowerCase());
    expect(shown()).toEqual(['app-figures-card']);

    answer({ unit: 'day', series: [], channels: [] });
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(shown()).toEqual(['app-arrivals-card']);
    expect(el.querySelector('app-figures-card')).toBeNull();
  });

  it('asks for the last 28 days up to today', async () => {
    const { el, statistics } = await render();

    expect((el.querySelector('select') as HTMLSelectElement).value).toBe(
      'days-28',
    );
    expect(statistics.figures).toHaveBeenCalledWith({
      from: '2026-11-13',
      to: '2026-12-10',
    });
  });

  it.each([
    ['today', '2026-12-10'],
    ['days-7', '2026-12-04'],
    ['weeks-13', '2026-09-17'],
  ])('asks again for the period picked: %s', async (key, from) => {
    const { el, fixture, statistics } = await render();

    pick(el, key);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(statistics.figures).toHaveBeenLastCalledWith({
      from,
      to: '2026-12-10',
    });
  });

  it('opens on the period the address names', async () => {
    const { el, statistics } = await render(undefined, 'weeks-13');

    expect((el.querySelector('select') as HTMLSelectElement).value).toBe(
      'weeks-13',
    );
    expect(statistics.figures).toHaveBeenCalledWith({
      from: '2026-09-17',
      to: '2026-12-10',
    });
  });

  it('opens on the default for a period it does not know', async () => {
    const { el } = await render(undefined, 'days-3');

    expect((el.querySelector('select') as HTMLSelectElement).value).toBe(
      'days-28',
    );
  });

  // So a step back from a page linked off the statistics returns to it.
  it('writes the period picked into the address, the default as none', async () => {
    const { el, fixture } = await render('arrivals');
    const router = TestBed.inject(Router);

    pick(el, 'days-7');
    await fixture.whenStable();
    expect(router.url).toBe('/?period=days-7');

    pick(el, 'days-28');
    await fixture.whenStable();
    expect(router.url).toBe('/');
  });

  it('keeps the period in the view links', async () => {
    const { el, fixture } = await render();

    pick(el, 'days-7');
    await fixture.whenStable();
    fixture.detectChanges();

    const links = [...el.querySelectorAll('nav a')].map((link) =>
      link.getAttribute('href'),
    );
    expect(links).toEqual([
      '/?period=days-7',
      '/?period=days-7&view=arrivals',
      '/?period=days-7&view=searches',
    ]);
  });

  it('keeps the period picked when the view changes', async () => {
    const { el, fixture, statistics } = await render();

    pick(el, 'days-7');
    fixture.detectChanges();
    fixture.componentRef.setInput('view', 'arrivals');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(statistics.arrivals).toHaveBeenCalledWith({
      from: '2026-12-04',
      to: '2026-12-10',
    });
  });
});
