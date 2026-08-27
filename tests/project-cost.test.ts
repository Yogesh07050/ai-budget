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

const noInfra = {
  vectorDbMonthlyEstimate: 0,
  storageMonthlyEstimate: 0,
  cachingMonthlyEstimate: 0,
  hostingMonthlyEstimate: 0,
  otherMonthlyEstimate: 0,
};

describe("calculateProjectCost", () => {
  it("computes monthly requests from users × requests/user", () => {
    const result = calculateProjectCost({
      appType: "chatbot",
      monthlyUsers: 100,
      requestsPerUserPerMonth: 10,
      avgInputTokens: 100,
      avgOutputTokens: 100,
      ragEnabled: false,
      rag: baseRag,
      llmPricing,
      embeddingPricing,
      infrastructure: noInfra,
    });
    expect(result.monthlyRequests).toBe(1000);
    expect(result.embeddingCost).toBe(0);
  });

  it("adds retrieved chunk tokens to input tokens when RAG is enabled", () => {
    const withoutRag = calculateProjectCost({
      appType: "chatbot",
      monthlyUsers: 10,
      requestsPerUserPerMonth: 10,
      avgInputTokens: 100,
      avgOutputTokens: 100,
      ragEnabled: false,
      rag: baseRag,
      llmPricing,
      embeddingPricing,
      infrastructure: noInfra,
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
      infrastructure: noInfra,
    });

    expect(withRag.monthlyInputTokens).toBeGreaterThan(withoutRag.monthlyInputTokens);
    expect(withRag.embeddingCost).toBeGreaterThan(0);
  });

  it("sums LLM cost, embedding cost, and all infrastructure categories into the total", () => {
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
      infrastructure: {
        vectorDbMonthlyEstimate: 20,
        storageMonthlyEstimate: 5,
        cachingMonthlyEstimate: 3,
        hostingMonthlyEstimate: 15,
        otherMonthlyEstimate: 2,
      },
    });

    expect(result.infrastructureEstimate).toBe(45);
    expect(result.infrastructureBreakdown).toHaveLength(5);
    expect(result.totalMonthlyEstimate).toBeCloseTo(
      result.llmCost + result.embeddingCost + result.infrastructureEstimate
    );
  });

  it("returns zero cost per user and per request with zero users", () => {
    const result = calculateProjectCost({
      appType: "chatbot",
      monthlyUsers: 0,
      requestsPerUserPerMonth: 10,
      avgInputTokens: 100,
      avgOutputTokens: 100,
      ragEnabled: false,
      rag: baseRag,
      llmPricing,
      embeddingPricing,
      infrastructure: noInfra,
    });
    expect(result.costPerUser).toBe(0);
    expect(result.costPerRequest).toBe(0);
  });

  it("ignores negative infrastructure inputs instead of subtracting them", () => {
    const result = calculateProjectCost({
      appType: "chatbot",
      monthlyUsers: 10,
      requestsPerUserPerMonth: 10,
      avgInputTokens: 100,
      avgOutputTokens: 100,
      ragEnabled: false,
      rag: baseRag,
      llmPricing,
      embeddingPricing,
      infrastructure: { ...noInfra, hostingMonthlyEstimate: -50 },
    });
    expect(result.infrastructureEstimate).toBe(0);
  });
});
