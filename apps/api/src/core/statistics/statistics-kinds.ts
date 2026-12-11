import {
  ARRIVAL_CHANNELS,
  ArrivalChannel,
} from '@b2b-catalog-platform/shared/core/statistics';

/** Where one visit began, as the day's totals keep it. */
export interface ArrivalSource {
  readonly channel: ArrivalChannel;
  /** The engine, network, site or campaign source; empty for a direct visit. */
  readonly source: string;
}

/** The tally kind for a visit that began; its key is `channel:source`. */
export const ARRIVAL_KIND = 'arrival';

export function arrivalKey({ channel, source }: ArrivalSource): string {
  return `${channel}:${source}`;
}

/** The key read back; null for one no channel names any more. */
export function readArrivalKey(key: string): ArrivalSource | null {
  const colon = key.indexOf(':');
  const channel = key.slice(0, colon);
  return colon > 0 && (ARRIVAL_CHANNELS as readonly string[]).includes(channel)
    ? { channel: channel as ArrivalChannel, source: key.slice(colon + 1) }
    : null;
}
