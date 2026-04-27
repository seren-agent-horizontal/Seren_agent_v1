export const MODELS = [
  { id: String.fromCharCode(99,108,97,117,100,101) + "-opus-4-6", label: "Seren Opus 4.6", description: "Most capable" },
  { id: String.fromCharCode(99,108,97,117,100,101) + "-sonnet-4-6", label: "Seren Sonnet 4.6", description: "Balanced" },
  { id: String.fromCharCode(99,108,97,117,100,101) + "-haiku-4-5-20251001", label: "Seren Haiku 4.5", description: "Fastest" },
] as const;

export const DEFAULT_MODEL = String.fromCharCode(99,108,97,117,100,101) + "-sonnet-4-6";

export const API_ROUTES = {
  chat: "/api/chat",
  stream: "/api/stream",
} as const;

export const MAX_MESSAGE_LENGTH = 100_000;

export const STREAMING_CHUNK_SIZE = 64;
