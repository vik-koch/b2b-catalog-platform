import { Inject, Injectable } from '@nestjs/common';
import { SQL, sql } from 'drizzle-orm';

import {
  InterestReport,
  StatisticsPeriod,
} from '@b2b-catalog-platform/shared/admin/statistics';
import { OpenedPage } from '@b2b-catalog-platform/shared/core/statistics';

import { OPENED_KINDS } from '../../core/statistics/statistics-kinds';
import { periodSeries } from '../../core/statistics/statistics-series';
import { SHOP_TIME_ZONE } from '../../platform/config/deployment-config';
import { Database } from '../../platform/db/database';
import { DRIZZLE } from '../../platform/db/database.module';
import { DailyTally } from '../../platform/tally/daily-tally';

/** A period, and how deep each list is read. */
export interface InterestRead extends StatisticsPeriod {
  readonly products: number;
  readonly categories: number;
}

type Opened = {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly opened: number;
};

// Written out, not through the schema's columns: a column inside a `sql`
// template renders unqualified, and these queries join tables sharing names.
const TABLES: Record<OpenedPage, SQL> = {
  product: sql.raw('products'),
  category: sql.raw('categories'),
};

/**
 * The products and categories whose pages were opened most over a period,
 * each beside the orders placed in it that held it (FR-ADM-24): for a
 * category, a product in it or below it. Read from the orders, whatever
 * became of them, so an order from an external system counts too. A record
 * gone from the catalog has no name left to show, and is in no list.
 */
@Injectable()
export class InterestReporter {
  constructor(
    private readonly tally: DailyTally,
    @Inject(DRIZZLE) private readonly db: Database,
    @Inject(SHOP_TIME_ZONE) private readonly timeZone: string,
  ) {}

  async report(read: InterestRead): Promise<InterestReport> {
    // The same days the arrivals read, so all answer for one period.
    const { starts, end } = periodSeries(read.from, read.to);
    const days = { from: starts[0], end };
    const [products, categories, productTotal, categoryTotal] =
      await Promise.all([
        this.list('product', days, read.products),
        this.list('category', days, read.categories),
        this.tally.summary(OPENED_KINDS.product, days.from, days.end),
        this.tally.summary(OPENED_KINDS.category, days.from, days.end),
      ]);
    return {
      productOpenings: productTotal.count,
      categoryOpenings: categoryTotal.count,
      products,
      categories,
    };
  }

  private async list(page: OpenedPage, days: Days, limit: number) {
    const [opened, distinct] = await Promise.all([
      this.opened(page, days, limit),
      this.distinct(page, days),
    ]);
    const ids = opened.map(({ id }) => id);
    const ordered =
      page === 'product'
        ? await this.productOrders(ids, days)
        : await this.categoryOrders(ids, days);
    return {
      ranked: opened.map(({ id, slug, name, opened }) => ({
        slug,
        name,
        count: opened,
        ordered: ordered.get(id) ?? 0,
      })),
      distinct,
    };
  }

  /** The most opened first; a tie by the slug, so a deeper read repeats the
   * order of a shallower one. */
  private async opened(
    page: OpenedPage,
    { from, end }: Days,
    limit: number,
  ): Promise<Opened[]> {
    const { rows } = await this.db.execute<Opened>(sql`
      SELECT r.id, r.slug, r.name, sum(dc.count)::int AS opened
      FROM daily_counts dc
      JOIN ${TABLES[page]} r ON r.id::text = dc.key
      WHERE dc.kind = ${OPENED_KINDS[page]} AND dc.day BETWEEN ${from} AND ${end}
      GROUP BY r.id
      ORDER BY opened DESC, r.slug ASC
      LIMIT ${limit}`);
    return rows;
  }

  private async distinct(page: OpenedPage, { from, end }: Days) {
    const { rows } = await this.db.execute<{ held: number }>(sql`
      SELECT count(DISTINCT r.id)::int AS held
      FROM daily_counts dc
      JOIN ${TABLES[page]} r ON r.id::text = dc.key
      WHERE dc.kind = ${OPENED_KINDS[page]} AND dc.day BETWEEN ${from} AND ${end}`);
    return rows[0]?.held ?? 0;
  }

  private async productOrders(ids: readonly string[], days: Days) {
    if (!ids.length) return new Map<string, number>();
    const { rows } = await this.db.execute<{ id: string; ordered: number }>(sql`
      SELECT i."productId" AS id, count(DISTINCT o.id)::int AS ordered
      FROM orders o
      JOIN order_items i ON i."revisionId" = o."currentRevisionId"
      WHERE i."productId" IN (${listOf(ids)}) AND ${this.placedIn(days)}
      GROUP BY i."productId"`);
    return new Map(rows.map(({ id, ordered }) => [id, ordered]));
  }

  private async categoryOrders(ids: readonly string[], days: Days) {
    if (!ids.length) return new Map<string, number>();
    const { rows } = await this.db.execute<{ id: string; ordered: number }>(sql`
      WITH RECURSIVE tree (root, id) AS (
        SELECT c.id, c.id FROM categories c WHERE c.id IN (${listOf(ids)})
        UNION ALL
        SELECT t.root, c.id FROM categories c JOIN tree t ON c."parentId" = t.id
      )
      SELECT t.root AS id, count(DISTINCT o.id)::int AS ordered
      FROM tree t
      JOIN products p ON p."categoryId" = t.id
      JOIN order_items i ON i."productId" = p.id
      JOIN orders o ON o."currentRevisionId" = i."revisionId"
      WHERE ${this.placedIn(days)}
      GROUP BY t.root`);
    return new Map(rows.map(({ id, ordered }) => [id, ordered]));
  }

  /** An order placed on one of the days, as the shop's calendar has them. */
  private placedIn({ from, end }: Days): SQL {
    return sql`(o."createdAt" AT TIME ZONE ${this.timeZone})::date BETWEEN ${from}::date AND ${end}::date`;
  }
}

interface Days {
  readonly from: string;
  readonly end: string;
}

function listOf(ids: readonly string[]): SQL {
  return sql.join(
    ids.map((id) => sql`${id}::uuid`),
    sql`, `,
  );
}
