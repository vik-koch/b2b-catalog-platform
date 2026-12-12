import { isPlatformBrowser } from '@angular/common';
import { DOCUMENT, inject, Injectable, PLATFORM_ID } from '@angular/core';

import { SearchCounter, SearchEnd } from '../../core/catalog/search-counter';
import { createOrpcClient } from '../../platform/orpc-client';
import { whenShown } from './arrival-beacon';
import { searchReportContract } from './contract-routes.generated';

/**
 * Tells the shop what a visitor searched for and whether it found anything
 * (FR-ADM-24), from the browser alone, so a crawler's rendering of a results
 * page counts nothing. A results page whose query was reported last is not
 * reported again: coming back to it, or paging through it, is the same
 * search. The field reports once per use of it, so its reports pass as they
 * come.
 */
@Injectable({ providedIn: 'root' })
export class SearchBeacon extends SearchCounter {
  private readonly client = createOrpcClient(searchReportContract);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly document = inject(DOCUMENT);
  private lastResults: string | null = null;

  searched(query: string, results: number, via: SearchEnd): void {
    if (!this.browser) return;
    if (via === 'results') {
      if (query === this.lastResults) return;
      this.lastResults = query;
    }
    whenShown(this.document, () => {
      // Nothing a visitor could act on when the count is lost.
      this.client
        .record({ body: { query, results, via } })
        .catch(() => undefined);
    });
  }
}
