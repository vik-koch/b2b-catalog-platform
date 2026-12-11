import { Module } from '@nestjs/common';

import { MediaModule } from '../media/media.module';
import { VisitorFiles } from './visitor-files';

@Module({
  imports: [MediaModule],
  providers: [VisitorFiles],
  exports: [VisitorFiles],
})
export class VisitorFilesModule {}
