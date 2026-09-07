"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { SelectInput } from "@/components/ui/SelectInput";
import { NumberInput } from "@/components/ui/NumberInput";
import { InfoBox } from "@/components/ui/InfoBox";
import { ShareButton } from "@/components/ui/ShareButton";
import { RankBarChart } from "@/components/ui/charts/RankBarChart";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  calculateImageTokens,
  COMMON_IMAGE_SIZES,
  VISION_PROVIDER_LABELS,
  type VisionProvider,
} from "@/lib/calculations/vision";
import { MODEL_PRICING } from "@/lib/pricing/models";
import { formatCompactNumber, formatNumber } from "@/lib/utils/format";
import { decodeShareState, syncUrl } from "@/lib/share";
import { trackToolCalculation, trackToolView } from "@/lib/analytics";

const DEFAULTS = {
  width: 1920,
  height: 1080,
  provider: "openai",
  detail: "high",
  imagesPerMonth: 100_000,
};

export function ImageTokenCalculator() {
  const { format } = useCurrency();
  const [width, setWidth] = useState(String(DEFAULTS.width));
  const [height, setHeight] = useState(String(DEFAULTS.height));
  const [provider, setProvider] = useState(DEFAULTS.provider);
  const [detail, setDetail] = useState(DEFAULTS.detail);
  const [imagesPerMonth, setImagesPerMonth] = useState(String(DEFAULTS.imagesPerMonth));

  useEffect(() => {
    trackToolView("image-token-calculator");
    const d = decodeShareState(window.location.search, DEFAULTS);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from a shared link */
    setWidth(String(d.width));
    setHeight(String(d.height));
    setProvider(d.provider);
    setDetail(d.detail);
    setImagesPerMonth(String(d.imagesPerMonth));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const state = useMemo(
    () => ({
      width: Number(width) || 0,
      height: Number(height) || 0,
      provider,
      detail,
      imagesPerMonth: Number(imagesPerMonth) || 0,
    }),
    [width, height, provider, detail, imagesPerMonth]
  );

  useEffect(() => {
    syncUrl(state, DEFAULTS);
  }, [state]);

  const result = useMemo(
    () =>
      calculateImageTokens({
        width: state.width,
        height: state.height,
        provider: state.provider as VisionProvider,
        detail: state.detail as "low" | "high",
      }),
    [state]
  );

  useEffect(() => {
    trackToolCalculation("image-token-calculator");
  }, [result]);

  // Show every provider side by side — the whole point is that the same
  // image costs wildly different amounts depending on who you send it to.
  const allProviders = useMemo(
    () =>
      (Object.keys(VISION_PROVIDER_LABELS) as VisionProvider[]).map((p) => ({
        provider: p,
        result: calculateImageTokens({
          width: state.width,
          height: state.height,
          provider: p,
          detail: "high",
        }),
      })),
    [state.width, state.height]
  );

  const costRows = useMemo(() => {
    const visionModels = MODEL_PRICING.filter((m) => m.modalities.includes("vision") && m.verified);
    return visionModels
      .map((m) => {
        const providerKey: VisionProvider =
          m.provider === "anthropic" ? "anthropic" : m.provider === "google" ? "google" : "openai";
        const tokens = calculateImageTokens({
          width: state.width,
          height: state.height,
          provider: providerKey,
          detail: "high",
        }).tokens;
        return {
          label: m.displayName,
          sublabel: `${formatNumber(tokens)} tokens/image`,
          valueUsd: (tokens * state.imagesPerMonth * m.inputPricePerMillionTokens) / 1_000_000,
        };
      })
      .sort((a, b) => a.valueUsd - b.valueUsd);
  }, [state.width, state.height, state.imagesPerMonth]);

  return (
    <Card>
      <div className="space-y-6">
        <div>
          <span className="mb-2 block text-sm font-medium text-foreground">Common sizes</span>
          <div className="flex flex-wrap gap-2">
            {COMMON_IMAGE_SIZES.map((size) => (
              <button
                key={size.label}
                type="button"
                onClick={() => {
                  setWidth(String(size.width));
                  setHeight(String(size.height));
                }}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  Number(width) === size.width && Number(height) === size.height
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border text-muted-foreground hover:border-accent/40 hover:text-foreground"
                }`}
              >
                {size.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <NumberInput id="img-width" label="Width (px)" value={width} onChange={setWidth} min={1} />
          <NumberInput id="img-height" label="Height (px)" value={height} onChange={setHeight} min={1} />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <SelectInput
            id="img-provider"
            label="Provider"
            value={provider}
            onChange={setProvider}
            options={(Object.keys(VISION_PROVIDER_LABELS) as VisionProvider[]).map((p) => ({
              value: p,
              label: VISION_PROVIDER_LABELS[p],
            }))}
          />
          {provider === "openai" && (
            <SelectInput
              id="img-detail"
              label="Detail level"
              value={detail}
              onChange={setDetail}
              options={[
                { value: "high", label: "High — full tiling" },
                { value: "low", label: "Low — flat 85 tokens" },
              ]}
            />
          )}
        </div>

        <div className="rounded-lg border border-accent/30 bg-accent-soft p-5">
          <div className="text-xs font-medium uppercase tracking-wide text-accent">
            Tokens for this image
          </div>
          <div className="mt-1 text-3xl font-bold tabular-nums text-foreground">
            {formatNumber(result.tokens)}
          </div>
          <div className="mt-1 text-sm text-muted-foreground">{result.explanation}</div>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-foreground">
            The same image, across providers
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="py-2 pr-4 font-medium">Provider</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Tokens</th>
                  <th scope="col" className="py-2 font-medium">How it&apos;s derived</th>
                </tr>
              </thead>
              <tbody>
                {allProviders.map((row) => (
                  <tr key={row.provider} className="border-b border-border/60">
                    <th scope="row" className="py-2 pr-4 text-left font-normal text-foreground">
                      {VISION_PROVIDER_LABELS[row.provider]}
                    </th>
                    <td className="py-2 pr-4 text-right font-semibold tabular-nums text-foreground">
                      {formatNumber(row.result.tokens)}
                    </td>
                    <td className="py-2 text-xs text-muted-foreground">{row.result.explanation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <NumberInput
          id="img-volume"
          label="Images per month"
          value={imagesPerMonth}
          onChange={setImagesPerMonth}
          min={0}
          helpText="Turns the token count into a monthly bill."
        />

        <div>
          <h3 className="mb-3 text-sm font-semibold text-foreground">
            Monthly cost for {formatCompactNumber(state.imagesPerMonth)} images
          </h3>
          <RankBarChart items={costRows} format={(usd) => format(usd)} />
        </div>

        {result.warnings.map((warning) => (
          <InfoBox key={warning} tone="warning">
            {warning}
          </InfoBox>
        ))}

        <InfoBox tone="info">
          Vision costs are input tokens, so they stack on top of whatever text you send. A single
          HD screenshot can cost more than a page of prose — which is why image-heavy features
          overrun their budgets so reliably.
        </InfoBox>

        <div className="flex flex-wrap gap-3">
          <ShareButton state={state} defaults={DEFAULTS} tool="image-token-calculator" />
        </div>
      </div>
    </Card>
  );
}
