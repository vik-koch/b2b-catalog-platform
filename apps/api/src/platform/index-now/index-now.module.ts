import { Global, Module } from '@nestjs/common';

import { IndexNow, indexNowSettings } from './index-now';

/** Global: every area that changes a public address announces it. */
@Global()
@Module({
  providers: [
    { provide: IndexNow, useFactory: () => new IndexNow(indexNowSettings()) },
  ],
  exports: [IndexNow],
})
export class IndexNowModule {}
