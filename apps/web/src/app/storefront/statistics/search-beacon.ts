import { isPlatformBrowser } from '@angular/common';
import { DOCUMENT, inject, Injectable, PLATFORM_ID } from '@angular/core';

import { SearchCounter } from '../../core/catalog/search-counter';
import { createOrpcClient } from '../../platform/orpc-client';
import { whenShown } from './arrival-beacon';
import { searchReportContract } from './contract-routes.generated';

/**
 * Tells the shop what a visitor searched for and whether it found anything
 * (FR-ADM-24), from the browser alone, so a crawler's rendering of a results
 * page counts nothing. A query reported last is not reported again: coming
 * back to its results, or paging through them, is the same search.
 */
@Injectable({ providedIn: 'root' })
export class SearchBeacon extends SearchCounter {
  private readonly client = createOrpcClient(searchReportContract);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly document = inject(DOCUMENT);
  private last: string | null = null;

  searched(query: string, results: number): void {
    if (!this.browser || query === this.last) return;
    this.last = query;
    whenShown(this.document, () => {
      // Nothing a visitor could act on when the count is lost.
      this.client.record({ body: { query, results } }).catch(() => undefined);
    });
  }
}
