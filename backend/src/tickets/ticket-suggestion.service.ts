import { Injectable, Logger } from '@nestjs/common';
import { GroqService } from '../groq/groq.service';

const ALLOWED_CATEGORIES = ['IT', 'HR', 'Finance', 'Admin', 'Other'] as const;
const ALLOWED_PRIORITIES = ['Low', 'Medium', 'High'] as const;

export type TicketCategory = (typeof ALLOWED_CATEGORIES)[number];
export type TicketPriority = (typeof ALLOWED_PRIORITIES)[number];

@Injectable()
export class TicketSuggestionService {
  private readonly logger = new Logger(TicketSuggestionService.name);

  constructor(private groq: GroqService) {}

  async suggest(
    title: string,
    description: string,
  ): Promise<{ category: TicketCategory; priority: TicketPriority }> {
    const prompt = `You are triaging an internal company helpdesk ticket. Classify it.

Allowed categories: ${ALLOWED_CATEGORIES.join(', ')}
Allowed priorities: ${ALLOWED_PRIORITIES.join(', ')}

Respond ONLY with JSON in this exact shape: {"category": "...", "priority": "..."}

Title: ${title}
Description: ${description}`;

    try {
      const raw = await this.groq.chat(
        [{ role: 'user', content: prompt }],
        true,
      );
      const parsed = JSON.parse(raw);
      return {
        category: this.normalizeCategory(parsed.category),
        priority: this.normalizePriority(parsed.priority),
      };
    } catch (err) {
      this.logger.warn(`AI suggestion failed, defaulting: ${err}`);
      return { category: 'Other', priority: 'Medium' };
    }
  }

  private normalizeCategory(value: unknown): TicketCategory {
    const match = ALLOWED_CATEGORIES.find(
      (c) => c.toLowerCase() === String(value).toLowerCase(),
    );
    return match ?? 'Other';
  }

  private normalizePriority(value: unknown): TicketPriority {
    const match = ALLOWED_PRIORITIES.find(
      (p) => p.toLowerCase() === String(value).toLowerCase(),
    );
    return match ?? 'Medium';
  }
}
