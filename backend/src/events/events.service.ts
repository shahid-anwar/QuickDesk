import { Injectable, MessageEvent } from '@nestjs/common';
import { Subject } from 'rxjs';

@Injectable()
export class EventsService {
  private events$ = new Subject<MessageEvent>();

  getStream() {
    return this.events$.asObservable();
  }

  emitNewTicket(ticket: object) {
    this.events$.next({ type: 'ticket.created', data: ticket });
  }

  emitTicketResolved(ticket: object) {
    this.events$.next({ type: 'ticket.resolved', data: ticket });
  }
}
