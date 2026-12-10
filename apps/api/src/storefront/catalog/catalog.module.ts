import { Module } from '@nestjs/common';

import { CatalogCoreModule } from '../../core/catalog/catalog-core.module';
import { SessionModule } from '../../platform/auth/session.module';
import {
  ALTERNATE_LAYOUT,
  loadAlternateLayout,
} from '../../platform/config/deployment-config';
import { MediaModule } from '../../platform/media/media.module';
import { CatalogSearchService } from './catalog-search.service';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';
import { FEATURED_PLACES, loadFeaturedPlaces } from './featured-row-config';
import { KeptDocumentsController } from './kept-documents.controller';
import { SearchController } from './search.controller';
import { SearchLogger } from './search.logger';

/** The storefront's catalog read API (FR-CAT, FR-SEARCH). DatabaseModule is
 * global, so DRIZZLE needs no import. */
@Module({
  imports: [SessionModule, CatalogCoreModule, MediaModule],
  controllers: [CatalogController, SearchController, KeptDocumentsController],
  providers: [
    CatalogService,
    CatalogSearchService,
    SearchLogger,
    { provide: ALTERNATE_LAYOUT, useFactory: loadAlternateLayout },
    { provide: FEATURED_PLACES, useFactory: loadFeaturedPlaces },
  ],
})
export class CatalogModule {}
