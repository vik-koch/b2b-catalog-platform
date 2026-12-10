import { Module } from '@nestjs/common';

import { VisitorFilesModule } from '../../platform/visitor-files/visitor-files.module';
import { VisitorFilesController } from './visitor-files.controller';

/** The storefront's area-free routes. */
@Module({
  imports: [VisitorFilesModule],
  controllers: [VisitorFilesController],
})
export class StorefrontPlatformModule {}
