import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  Patch,
} from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Role, TicketStatus } from '@prisma/client';
import { SendReplyDto } from './dto/send-reply.dto';
import {
  OverrideCategoryDto,
  OverridePriorityDto,
} from './dto/override-ticket.dto';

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
  @Roles(Role.AGENT)
  @Patch(':id/category')
  overrideCategory(
    @Req() req,
    @Param('id') id: string,
    @Body() dto: OverrideCategoryDto,
  ) {
    return this.ticketsService.overrideCategory(
      id,
      dto.category,
      req.user.email,
    );
  }

  @Roles(Role.AGENT)
  @Patch(':id/priority')
  overridePriority(
    @Req() req,
    @Param('id') id: string,
    @Body() dto: OverridePriorityDto,
  ) {
    return this.ticketsService.overridePriority(
      id,
      dto.priority,
      req.user.email,
    );
  }

  @Roles(Role.AGENT)
  @Patch(':id/reply')
  sendReply(@Param('id') id: string, @Body() dto: SendReplyDto) {
    return this.ticketsService.sendReply(id, dto.reply);
  }

  @Roles(Role.AGENT)
  @Get(':id/draft-reply')
  getDraftReply(@Param('id') id: string, @Query('force') force?: string) {
    return this.ticketsService.getDraftReply(id, force === 'true');
  }
}
