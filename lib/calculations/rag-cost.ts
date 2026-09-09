import { calculateRagChunks } from "./rag";
import { calculateEmbeddingCost } from "./embedding";
import { calculateLlmCost } from "./llm-cost";
import { compareVectorDbs } from "./vector-db";
import type { EmbeddingModelPricing, ModelPricing } from "@/lib/types";

/**
 * Total monthly cost of a RAG application.
 *
 * The pieces already existed — chunking, embedding cost, LLM cost, vector
 * database cost — but nothing added them up, so the one question people
 * actually ask ("what does my RAG app cost?") had no single answer on the
 * site. This composes the existing functions rather than restating any
 * formula, so a fix to chunking or LLM pricing flows through here for free.
 *
 * Three costs make up a RAG bill, and they behave very differently:
 *
 *   Indexing   — embedding the corpus. One-off, then repeated on re-index.
 *   Storage    — the vector database. Fixed monthly, scales with corpus size.
 *   Querying   — the LLM call per question, whose prompt carries the
 *                retrieved chunks. Scales with traffic and dominates at
 *                any real volume.
 *
 * Teams routinely budget only the first and are surprised by the third.
 */

export interface RagCostInput {
  /** Documents in the corpus. */
  documents: number;
  avgTokensPerDocument: number;
  chunkSize: number;
  chunkOverlap: number;
  /** Full re-embeds per month. 0 means index once and never refresh. */
  reindexesPerMonth: number;
  embeddingPricing: EmbeddingModelPricing;
  /** Chunks pulled into the prompt for each question. */
  retrievedChunksPerQuery: number;
  queriesPerMonth: number;
  /** Prompt tokens that aren't retrieved context — instructions, the question. */
  promptOverheadTokens: number;
  outputTokensPerQuery: number;
  llmPricing: ModelPricing;
  /** Vector DB id from VECTOR_DB_PRICING, or null to exclude storage. */
  vectorDbId: string | null;
}

export interface RagCostResult {
  chunks: number;
  vectorCount: number;
  /** Tokens of retrieved context carried by each query's prompt. */
  retrievedTokensPerQuery: number;
  inputTokensPerQuery: number;
  indexingCostUsd: number;
  storageCostUsd: number;
  queryCostUsd: number;
  totalMonthlyUsd: number;
  costPerQueryUsd: number;
  /** Share of the bill spent answering questions rather than indexing. */
  querySharePercentage: number;
  warnings: string[];
}

export function calculateRagCost(input: RagCostInput): RagCostResult {
  const warnings: string[] = [];

  const documents = Math.max(input.documents, 0);
  const queries = Math.max(input.queriesPerMonth, 0);
  const retrieved = Math.max(input.retrievedChunksPerQuery, 0);

  // 1. Chunking — how many vectors the corpus becomes.
  const chunking = calculateRagChunks({
    totalTokens: documents * Math.max(input.avgTokensPerDocument, 0),
    chunkSize: input.chunkSize,
    chunkOverlap: input.chunkOverlap,
  });
  warnings.push(...chunking.warnings);

  // 2. Indexing — embedding every chunk, plus any re-indexing. Overlap means
  //    the embedded token count exceeds the raw corpus, which is why this is
  //    driven by chunk count rather than document length.
  const embedding = calculateEmbeddingCost({
    documents: chunking.estimatedChunks,
    avgTokensPerDocument: Math.max(input.chunkSize, 0),
    reindexesPerMonth: input.reindexesPerMonth,
    pricing: input.embeddingPricing,
  });

  // 3. Storage — the vector database holding those chunks.
  const storageCostUsd = input.vectorDbId
    ? (compareVectorDbs({
        vectorCount: chunking.estimatedChunks,
        dimensions: input.embeddingPricing.dimensions,
        queriesPerMonth: queries,
      }).find((row) => row.db.id === input.vectorDbId)?.totalMonthlyUsd ?? 0)
    : 0;

  // 4. Querying — the retrieved chunks ride along in every prompt.
  const retrievedTokensPerQuery = retrieved * Math.max(input.chunkSize, 0);
  const inputTokensPerQuery =
    retrievedTokensPerQuery + Math.max(input.promptOverheadTokens, 0);

  const llm = calculateLlmCost({
    inputTokens: inputTokensPerQuery,
    outputTokens: Math.max(input.outputTokensPerQuery, 0),
    requests: queries,
    pricing: input.llmPricing,
  });

  const indexingCostUsd = embedding.estimatedCost;
  const queryCostUsd = llm.totalCost;
  const totalMonthlyUsd = indexingCostUsd + storageCostUsd + queryCostUsd;

  if (totalMonthlyUsd > 0 && queryCostUsd / totalMonthlyUsd > 0.8) {
    warnings.push(
      "Answering questions is over 80% of this bill, so corpus size barely matters — retrieving fewer chunks or switching the answering model is where the savings are."
    );
  }
  if (input.reindexesPerMonth === 0 && documents > 0) {
    warnings.push(
      "With no monthly re-indexing, the embedding cost shown is the one-off charge to build the index. It will not recur unless your documents change."
    );
  }
  if (retrieved > 6) {
    warnings.push(
      `Retrieving ${retrieved} chunks puts ${retrievedTokensPerQuery.toLocaleString()} tokens into every prompt. Past about 5 chunks, better ranking usually beats more context — and it is cheaper.`
    );
  }
  if (
    input.llmPricing.cachedInputPricePerMillionTokens !== undefined &&
    input.promptOverheadTokens > 1024
  ) {
    warnings.push(
      "Your instructions are large enough to cache. Retrieved chunks change per query and cannot be cached, but a fixed system prompt can be."
    );
  }

  return {
    chunks: chunking.estimatedChunks,
    vectorCount: chunking.estimatedChunks,
    retrievedTokensPerQuery,
    inputTokensPerQuery,
    indexingCostUsd,
    storageCostUsd,
    queryCostUsd,
    totalMonthlyUsd,
    costPerQueryUsd: queries > 0 ? queryCostUsd / queries : 0,
    querySharePercentage: totalMonthlyUsd > 0 ? (queryCostUsd / totalMonthlyUsd) * 100 : 0,
    warnings: [...new Set(warnings)],
  };
}

/** Exposed so the UI can show what was embedded without recomputing it. */
export function embeddedTokenCount(chunks: number, chunkSize: number): number {
  return chunks * Math.max(chunkSize, 0);
}
