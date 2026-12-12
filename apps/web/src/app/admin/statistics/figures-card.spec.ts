import { TestBed } from '@angular/core/testing';

import {
  FiguresReport,
  StatisticsPeriod,
} from '@b2b-catalog-platform/shared/admin/statistics';

import { DEPLOYMENT_CONFIG } from '../../platform/config/deployment-config';
import { defaultDeploymentConfig } from '../../platform/config/deployment-config.fixture';
import { FiguresCard } from './figures-card';
import { ADMIN_STATISTICS_TEXT } from './statistics-text';
import { defaultAdminStatisticsText } from './statistics-text.fixture';
import { StatisticsService } from './statistics.service';

const text = defaultAdminStatisticsText.figures;

const report = (over: Partial<FiguresReport> = {}): FiguresReport => ({
  orders: 14,
  registrations: 3,
  inquiries: 5,
  countedSince: '2026-12-01',
  ...over,
});

async function render(
  answer: () => Promise<FiguresReport>,
  period: StatisticsPeriod = { from: '2026-12-04', to: '2026-12-10' },
) {
  const figures = vi.fn(answer);
  TestBed.configureTestingModule({
    imports: [FiguresCard],
    providers: [
      { provide: ADMIN_STATISTICS_TEXT, useValue: defaultAdminStatisticsText },
      { provide: DEPLOYMENT_CONFIG, useValue: defaultDeploymentConfig },
      { provide: StatisticsService, useValue: { figures } },
    ],
  });
  const fixture = TestBed.createComponent(FiguresCard);
  fixture.componentRef.setInput('period', period);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return { el: fixture.nativeElement as HTMLElement, figures };
}

const tiles = (el: HTMLElement) =>
  [...el.querySelectorAll('dl > div')].map((tile) => [
    tile.querySelector('dt')?.textContent?.trim(),
    tile.querySelector('dd')?.textContent?.trim(),
  ]);

describe('FiguresCard', () => {
  it('asks for the period it is given', async () => {
    const { figures } = await render(async () => report());

    expect(figures).toHaveBeenCalledWith({
      from: '2026-12-04',
      to: '2026-12-10',
    });
  });

  it('shows the three figures, each under its name', async () => {
    const { el } = await render(async () => report());

    expect(tiles(el)).toEqual([
      [text.orders, '14'],
      [text.registrations, '3'],
      [text.inquiries, '5'],
    ]);
  });

  it('says from when the counted figures begin, only where the period starts before', async () => {
    const note = text.countedSince.split('{date}')[0];

    const after = await render(async () => report());
    expect(after.el.textContent).not.toContain(note);

    TestBed.resetTestingModule();
    const before = await render(async () => report(), {
      from: '2026-11-13',
      to: '2026-12-10',
    });
    expect(before.el.textContent).toContain(note);
  });

  it('says nothing of a first count before there is one', async () => {
    const { el } = await render(async () => report({ countedSince: null }));

    expect(el.textContent).not.toContain(text.countedSince.split('{date}')[0]);
  });

  it('says so when the figures could not be read', async () => {
    const { el } = await render(() => Promise.reject(new Error('down')));

    expect(el.textContent).toContain(defaultAdminStatisticsText.loadError);
  });
});
