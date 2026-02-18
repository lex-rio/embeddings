import { pipeline, type Tensor } from "@huggingface/transformers";

// const MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2";
const MODEL_NAME = "sentence-transformers/all-MiniLM-L12-v2";
const EMBEDDING_DIMENSIONS = 384;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let extractor: any = null;

export interface EmbeddingStats {
  modelName: string;
  modelLoadMs: number;
  modelCached: boolean;
  inferenceMs: number;
  totalMs: number;
  rssDeltaMb: number;
  heapDeltaMb: number;
  inputChars: number;
  inputWords: number;
  dimensions: number;
}

export interface EmbeddingResult {
  embedding: number[];
  stats: EmbeddingStats;
}

export async function generateEmbedding(
  text: string,
): Promise<EmbeddingResult> {
  const memBefore = process.memoryUsage();
  const totalStart = performance.now();

  const modelCached = extractor !== null;
  const modelLoadStart = performance.now();
  if (!extractor) {
    extractor = pipeline("feature-extraction", MODEL_NAME);
  }
  const ext = await extractor;
  const modelLoadMs = performance.now() - modelLoadStart;

  const inferenceStart = performance.now();
  const output: Tensor = await ext(text, { pooling: "mean", normalize: true });
  const inferenceMs = performance.now() - inferenceStart;

  const totalMs = performance.now() - totalStart;
  const memAfter = process.memoryUsage();

  const embedding: number[] = Array.from(output.data as Float32Array);

  return {
    embedding,
    stats: {
      modelName: MODEL_NAME,
      modelLoadMs,
      modelCached,
      inferenceMs,
      totalMs,
      rssDeltaMb: (memAfter.rss - memBefore.rss) / (1024 * 1024),
      heapDeltaMb: (memAfter.heapUsed - memBefore.heapUsed) / (1024 * 1024),
      inputChars: text.length,
      inputWords: text.split(/\s+/).filter(Boolean).length,
      dimensions: embedding.length,
    },
  };
}

export function formatStats(stats: EmbeddingStats): string {
  const pad = (v: string) => v.padStart(14);
  const ms = (v: number) => pad(`${v.toFixed(2)} ms`);
  const mb = (v: number) => pad(`${v >= 0 ? "+" : ""}${v.toFixed(2)} MB`);

  const lines = [
    "",
    "--- Embedding Stats ------------------------------------",
    `  Model:        ${stats.modelName}`,
    `  Model load:  ${ms(stats.modelLoadMs)}${stats.modelCached ? "  (cached)" : ""}`,
    `  Inference:   ${ms(stats.inferenceMs)}`,
    `  Total:       ${ms(stats.totalMs)}`,
    `  RSS delta:   ${mb(stats.rssDeltaMb)}`,
    `  Heap delta:  ${mb(stats.heapDeltaMb)}`,
    `  Input:        ${stats.inputChars} chars, ${stats.inputWords} words`,
    `  Output:       ${stats.dimensions} dimensions`,
    "--------------------------------------------------------",
  ];

  return lines.join("\n");
}

export { EMBEDDING_DIMENSIONS };
