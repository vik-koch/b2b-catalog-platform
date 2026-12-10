import { Module } from '@nestjs/common';

import {
  loadShopTimeZone,
  SHOP_TIME_ZONE,
} from '../../platform/config/deployment-config';
import { MediaModule } from '../../platform/media/media.module';
import { loadTaxConfig, TAX_CONFIG } from './catalog-config';
import { CatalogReader } from './catalog-reader';
import { DocumentShelves } from './document-shelves';

/** What both audiences' catalog modules read through. */
@Module({
  imports: [MediaModule],
  providers: [
    CatalogReader,
    DocumentShelves,
    { provide: TAX_CONFIG, useFactory: loadTaxConfig },
    { provide: SHOP_TIME_ZONE, useFactory: loadShopTimeZone },
  ],
  exports: [CatalogReader, DocumentShelves],
})
export class CatalogCoreModule {}
