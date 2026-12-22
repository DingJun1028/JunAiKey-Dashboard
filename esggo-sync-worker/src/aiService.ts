// Cloudflare Workers AI 服務封裝
// 使用 Workers AI binding 進行文字生成、嵌入與情緒分析

export interface AiServiceConfig {
  readonly ai?: Ai;
}

export interface TextGenerationResult {
  readonly text: string;
  readonly model: string;
  readonly processingTimeMs: number;
}

export interface EmbeddingResult {
  readonly embedding: number[];
  readonly model: string;
  readonly processingTimeMs: number;
}

export interface SentimentResult {
  readonly label: string;
  readonly score: number;
  readonly processingTimeMs: number;
}

export class AiService {
  private readonly ai: Ai | undefined;

  constructor(config: AiServiceConfig) {
    this.ai = config.ai;
  }

  get isAvailable(): boolean {
    return this.ai !== undefined;
  }

  async generateText(prompt: string, options?: { maxTokens?: number; temperature?: number }): Promise<TextGenerationResult> {
    const start = Date.now();
    if (!this.ai) {
      return { text: `[AI unavailable] ${prompt}`, model: 'none', processingTimeMs: Date.now() - start };
    }
    try {
      const result = await this.ai.run('@cf/meta/llama-3.2-3b-instruct', {
        prompt,
        max_tokens: options?.maxTokens ?? 256,
        temperature: options?.temperature ?? 0.7,
      }) as { response?: string };
      return {
        text: result?.response ?? '',
        model: '@cf/meta/llama-3.2-3b-instruct',
        processingTimeMs: Date.now() - start,
      };
    } catch (e) {
      return {
        text: `[AI error] ${e instanceof Error ? e.message : 'Unknown error'}`,
        model: '@cf/meta/llama-3.2-3b-instruct',
        processingTimeMs: Date.now() - start,
      };
    }
  }

  async generateEmbedding(text: string): Promise<EmbeddingResult> {
    const start = Date.now();
    if (!this.ai) {
      // 回傳零向量作為 fallback
      return { embedding: new Array(768).fill(0), model: 'none', processingTimeMs: Date.now() - start };
    }
    try {
      const result = await this.ai.run('@cf/baai/bge-base-en-v1.5', {
        text: [text],
      }) as { data?: number[][] };
      const embedding = result?.data?.[0] ?? new Array(768).fill(0);
      return {
        embedding,
        model: '@cf/baai/bge-base-en-v1.5',
        processingTimeMs: Date.now() - start,
      };
    } catch (e) {
      return { embedding: new Array(768).fill(0), model: '@cf/baai/bge-base-en-v1.5', processingTimeMs: Date.now() - start };
    }
  }

  async analyzeSentiment(text: string): Promise<SentimentResult> {
    const start = Date.now();
    if (!this.ai) {
      return { label: 'NEUTRAL', score: 0.5, processingTimeMs: Date.now() - start };
    }
    try {
      const result = await this.ai.run('@cf/huggingface/distilbert-sst-2-int8', {
        text,
      }) as { label?: string; score?: number }[] | { label?: string; score?: number };
      const item = Array.isArray(result) ? result[0] : result;
      return {
        label: item?.label ?? 'NEUTRAL',
        score: item?.score ?? 0.5,
        processingTimeMs: Date.now() - start,
      };
    } catch (e) {
      return { label: 'NEUTRAL', score: 0.5, processingTimeMs: Date.now() - start };
    }
  }

  async translate(text: string, targetLang: string): Promise<TextGenerationResult> {
    const start = Date.now();
    if (!this.ai) {
      return { text: `[Translation unavailable] ${text}`, model: 'none', processingTimeMs: Date.now() - start };
    }
    try {
      const result = await this.ai.run('@cf/meta/m2m100-1.2b', {
        text,
        target_lang: targetLang,
      }) as { translated_text?: string };
      return {
        text: result?.translated_text ?? text,
        model: '@cf/meta/m2m100-1.2b',
        processingTimeMs: Date.now() - start,
      };
    } catch (e) {
      return { text, model: '@cf/meta/m2m100-1.2b', processingTimeMs: Date.now() - start };
    }
  }
}