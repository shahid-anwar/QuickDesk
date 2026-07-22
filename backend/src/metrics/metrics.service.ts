import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TicketStatus } from '@prisma/client';

@Injectable()
export class MetricsService {
  constructor(private prisma: PrismaService) {}

  async getMetrics() {
    const [
      statusCounts,
      categoryCounts,
      resolvedTickets,
      totalTickets,
      overriddenCount,
    ] = await Promise.all([
      this.prisma.ticket.groupBy({ by: ['status'], _count: true }),
      this.prisma.ticket.groupBy({ by: ['category'], _count: true }),
      this.prisma.ticket.findMany({
        where: { status: TicketStatus.RESOLVED, resolvedAt: { not: null } },
        select: { createdAt: true, resolvedAt: true },
      }),
      this.prisma.ticket.count(),
      this.prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(*) as count FROM "Ticket"
        WHERE "aiCategory" IS NOT NULL AND category != "aiCategory"
      `,
    ]);

    const resolutionTimesMs = resolvedTickets.map(
      (t) => t.resolvedAt!.getTime() - t.createdAt.getTime(),
    );
    const medianResolutionMs = this.median(resolutionTimesMs);
    const overriddenCategoryCount = Number(overriddenCount[0]?.count ?? 0);

    return {
      byStatus: statusCounts.map((s) => ({
        status: s.status,
        count: s._count,
      })),
      byCategory: categoryCounts.map((c) => ({
        category: c.category,
        count: c._count,
      })),
      medianResolutionHours:
        medianResolutionMs !== null
          ? +(medianResolutionMs / 1000 / 60 / 60).toFixed(1)
          : null,
      overridePercentage:
        totalTickets > 0
          ? +((overriddenCategoryCount / totalTickets) * 100).toFixed(1)
          : 0,
    };
  }

  private median(values: number[]): number | null {
    if (values.length === 0) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0
      ? sorted[mid]
      : (sorted[mid - 1] + sorted[mid]) / 2;
  }
}
