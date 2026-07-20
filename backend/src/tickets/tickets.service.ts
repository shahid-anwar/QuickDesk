import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TicketSuggestionService } from './ticket-suggestion.service';
import { Role, TicketStatus } from '@prisma/client';

@Injectable()
export class TicketsService {
  constructor(
    private prisma: PrismaService,
    private suggestionService: TicketSuggestionService,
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

    return this.prisma.ticket.create({
      data: {
        title,
        description,
        attachmentName,
        category, // final value starts as the AI suggestion until an agent overrides it
        priority,
        aiCategory: category,
        aiPriority: priority,
        submittedById: userId,
      },
    });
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
}
