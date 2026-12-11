import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';

import { env } from '../env';

/** The shared endpoint: it passes each notice on to every engine taking part. */
const ENDPOINT = 'https://api.indexnow.org/indexnow';
/** The protocol's ceiling for one notice. */
const MAX_URLS = 10_000;
/** Long enough that an exchange's writes land in one notice. */
const FLUSH_INTERVAL_MS = 60_000;

/** A refusal that a later notice would meet again: dropped, not retried. */
const FINAL_REFUSALS = new Set([400, 403, 422]);

/** The one call the notifier makes; a spec stands in for `fetch`. */
export type Post = (url: string, init: RequestInit) => Promise<Response>;

export interface IndexNowSettings {
  /** Without a trailing slash. */
  origin: string;
  key: string;
}

/** Only an indexable deployment that has a key announces anything. */
export function indexNowSettings(): IndexNowSettings | null {
  if (env.SEO_INDEXABLE !== 'true' || !env.INDEXNOW_KEY || !env.APP_ORIGIN) {
    return null;
  }
  return {
    origin: env.APP_ORIGIN.replace(/\/+$/, ''),
    key: env.INDEXNOW_KEY,
  };
}

/**
 * Tells search engines which of the shop's addresses changed (NFR-SEO-08).
 * Paths are gathered and sent once a minute, so an exchange that touches a
 * thousand products makes one notice. In memory: a restart loses at most a
 * minute's, which the sitemap still covers. A failure is logged and the
 * paths are kept for the next round, unless the engine refused them outright.
 */
@Injectable()
export class IndexNow implements OnApplicationShutdown {
  private readonly logger = new Logger('IndexNow');
  private readonly pending = new Set<string>();
  private readonly timer: ReturnType<typeof setInterval> | null;
  private sending = false;

  constructor(
    private readonly settings: IndexNowSettings | null,
    private readonly post: Post = fetch,
  ) {
    this.timer = settings
      ? setInterval(() => void this.flush(), FLUSH_INTERVAL_MS)
      : null;
    this.timer?.unref?.();
  }

  /** Root-relative paths, such as `/product/espresso`, after the write that
   * changed them has committed. */
  announce(paths: Iterable<string>): void {
    if (!this.settings) return;
    for (const path of paths) this.pending.add(path);
  }

  async flush(): Promise<void> {
    if (!this.settings || this.sending || this.pending.size === 0) return;
    this.sending = true;
    const batch = [...this.pending].slice(0, MAX_URLS);
    for (const path of batch) this.pending.delete(path);
    try {
      const status = await this.send(this.settings, batch);
      if (status >= 200 && status < 300) {
        this.logger.log(`Announced ${batch.length} changed address(es)`);
      } else if (FINAL_REFUSALS.has(status)) {
        this.logger.warn(`Notice refused with ${status}; dropped`);
      } else {
        this.keep(batch, `answered ${status}`);
      }
    } catch (error) {
      this.keep(batch, `unreachable: ${(error as Error).message}`);
    } finally {
      this.sending = false;
    }
  }

  onApplicationShutdown(): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    return this.flush();
  }

  private keep(batch: readonly string[], why: string): void {
    for (const path of batch) this.pending.add(path);
    this.logger.warn(`Notice not sent, ${why}; kept for the next round`);
  }

  private async send(
    { origin, key }: IndexNowSettings,
    paths: readonly string[],
  ): Promise<number> {
    const response = await this.post(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: new URL(origin).host,
        key,
        keyLocation: `${origin}/${key}.txt`,
        urlList: paths.map((path) => `${origin}${path}`),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    return response.status;
  }
}
