import { Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Role, TicketStatus } from '@prisma/client';

@Controller('tickets')
export class TicketsController {
  constructor(private ticketsService: TicketsService) {}

  @Post()
  create(@Req() req, @Body() dto: CreateTicketDto) {
    return this.ticketsService.create(
      req.user.userId,
      dto.title,
      dto.description,
      dto.attachmentName,
    );
  }

  @Get('my')
  findMine(@Req() req) {
    return this.ticketsService.findMine(req.user.userId);
  }

  @Roles(Role.AGENT)
  @Get()
  findAll(
    @Query('status') status?: TicketStatus,
    @Query('category') category?: string,
    @Query('priority') priority?: string,
    @Query('search') search?: string,
  ) {
    return this.ticketsService.findAllForAgent({
      status,
      category,
      priority,
      search,
    });
  }

  @Get(':id')
  findOne(@Req() req, @Param('id') id: string) {
    return this.ticketsService.findOne(id, req.user);
  }
}
