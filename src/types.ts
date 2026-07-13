export type Platform = "facebook" | "linkedin" | "instagram" | "google" | "crawler";

export interface IntegrationStatus {
  googleCse: boolean;
  apify: boolean;
  groq: boolean;
  mongodb: boolean;
  supabase: boolean;
  gemini: boolean;
  ollama?: boolean;
}

export interface PlatformResult {
  platform: Platform;
  status: "success" | "error" | "skipped";
  data: any;
  error?: string;
}

export interface InsightSynthesis {
  summary: string;
  keyTakeaways: string[];
  sentiment: "positive" | "negative" | "neutral" | "mixed";
  tags: string[];
  opportunities: string[];
}

export interface ScrapkitRun {
  id: string;
  query: string;
  platforms: Platform[];
  customGoal?: string;
  targetUrl?: string;
  status: "pending" | "running" | "completed" | "failed";
  results: PlatformResult[];
  synthesis?: InsightSynthesis;
  timestamp: string;
  durationMs?: number;
  isCached?: boolean;
}
