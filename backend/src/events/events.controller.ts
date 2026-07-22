import { Controller, Sse, MessageEvent } from '@nestjs/common';
import { Observable } from 'rxjs';
import { EventsService } from './events.service';
import { Public } from '../common/decorators/public.decorator';

@Controller('events')
export class EventsController {
  constructor(private eventsService: EventsService) {}

  @Public() // auth handled via query token instead — see note below
  @Sse('stream')
  stream(): Observable<MessageEvent> {
    return this.eventsService.getStream();
  }
}
