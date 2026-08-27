import { describe, expect, it } from "vitest";
import { calculateProjectCost } from "@/lib/calculations/project-cost";

const llmPricing = { inputPricePerMillionTokens: 2, outputPricePerMillionTokens: 10 };
const embeddingPricing = { pricePerMillionTokens: 1 };

const baseRag = {
  documents: 0,
  avgTokensPerDocument: 0,
  chunkSize: 500,
  chunkOverlap: 50,
  retrievedChunksPerQuery: 0,
  reindexesPerMonth: 0,
};

describe("calculateProjectCost", () => {
  it("computes monthly requests from users × requests/user", () => {
    const result = calculateProjectCost({
      appType: "llm-chatbot",
      monthlyUsers: 100,
      requestsPerUserPerMonth: 10,
      avgInputTokens: 100,
      avgOutputTokens: 100,
      ragEnabled: false,
      rag: baseRag,
      llmPricing,
      embeddingPricing,
      vectorDbMonthlyEstimate: 0,
      storageMonthlyEstimate: 0,
    });
    expect(result.monthlyRequests).toBe(1000);
    expect(result.embeddingCost).toBe(0);
  });

  it("adds retrieved chunk tokens to input tokens when RAG is enabled", () => {
    const withoutRag = calculateProjectCost({
      appType: "llm-chatbot",
      monthlyUsers: 10,
      requestsPerUserPerMonth: 10,
      avgInputTokens: 100,
      avgOutputTokens: 100,
      ragEnabled: false,
      rag: baseRag,
      llmPricing,
      embeddingPricing,
      vectorDbMonthlyEstimate: 0,
      storageMonthlyEstimate: 0,
    });

    const withRag = calculateProjectCost({
      appType: "rag-chatbot",
      monthlyUsers: 10,
      requestsPerUserPerMonth: 10,
      avgInputTokens: 100,
      avgOutputTokens: 100,
      ragEnabled: true,
      rag: { ...baseRag, documents: 100, avgTokensPerDocument: 200, retrievedChunksPerQuery: 4 },
      llmPricing,
      embeddingPricing,
      vectorDbMonthlyEstimate: 0,
      storageMonthlyEstimate: 0,
    });

    expect(withRag.monthlyInputTokens).toBeGreaterThan(withoutRag.monthlyInputTokens);
    expect(withRag.embeddingCost).toBeGreaterThan(0);
  });

  it("sums LLM cost, embedding cost, and infrastructure into the total", () => {
    const result = calculateProjectCost({
      appType: "rag-chatbot",
      monthlyUsers: 10,
      requestsPerUserPerMonth: 10,
      avgInputTokens: 100,
      avgOutputTokens: 100,
      ragEnabled: true,
      rag: { ...baseRag, documents: 100, avgTokensPerDocument: 200 },
      llmPricing,
      embeddingPricing,
      vectorDbMonthlyEstimate: 20,
      storageMonthlyEstimate: 5,
    });

    expect(result.infrastructureEstimate).toBe(25);
    expect(result.totalMonthlyEstimate).toBeCloseTo(
      result.llmCost + result.embeddingCost + result.infrastructureEstimate
    );
  });

  it("returns zero cost per user and per request with zero users", () => {
    const result = calculateProjectCost({
      appType: "llm-chatbot",
      monthlyUsers: 0,
      requestsPerUserPerMonth: 10,
      avgInputTokens: 100,
      avgOutputTokens: 100,
      ragEnabled: false,
      rag: baseRag,
      llmPricing,
      embeddingPricing,
      vectorDbMonthlyEstimate: 0,
      storageMonthlyEstimate: 0,
    });
    expect(result.costPerUser).toBe(0);
    expect(result.costPerRequest).toBe(0);
  });
});
