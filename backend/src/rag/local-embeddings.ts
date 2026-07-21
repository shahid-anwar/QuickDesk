import { Embeddings, EmbeddingsParams } from '@langchain/core/embeddings';
import { pipeline, FeatureExtractionPipeline } from '@xenova/transformers';

export class LocalEmbeddings extends Embeddings {
  private extractorPromise: Promise<FeatureExtractionPipeline>;

  constructor(params: EmbeddingsParams = {}) {
    super(params);
    this.extractorPromise = pipeline(
      'feature-extraction',
      'Xenova/all-MiniLM-L6-v2',
    );
  }

  async embedDocuments(texts: string[]): Promise<number[][]> {
    const extractor = await this.extractorPromise;
    const vectors: number[][] = [];
    for (const text of texts) {
      const output = await extractor(text, {
        pooling: 'mean',
        normalize: true,
      });
      vectors.push(Array.from(output.data as Float32Array));
    }
    return vectors;
  }

  async embedQuery(text: string): Promise<number[]> {
    const extractor = await this.extractorPromise;
    const output = await extractor(text, { pooling: 'mean', normalize: true });
    return Array.from(output.data as Float32Array);
  }
}
