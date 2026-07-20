import { Injectable } from '@nestjs/common';
import Groq from 'groq-sdk';

@Injectable()
export class GroqService {
  private client: Groq;

  constructor() {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error('GROQ_API_KEY is not set in environment variables');
    }
    this.client = new Groq({ apiKey });
  }

  async chat(
    messages: { role: 'system' | 'user' | 'assistant'; content: string }[],
    jsonMode = false,
  ) {
    const completion = await this.client.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages,
      temperature: 0.2,
      response_format: jsonMode ? { type: 'json_object' } : undefined,
    });
    return completion.choices[0]?.message?.content ?? '';
  }
}
