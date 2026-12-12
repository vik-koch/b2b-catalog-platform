import { Inject, Injectable } from '@nestjs/common';
import { SQL, sql } from 'drizzle-orm';

import {
  InterestReport,
  StatisticsPeriod,
} from '@b2b-catalog-platform/shared/admin/statistics';
import { OpenedPage } from '@b2b-catalog-platform/shared/core/statistics';

import { placedOn } from '../../core/statistics/orders-placed';
import { OPENED_KINDS } from '../../core/statistics/statistics-kinds';
import { periodSeries } from '../../core/statistics/statistics-series';
import { SHOP_TIME_ZONE } from '../../platform/config/deployment-config';
import { Database } from '../../platform/db/database';
import { DRIZZLE } from '../../platform/db/database.module';
import { DailyTally, TallyDays } from '../../platform/tally/daily-tally';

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
  /** How many records the whole list holds, on every row read. */
  readonly held: number;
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
 * category, a product in it or below it. A record gone from the catalog has
 * no name left to show, and is in no list.
 */
@Injectable()
export class InterestReporter {
  constructor(
    private readonly tally: DailyTally,
    @Inject(DRIZZLE) private readonly db: Database,
    @Inject(SHOP_TIME_ZONE) private readonly timeZone: string,
  ) {}

  async report(read: InterestRead): Promise<InterestReport> {
    const { days } = periodSeries(read.from, read.to);
    const [products, categories, productTotal, categoryTotal] =
      await Promise.all([
        this.list('product', days, read.products),
        this.list('category', days, read.categories),
        this.tally.summary(OPENED_KINDS.product, days),
        this.tally.summary(OPENED_KINDS.category, days),
      ]);
    return {
      productOpenings: productTotal.count,
      categoryOpenings: categoryTotal.count,
      products,
      categories,
    };
  }

  private async list(page: OpenedPage, days: TallyDays, limit: number) {
    const opened = await this.opened(page, days, limit);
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
      distinct: opened[0]?.held ?? 0,
    };
  }

  /** The most opened first; a tie by the slug, so a deeper read repeats the
   * order of a shallower one. The window counts the groups before the limit
   * cuts them. */
  private async opened(
    page: OpenedPage,
    { from, end }: TallyDays,
    limit: number,
  ): Promise<Opened[]> {
    const { rows } = await this.db.execute<Opened>(sql`
      SELECT r.id, r.slug, r.name, sum(dc.count)::int AS opened,
        (count(*) OVER ())::int AS held
      FROM daily_counts dc
      JOIN ${TABLES[page]} r ON r.id::text = dc.key
      WHERE dc.kind = ${OPENED_KINDS[page]} AND dc.day BETWEEN ${from} AND ${end}
      GROUP BY r.id
      ORDER BY opened DESC, r.slug ASC
      LIMIT ${limit}`);
    return rows;
  }

  private async productOrders(ids: readonly string[], days: TallyDays) {
    if (!ids.length) return new Map<string, number>();
    const { rows } = await this.db.execute<{ id: string; ordered: number }>(sql`
      SELECT i."productId" AS id, count(DISTINCT o.id)::int AS ordered
      FROM orders o
      JOIN order_items i ON i."revisionId" = o."currentRevisionId"
      WHERE i."productId" IN (${listOf(ids)}) AND ${placedOn(this.timeZone, days)}
      GROUP BY i."productId"`);
    return new Map(rows.map(({ id, ordered }) => [id, ordered]));
  }

  private async categoryOrders(ids: readonly string[], days: TallyDays) {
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
      WHERE ${placedOn(this.timeZone, days)}
      GROUP BY t.root`);
    return new Map(rows.map(({ id, ordered }) => [id, ordered]));
  }
}

function listOf(ids: readonly string[]): SQL {
  return sql.join(
    ids.map((id) => sql`${id}::uuid`),
    sql`, `,
  );
}
