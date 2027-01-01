import { Module, Global } from '@nestjs/common';
import { BackendTranslatorService } from './services/backend-translator.service';

@Global()
@Module({
  providers: [BackendTranslatorService],
  exports: [BackendTranslatorService],
})
export class CommonModule {}
