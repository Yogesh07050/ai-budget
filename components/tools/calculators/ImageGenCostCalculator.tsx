"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { SelectInput } from "@/components/ui/SelectInput";
import { SliderInput } from "@/components/ui/SliderInput";
import { NumberInput } from "@/components/ui/NumberInput";
import { InfoBox } from "@/components/ui/InfoBox";
import { ShareButton } from "@/components/ui/ShareButton";
import { RankBarChart } from "@/components/ui/charts/RankBarChart";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { calculateImageGenCost } from "@/lib/calculations/media";
import { IMAGE_PRICING, INFRA_PRICING_DISCLAIMER } from "@/lib/pricing/infrastructure";
import { formatCompactNumber, formatNumber } from "@/lib/utils/format";
import { decodeShareState, syncUrl } from "@/lib/share";
import { trackToolCalculation, trackToolView } from "@/lib/analytics";

const DEFAULTS = { model: "openai:dall-e-3", images: 10_000, retries: 1 };

function key(m: { provider: string; model: string }) {
  return `${m.provider}:${m.model}`;
}

export function ImageGenCostCalculator() {
  const { format } = useCurrency();
  const [model, setModel] = useState(DEFAULTS.model);
  const [images, setImages] = useState(String(DEFAULTS.images));
  const [retries, setRetries] = useState(DEFAULTS.retries);

  useEffect(() => {
    trackToolView("image-generation-cost-calculator");
    const d = decodeShareState(window.location.search, DEFAULTS);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from a shared link */
    setModel(d.model);
    setImages(String(d.images));
    setRetries(d.retries);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const state = useMemo(
    () => ({ model, images: Number(images) || 0, retries }),
    [model, images, retries]
  );

  useEffect(() => {
    syncUrl(state, DEFAULTS);
  }, [state]);

  const pricing = IMAGE_PRICING.find((m) => key(m) === model) ?? IMAGE_PRICING[0];

  const result = useMemo(
    () =>
      calculateImageGenCost({
        imagesPerMonth: state.images,
        pricing,
        retriesPerAcceptedImage: state.retries,
      }),
    [state, pricing]
  );

  useEffect(() => {
    trackToolCalculation("image-generation-cost-calculator");
  }, [result]);

  const comparison = IMAGE_PRICING.map((m) => ({
    label: m.displayName,
    sublabel: `${m.providerName} · ${m.resolution}`,
    valueUsd: result.totalImagesGenerated * m.pricePerImage,
    highlighted: key(m) === model,
  })).sort((a, b) => a.valueUsd - b.valueUsd);

  return (
    <Card>
      <div className="space-y-6">
        <SelectInput
          id="imggen-model"
          label="Image model"
          value={model}
          onChange={setModel}
          options={IMAGE_PRICING.map((m) => ({
            value: key(m),
            label: `${m.providerName} — ${m.displayName} ($${m.pricePerImage}/image)`,
          }))}
        />

        <NumberInput
          id="imggen-images"
          label="Images you keep per month"
          value={images}
          onChange={setImages}
          min={0}
          helpText="The images that actually reach a user — not the ones you generate and discard."
        />

        <SliderInput
          id="imggen-retries"
          label="Discarded attempts per kept image"
          value={retries}
          onChange={setRetries}
          min={0}
          max={10}
          displayValue={retries === 0 ? "None (optimistic)" : `${retries} discarded`}
          helpText="Every regeneration bills. This is the input people leave out and then overspend on."
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-accent/30 bg-accent-soft p-5">
            <div className="text-xs font-medium uppercase tracking-wide text-accent">
              Monthly cost
            </div>
            <div className="mt-1 text-3xl font-bold tabular-nums text-foreground">
              {format(result.monthlyCostUsd)}
            </div>
            <div className="mt-1 text-sm text-muted-foreground">
              {format(result.costPerAcceptedImageUsd)} per image you actually keep
            </div>
          </div>
          <div className="rounded-md border border-border bg-muted p-5">
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Images generated
            </div>
            <div className="mt-1 text-3xl font-semibold tabular-nums text-foreground">
              {formatCompactNumber(result.totalImagesGenerated)}
            </div>
            <div className="mt-1 text-sm text-muted-foreground">
              to keep {formatNumber(result.acceptedImages)}
            </div>
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-foreground">
            Same volume, every provider
          </h3>
          <RankBarChart items={comparison} format={(usd) => format(usd)} />
        </div>

        {result.warnings.map((warning) => (
          <InfoBox key={warning} tone="warning">
            {warning}
          </InfoBox>
        ))}

        <InfoBox tone="info">{INFRA_PRICING_DISCLAIMER}</InfoBox>

        <div className="flex flex-wrap gap-3">
          <ShareButton state={state} defaults={DEFAULTS} tool="image-generation-cost-calculator" />
        </div>
      </div>
    </Card>
  );
}
