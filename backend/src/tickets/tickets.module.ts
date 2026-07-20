import { Module } from '@nestjs/common';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';
import { TicketSuggestionService } from './ticket-suggestion.service';

@Module({
  controllers: [TicketsController],
  providers: [TicketsService, TicketSuggestionService],
})
export class TicketsModule {}
