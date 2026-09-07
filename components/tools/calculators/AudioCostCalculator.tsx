"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { SelectInput } from "@/components/ui/SelectInput";
import { NumberInput } from "@/components/ui/NumberInput";
import { InfoBox } from "@/components/ui/InfoBox";
import { ShareButton } from "@/components/ui/ShareButton";
import { BreakdownChart } from "@/components/ui/charts/BreakdownChart";
import { RankBarChart } from "@/components/ui/charts/RankBarChart";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { calculateAudioCost } from "@/lib/calculations/media";
import { AUDIO_PRICING, INFRA_PRICING_DISCLAIMER } from "@/lib/pricing/infrastructure";
import { formatNumber } from "@/lib/utils/format";
import { decodeShareState, syncUrl } from "@/lib/share";
import { trackToolCalculation, trackToolView } from "@/lib/analytics";

const STT_MODELS = AUDIO_PRICING.filter((m) => m.kind === "stt");
const TTS_MODELS = AUDIO_PRICING.filter((m) => m.kind === "tts");

const DEFAULTS = {
  minutes: 20_000,
  characters: 5_000_000,
  stt: "openai:whisper-1",
  tts: "openai:tts-1",
};

function key(m: { provider: string; model: string }) {
  return `${m.provider}:${m.model}`;
}

export function AudioCostCalculator() {
  const { format } = useCurrency();
  const [minutes, setMinutes] = useState(String(DEFAULTS.minutes));
  const [characters, setCharacters] = useState(String(DEFAULTS.characters));
  const [stt, setStt] = useState(DEFAULTS.stt);
  const [tts, setTts] = useState(DEFAULTS.tts);

  useEffect(() => {
    trackToolView("audio-cost-calculator");
    const d = decodeShareState(window.location.search, DEFAULTS);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from a shared link */
    setMinutes(String(d.minutes));
    setCharacters(String(d.characters));
    setStt(d.stt);
    setTts(d.tts);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const state = useMemo(
    () => ({
      minutes: Number(minutes) || 0,
      characters: Number(characters) || 0,
      stt,
      tts,
    }),
    [minutes, characters, stt, tts]
  );

  useEffect(() => {
    syncUrl(state, DEFAULTS);
  }, [state]);

  const sttPricing = STT_MODELS.find((m) => key(m) === stt) ?? STT_MODELS[0];
  const ttsPricing = TTS_MODELS.find((m) => key(m) === tts) ?? TTS_MODELS[0];

  const result = useMemo(
    () =>
      calculateAudioCost({
        transcriptionMinutesPerMonth: state.minutes,
        synthesisCharactersPerMonth: state.characters,
        sttPricing,
        ttsPricing,
      }),
    [state, sttPricing, ttsPricing]
  );

  useEffect(() => {
    trackToolCalculation("audio-cost-calculator");
  }, [result]);

  const sttComparison = STT_MODELS.map((m) => ({
    label: m.displayName,
    sublabel: m.providerName,
    valueUsd: state.minutes * (m.pricePerMinute ?? 0),
    highlighted: key(m) === stt,
  })).sort((a, b) => a.valueUsd - b.valueUsd);

  const ttsComparison = TTS_MODELS.map((m) => ({
    label: m.displayName,
    sublabel: m.providerName,
    valueUsd: (state.characters / 1_000_000) * (m.pricePerMillionCharacters ?? 0),
    highlighted: key(m) === tts,
  })).sort((a, b) => a.valueUsd - b.valueUsd);

  return (
    <Card>
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <SelectInput
            id="audio-stt"
            label="Speech-to-text model"
            value={stt}
            onChange={setStt}
            options={STT_MODELS.map((m) => ({
              value: key(m),
              label: `${m.providerName} — ${m.displayName} ($${m.pricePerMinute}/min)`,
            }))}
          />
          <NumberInput
            id="audio-minutes"
            label="Audio minutes transcribed / month"
            value={minutes}
            onChange={setMinutes}
            min={0}
            helpText={`${formatNumber((Number(minutes) || 0) / 60)} hours of audio.`}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <SelectInput
            id="audio-tts"
            label="Text-to-speech model"
            value={tts}
            onChange={setTts}
            options={TTS_MODELS.map((m) => ({
              value: key(m),
              label: `${m.providerName} — ${m.displayName} ($${m.pricePerMillionCharacters}/M chars)`,
            }))}
          />
          <NumberInput
            id="audio-characters"
            label="Characters synthesised / month"
            value={characters}
            onChange={setCharacters}
            min={0}
            helpText="Roughly 5 characters per word."
          />
        </div>

        <div className="rounded-lg border border-accent/30 bg-accent-soft p-5">
          <div className="text-xs font-medium uppercase tracking-wide text-accent">
            Monthly audio cost
          </div>
          <div className="mt-1 text-3xl font-bold tabular-nums text-foreground">
            {format(result.totalMonthlyUsd)}
          </div>
          <div className="mt-1 text-sm text-muted-foreground">
            {format(result.costPerAudioHourUsd)} per hour of transcribed audio
          </div>
        </div>

        <BreakdownChart
          title="Split by workload"
          items={[
            { label: "Transcription (STT)", valueUsd: result.transcriptionCostUsd },
            { label: "Speech synthesis (TTS)", valueUsd: result.synthesisCostUsd },
          ]}
          format={(usd) => format(usd)}
        />

        <div>
          <h3 className="mb-3 text-sm font-semibold text-foreground">Transcription vendors</h3>
          <RankBarChart items={sttComparison} format={(usd) => format(usd)} />
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-foreground">Speech synthesis vendors</h3>
          <RankBarChart items={ttsComparison} format={(usd) => format(usd)} />
        </div>

        {result.warnings.map((warning) => (
          <InfoBox key={warning} tone="warning">
            {warning}
          </InfoBox>
        ))}

        <InfoBox tone="info">{INFRA_PRICING_DISCLAIMER}</InfoBox>

        <div className="flex flex-wrap gap-3">
          <ShareButton state={state} defaults={DEFAULTS} tool="audio-cost-calculator" />
        </div>
      </div>
    </Card>
  );
}
