import { Injectable } from '@nestjs/common';

import {
  ArrivalReport,
  StatisticsPeriod,
} from '@b2b-catalog-platform/shared/admin/statistics';
import {
  ARRIVAL_CAMPAIGNS_PER_SOURCE,
  ARRIVAL_CHANNELS,
  ARRIVAL_SOURCES_PER_CHANNEL,
  ArrivalChannel,
} from '@b2b-catalog-platform/shared/core/statistics';

import {
  ARRIVAL_CAMPAIGN_KIND,
  ARRIVAL_KIND,
  readArrivalCampaignKey,
  readArrivalKey,
} from '../../core/statistics/statistics-kinds';
import { periodSeries } from '../../core/statistics/statistics-series';
import { DailyTally } from '../../platform/tally/daily-tally';

interface Campaign {
  readonly campaign: string;
  readonly count: number;
}

/** Arrivals by day or week, and by channel, source and campaign, over a
 * period (FR-ADM-24). */
@Injectable()
export class ArrivalReporter {
  constructor(private readonly tally: DailyTally) {}

  async report({ from, to }: StatisticsPeriod): Promise<ArrivalReport> {
    const { unit, starts, days } = periodSeries(from, to);
    const [perStep, perKey, perCampaign] = await Promise.all([
      this.tally.series(ARRIVAL_KIND, days, unit),
      this.tally.totals(ARRIVAL_KIND, days),
      this.tally.totals(ARRIVAL_CAMPAIGN_KIND, days),
    ]);

    const byStart = new Map(perStep.map(({ start, count }) => [start, count]));
    const channels = new Map<ArrivalChannel, Map<string, number>>(
      ARRIVAL_CHANNELS.map((channel) => [channel, new Map()]),
    );
    for (const { key, count } of perKey) {
      const read = readArrivalKey(key);
      if (!read) continue;
      const sources = channels.get(read.channel) as Map<string, number>;
      sources.set(read.source, (sources.get(read.source) ?? 0) + count);
    }
    const campaigns = new Map<ArrivalChannel, Map<string, Campaign[]>>();
    for (const { key, count } of perCampaign) {
      const read = readArrivalCampaignKey(key);
      if (!read) continue;
      const bySource = campaigns.get(read.channel) ?? new Map();
      campaigns.set(read.channel, bySource);
      bySource.set(read.source, [
        ...(bySource.get(read.source) ?? []),
        { campaign: read.campaign, count },
      ]);
    }

    return {
      unit,
      series: starts.map((start) => ({
        start,
        arrivals: byStart.get(start) ?? 0,
      })),
      channels: [...channels]
        .map(([channel, sources]) => ({
          channel,
          count: [...sources.values()].reduce((sum, n) => sum + n, 0),
          // A direct visit has no source to list.
          sources: [...sources]
            .filter(([source]) => source !== '')
            .map(([source, count]) => ({
              source,
              count,
              campaigns: (campaigns.get(channel)?.get(source) ?? [])
                .sort(
                  (a, b) =>
                    b.count - a.count || a.campaign.localeCompare(b.campaign),
                )
                .slice(0, ARRIVAL_CAMPAIGNS_PER_SOURCE),
            }))
            .sort(
              (a, b) => b.count - a.count || a.source.localeCompare(b.source),
            )
            .slice(0, ARRIVAL_SOURCES_PER_CHANNEL),
        }))
        // Stable: a tie keeps the channels' own order.
        .sort((a, b) => b.count - a.count),
    };
  }
}
