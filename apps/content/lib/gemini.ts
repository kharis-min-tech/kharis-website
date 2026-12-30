import { recentGraceTurns } from "../../../shared/grace-history";

type Turn = { role: "user" | "assistant"; content: string };

const MODELS = ["gemini-3.1-flash-lite", "gemini-3.6-flash"] as const;

export function chatTurns(input: unknown): Turn[] {
  return recentGraceTurns(input, 12, 1500);
}

export async function askGemini(apiKey: string, system: string, turns: Turn[]) {
  const contents = turns.map((turn) => ({
    role: turn.role === "assistant" ? "model" : "user",
    parts: [{ text: turn.content }],
  }));

  for (const model of MODELS) {
    let response: Response;
    try {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          signal: AbortSignal.timeout(8000),
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents,
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 360,
              thinkingConfig: { thinkingBudget: 0 },
            },
          }),
        },
      );
    } catch {
      continue;
    }

    if (response.status === 404) continue;
    if (!response.ok) {
      if (response.status === 429 || response.status >= 500) continue;
      return { ok: false as const, error: "Something went wrong. Please try again in a moment." };
    }

    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const reply =
      data.candidates?.[0]?.content?.parts
        ?.map((part) => part.text || "")
        .join("")
        .trim() || "";
    if (reply) return { ok: true as const, reply };
  }

  return {
    ok: false as const,
    error: "I'm a bit busy right now, please try again in a moment.",
  };
}
