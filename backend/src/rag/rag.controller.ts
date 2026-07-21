import { Controller, Get, Query } from '@nestjs/common';
import { RagService } from './rag.service';
import { Public } from '../common/decorators/public.decorator';

@Controller('rag-test')
export class RagController {
  constructor(private ragService: RagService) {}

  @Public()
  @Get()
  async test(@Query('q') query: string) {
    const results = await this.ragService.retrieve(query);
    return results.map((doc) => ({
      source: doc.metadata.source,
      content: doc.pageContent,
    }));
  }
}
