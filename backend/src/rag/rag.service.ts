import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { MemoryVectorStore } from 'langchain/vectorstores/memory';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';
import { Document } from '@langchain/core/documents';
import { LocalEmbeddings } from './local-embeddings';
import * as fs from 'fs';
import * as path from 'path';
import { GroqService } from 'src/groq/groq.service';

@Injectable()
export class RagService implements OnModuleInit {
  private readonly logger = new Logger(RagService.name);
  private vectorStore: MemoryVectorStore;

  async onModuleInit() {
    this.logger.log('Loading embedding model and ingesting knowledge base...');

    const embeddings = new LocalEmbeddings();

    const kbDir = path.join(process.cwd(), 'knowledge-base');
    const files = fs.readdirSync(kbDir).filter((f) => f.endsWith('.md'));

    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 500,
      chunkOverlap: 50,
    });

    const allChunks: Document[] = [];

    for (const file of files) {
      const raw = fs.readFileSync(path.join(kbDir, file), 'utf-8');
      const chunks = await splitter.createDocuments(
        [raw],
        [{ source: file.replace('.md', '') }],
      );
      allChunks.push(...chunks);
    }

    this.vectorStore = await MemoryVectorStore.fromDocuments(
      allChunks,
      embeddings,
    );

    this.logger.log(
      `Knowledge base ready: ${files.length} articles, ${allChunks.length} chunks embedded.`,
    );
  }

  async retrieve(query: string, k = 3): Promise<Document[]> {
    return this.vectorStore.similaritySearch(query, k);
  }

  async generateDraftReply(
    ticketTitle: string,
    ticketDescription: string,
    groqService: GroqService,
  ): Promise<{ draft: string; citations: string[] }> {
    const query = `${ticketTitle}\n${ticketDescription}`;
    const retrieved = await this.retrieve(query, 3);

    if (retrieved.length === 0) {
      return {
        draft:
          "I don't have enough information in the knowledge base to draft a confident reply to this ticket. Please review manually.",
        citations: [],
      };
    }

    const context = retrieved
      .map(
        (doc, i) => `[${i + 1}] (${doc.metadata.source})\n${doc.pageContent}`,
      )
      .join('\n\n');

    const citations = [
      ...new Set(retrieved.map((doc) => doc.metadata.source as string)),
    ];

    const prompt = `You are a helpdesk agent assistant. Draft a reply to the employee's ticket below, using ONLY the knowledge base context provided. Do not use any outside knowledge.

If the context does not contain enough relevant information to answer confidently, say so explicitly instead of guessing.

Knowledge base context:
${context}

Ticket title: ${ticketTitle}
Ticket description: ${ticketDescription}

Write a concise, helpful reply (2-4 sentences) as if speaking directly to the employee.`;

    const draft = await groqService.chat([{ role: 'user', content: prompt }]);

    return { draft, citations };
  }
}
