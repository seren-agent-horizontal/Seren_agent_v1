import { NextRequest, NextResponse } from "next/server";

// Node.js runtime required: in-memory rate limiter uses module-level state that
// Edge Runtime resets on every request. For Vercel streaming, consider upgrading
// to an external rate limit store (e.g. Vercel KV / Redis) and re-enabling edge.
export const maxDuration = 300; // 5 min — requires Vercel Pro plan

type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
  resetAtMs: number;
};

const messageRateLimitStore = new Map<string, number[]>();

function getAnthropicCompatibleApiKey(): string | undefined {
  const explicitMiniMax = process.env.MINIMAX_API_KEY?.trim();
  if (explicitMiniMax) return explicitMiniMax;
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
  return anthropicKey || undefined;
}

function getClientIp(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headers.get("x-real-ip") ??
    "unknown"
  );
}

function checkMessageRateLimit(key: string): RateLimitResult {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 30;
  const windowStart = now - windowMs;
  const timestamps = (messageRateLimitStore.get(key) ?? []).filter((t) => t > windowStart);

  if (timestamps.length >= maxRequests) {
    const resetAtMs = (timestamps[0] ?? now) + windowMs;
    return {
      allowed: false,
      remaining: 0,
      retryAfterMs: resetAtMs - now,
      resetAtMs,
    };
  }

  timestamps.push(now);
  messageRateLimitStore.set(key, timestamps);
  return {
    allowed: true,
    remaining: maxRequests - timestamps.length,
    retryAfterMs: 0,
    resetAtMs: (timestamps[0] ?? now) + windowMs,
  };
}

function rateLimitResponse(result: RateLimitResult): NextResponse {
  const retryAfterSec = Math.ceil(result.retryAfterMs / 1000);
  return NextResponse.json(
    {
      error: "Too Many Requests",
      retryAfter: retryAfterSec,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSec),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(Math.ceil(result.resetAtMs / 1000)),
      },
    }
  );
}

function scrubApiKey(text: string): string {
  return text
    .replace(/sk-ant-[A-Za-z0-9\-_]{10,}/g, "sk-ant-****")
    .replace(/sk-cp-[A-Za-z0-9\-_]{10,}/g, "sk-cp-****")
    .replace(/(Bearer\s+)[A-Za-z0-9\-_.]{20,}/gi, "$1****")
    .replace(/(api[_-]?key["'\s:=]+)[A-Za-z0-9\-_]{20,}/gi, "$1****");
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);

  // ── Rate limiting: 30 messages/min per IP ─────────────────────────────────
  const rl = checkMessageRateLimit(ip);
  if (!rl.allowed) {
    return rateLimitResponse(rl) as unknown as NextResponse;
  }

  try {
    const body = await req.json();
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

    // ANTHROPIC_API_KEY stays server-side; never echoed to the browser
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const apiKey = getAnthropicCompatibleApiKey();
    if (apiKey) {
      headers["Authorization"] = `Bearer ${apiKey}`;
    }

    const response = await fetch(`${apiUrl}/api/chat`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Backend request failed" },
        { status: response.status }
      );
    }

    // Stream the response through without buffering
    return new NextResponse(response.body, {
      headers: {
        "Content-Type": response.headers.get("Content-Type") ?? "application/json",
      },
    });
  } catch (error) {
    // Scrub potential API keys from error messages before logging
    const message = error instanceof Error ? scrubApiKey(error.message) : "Unknown error";
    console.error("Chat API error:", message);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
