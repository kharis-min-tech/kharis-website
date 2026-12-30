import { expect, it } from "vitest";
import { chatTurns } from "./gemini";

it("keeps the newest Studio question after six exchanges", () => {
  const messages = Array.from({ length: 13 }, (_, i) => ({
    role: i % 2 ? "assistant" : "user",
    content: String(i),
  }));
  expect(chatTurns(messages)).toEqual(messages.slice(2));
});
