import { VECTOR_DB_PRICING } from "@/lib/pricing/infrastructure";
import type { VectorDbPricing } from "@/lib/types";

/**
 * Vector storage sizing and vector database cost comparison.
 *
 * The planner previously asked users to type in a vector DB monthly cost —
 * the hardest number on the page to guess. This computes it instead, from
 * the two things people do know: how many vectors, at how many dimensions.
 */

const BYTES_PER_FLOAT32 = 4;
const BYTES_PER_GB = 1024 ** 3;

/**
 * HNSW graph links roughly double the footprint over the raw vectors. This
 * is the standard planning multiplier; IVF and flat indexes differ.
 */
const INDEX_OVERHEAD_FACTOR = 1.0;

export interface VectorStorageInput {
  vectorCount: number;
  dimensions: number;
  /** Quantized indexes store fewer bytes per dimension. */
  bytesPerDimension?: number;
  /** Extra copies for availability. */
  replicas?: number;
  /** Average metadata payload stored alongside each vector. */
  metadataBytesPerVector?: number;
}

export interface VectorStorageResult {
  rawVectorBytes: number;
  indexOverheadBytes: number;
  metadataBytes: number;
  totalBytes: number;
  totalGb: number;
  bytesPerVector: number;
  warnings: string[];
}

export function calculateVectorStorage(input: VectorStorageInput): VectorStorageResult {
  const warnings: string[] = [];

  const count = Math.max(input.vectorCount, 0);
  const dims = Math.max(input.dimensions, 1);
  const bytesPerDim = input.bytesPerDimension ?? BYTES_PER_FLOAT32;
  const replicas = Math.max(input.replicas ?? 1, 1);
  const metadataBytes = Math.max(input.metadataBytesPerVector ?? 0, 0);

  const rawVectorBytes = count * dims * bytesPerDim;
  const indexOverheadBytes = rawVectorBytes * INDEX_OVERHEAD_FACTOR;
  const metadataTotal = count * metadataBytes;

  const totalBytes = (rawVectorBytes + indexOverheadBytes + metadataTotal) * replicas;

  if (dims >= 3072) {
    warnings.push(
      "At 3072 dimensions you are paying roughly 2× the storage of a 1536-dim model. Many embedding models can be truncated (Matryoshka) with minimal recall loss — worth testing."
    );
  }
  if (totalBytes / BYTES_PER_GB > 16) {
    warnings.push(
      "Above ~16GB the index no longer fits comfortably in RAM on a small instance, which is where managed vector DB pricing starts to climb steeply."
    );
  }
  if (bytesPerDim === BYTES_PER_FLOAT32 && count > 1_000_000) {
    warnings.push(
      "Scalar quantization (int8) cuts this by ~4× with small recall loss and is standard practice above a million vectors."
    );
  }

  return {
    rawVectorBytes,
    indexOverheadBytes,
    metadataBytes: metadataTotal,
    totalBytes,
    totalGb: totalBytes / BYTES_PER_GB,
    bytesPerVector: count > 0 ? totalBytes / count : 0,
    warnings,
  };
}

export interface VectorDbCostInput {
  vectorCount: number;
  dimensions: number;
  queriesPerMonth: number;
}

export interface VectorDbCostRow {
  db: VectorDbPricing;
  storageCostUsd: number;
  queryCostUsd: number;
  baseCostUsd: number;
  totalMonthlyUsd: number;
}

/**
 * Normalises every vendor to one comparable monthly number. Storage cost is
 * scaled by the ratio of the user's dimensions to the vendor's reference
 * dimension, since a 3072-dim vector occupies twice the space of a 1536-dim
 * one at the same count.
 */
export function compareVectorDbs(input: VectorDbCostInput): VectorDbCostRow[] {
  const millions = Math.max(input.vectorCount, 0) / 1_000_000;
  const queryMillions = Math.max(input.queriesPerMonth, 0) / 1_000_000;

  return VECTOR_DB_PRICING.map((db) => {
    const dimensionScale = Math.max(input.dimensions, 1) / db.referenceDimensions;
    const storageCostUsd = millions * db.costPerMillionVectorsPerMonth * dimensionScale;
    const queryCostUsd = queryMillions * db.costPerMillionQueries;
    const baseCostUsd = db.baseMonthlyCost;

    return {
      db,
      storageCostUsd,
      queryCostUsd,
      baseCostUsd,
      totalMonthlyUsd: storageCostUsd + queryCostUsd + baseCostUsd,
    };
  }).sort((a, b) => a.totalMonthlyUsd - b.totalMonthlyUsd);
}
