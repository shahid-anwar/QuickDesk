import { Controller, Get } from '@nestjs/common';
import { MetricsService } from './metrics.service';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('metrics')
export class MetricsController {
  constructor(private metricsService: MetricsService) {}

  @Roles(Role.AGENT)
  @Get()
  getMetrics() {
    return this.metricsService.getMetrics();
  }
}
