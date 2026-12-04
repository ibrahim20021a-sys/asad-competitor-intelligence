import { z } from "zod";

const strList = z.array(z.string()).default([]);
const confidence = z.enum(["low", "medium", "high"]).catch("low");

export const contentResultSchema = z.object({
  summary: z.string(),
  key_messages: z
    .array(z.object({ message: z.string(), evidence_ad_ids: strList }))
    .default([]),
  offers: z
    .array(z.object({ offer: z.string(), evidence_ad_ids: strList }))
    .default([]),
  tone_of_voice: strList,
  calls_to_action: strList,
  creative_themes: strList,
  language_and_dialect: z.string().default(""),
  strengths: strList,
  weaknesses: strList,
  opportunities_for_asad: strList,
  data_limitations: strList,
});

export const audienceResultSchema = z.object({
  disclaimer: z.string(),
  segments: z
    .array(
      z.object({
        name: z.string(),
        description: z.string(),
        signals: strList,
        confidence,
      }),
    )
    .default([]),
  age_range_guess: z.string().default("غير محدد"),
  gender_skew_guess: z.string().default("غير محدد"),
  geography_signals: strList,
  interests: strList,
  pain_points: strList,
  reported_targeting: z.string().default(""),
  data_limitations: strList,
});

export const comparisonResultSchema = z.object({
  summary: z.string(),
  rows: z
    .array(
      z.object({
        dimension: z.string(),
        values: z.array(z.object({ competitor: z.string(), value: z.string() })).default([]),
      }),
    )
    .default([]),
  positioning: z
    .array(z.object({ competitor: z.string(), position: z.string() }))
    .default([]),
  gaps_and_opportunities: strList,
  recommendations_for_asad: strList,
  data_limitations: strList,
});

export const ideasResultSchema = z.object({
  positioning: z.string(),
  market_gaps: strList,
  ideas: z
    .array(
      z.object({
        title: z.string(),
        angle: z.string().default(""),
        format: z.string().default(""),
        hook: z.string().default(""),
        primary_text: z.string().default(""),
        headline: z.string().default(""),
        cta: z.string().default(""),
        visual_direction: z.string().default(""),
        counters: z.string().default(""),
        why: z.string().default(""),
        evidence_ad_ids: strList,
      }),
    )
    .default([])
    .transform((list) => list.slice(0, 8)),
  avoid: strList,
  data_limitations: strList,
});

export type IdeasResult = z.infer<typeof ideasResultSchema>;
export type ContentResult = z.infer<typeof contentResultSchema>;
export type AudienceResult = z.infer<typeof audienceResultSchema>;
export type ComparisonResult = z.infer<typeof comparisonResultSchema>;
