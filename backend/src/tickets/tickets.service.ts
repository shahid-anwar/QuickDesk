import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TicketSuggestionService } from './ticket-suggestion.service';
import { Role, TicketStatus } from '@prisma/client';
import { RagService } from 'src/rag/rag.service';
import { GroqService } from 'src/groq/groq.service';
import { EventsService } from 'src/events/events.service';

@Injectable()
export class TicketsService {
  constructor(
    private prisma: PrismaService,
    private suggestionService: TicketSuggestionService,
    private ragService: RagService,
    private groqService: GroqService,
    private eventsService: EventsService,
  ) {}

  async create(
    userId: string,
    title: string,
    description: string,
    attachmentName?: string,
  ) {
    const { category, priority } = await this.suggestionService.suggest(
      title,
      description,
    );

    const ticket = await this.prisma.ticket.create({
      data: {
        title,
        description,
        attachmentName,
        category,
        priority,
        aiCategory: category,
        aiPriority: priority,
        submittedById: userId,
      },
    });

    this.eventsService.emitNewTicket(ticket);
    return ticket;
  }

  findMine(userId: string) {
    return this.prisma.ticket.findMany({
      where: { submittedById: userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  findAllForAgent(filters: {
    status?: TicketStatus;
    category?: string;
    priority?: string;
    search?: string;
  }) {
    return this.prisma.ticket.findMany({
      where: {
        status: filters.status,
        category: filters.category,
        priority: filters.priority,
        title: filters.search
          ? { contains: filters.search, mode: 'insensitive' }
          : undefined,
      },
      include: { submittedBy: { select: { id: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, requestingUser: { userId: string; role: Role }) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: {
        submittedBy: { select: { id: true, email: true } },
        overrideLogs: { orderBy: { changedAt: 'desc' } },
      },
    });

    if (!ticket) throw new NotFoundException('Ticket not found');

    // Employees may view only their own ticket, even if they know another ticket's ID
    if (
      requestingUser.role === Role.EMPLOYEE &&
      ticket.submittedById !== requestingUser.userId
    ) {
      throw new ForbiddenException('You do not have access to this ticket');
    }

    return ticket;
  }

  async overrideCategory(id: string, newCategory: string, changedBy: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException('Ticket not found');

    const [updated] = await this.prisma.$transaction([
      this.prisma.ticket.update({
        where: { id },
        data: { category: newCategory },
      }),
      this.prisma.overrideLog.create({
        data: {
          ticketId: id,
          field: 'category',
          fromValue: ticket.category,
          toValue: newCategory,
          changedBy,
        },
      }),
    ]);

    return updated;
  }

  async overridePriority(id: string, newPriority: string, changedBy: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException('Ticket not found');

    const [updated] = await this.prisma.$transaction([
      this.prisma.ticket.update({
        where: { id },
        data: { priority: newPriority },
      }),
      this.prisma.overrideLog.create({
        data: {
          ticketId: id,
          field: 'priority',
          fromValue: ticket.priority,
          toValue: newPriority,
          changedBy,
        },
      }),
    ]);

    return updated;
  }

  async sendReply(id: string, reply: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException('Ticket not found');

    const updated = await this.prisma.ticket.update({
      where: { id },
      data: {
        finalReply: reply,
        status: TicketStatus.RESOLVED,
        resolvedAt: new Date(),
      },
    });

    this.eventsService.emitTicketResolved(updated);
    return updated;
  }

  async getDraftReply(id: string, force = false) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException('Ticket not found');

    if (ticket.aiDraftReply && !force) {
      return { draft: ticket.aiDraftReply, citations: ticket.aiCitations };
    }

    const { draft, citations } = await this.ragService.generateDraftReply(
      ticket.title,
      ticket.description,
      this.groqService,
    );

    await this.prisma.ticket.update({
      where: { id },
      data: { aiDraftReply: draft, aiCitations: citations },
    });

    return { draft, citations };
  }
}
