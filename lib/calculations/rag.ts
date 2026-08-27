export interface RagChunkInput {
  totalTokens: number;
  chunkSize: number;
  chunkOverlap: number;
}

export interface RagChunkResult {
  effectiveChunkSize: number;
  estimatedChunks: number;
  overlapPercentage: number;
  estimatedEmbeddingCount: number;
  warnings: string[];
}

export function calculateRagChunks(input: RagChunkInput): RagChunkResult {
  const { totalTokens, chunkSize, chunkOverlap } = input;
  const warnings: string[] = [];

  if (chunkSize <= 0 || totalTokens <= 0) {
    return {
      effectiveChunkSize: 0,
      estimatedChunks: 0,
      overlapPercentage: 0,
      estimatedEmbeddingCount: 0,
      warnings: ["Chunk size and total tokens must be greater than zero."],
    };
  }

  const overlap = Math.max(0, chunkOverlap);
  const effectiveChunkSize = chunkSize - overlap;

  if (overlap >= chunkSize) {
    warnings.push(
      "Chunk overlap must be smaller than chunk size. The overlap has been treated as invalid and no chunks were computed."
    );
    return {
      effectiveChunkSize: 0,
      estimatedChunks: 0,
      overlapPercentage: chunkSize > 0 ? (overlap / chunkSize) * 100 : 0,
      estimatedEmbeddingCount: 0,
      warnings,
    };
  }

  // Sliding window: the first chunk covers `chunkSize` tokens; each
  // subsequent chunk advances by the effective (non-overlapping) step.
  const estimatedChunks =
    totalTokens <= chunkSize
      ? 1
      : Math.ceil((totalTokens - chunkSize) / effectiveChunkSize) + 1;

  const overlapPercentage = (overlap / chunkSize) * 100;

  if (estimatedChunks > 1_000_000) {
    warnings.push(
      "This produces an extremely large number of chunks. Double-check your inputs — very small chunk sizes relative to document size are expensive to embed and query."
    );
  }

  return {
    effectiveChunkSize,
    estimatedChunks,
    overlapPercentage,
    estimatedEmbeddingCount: estimatedChunks,
    warnings,
  };
}
