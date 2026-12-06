import { describe, expect, it } from "vitest";
import { resetOutcome, setPasswordUrl } from "./password-reset";

describe("resetOutcome", () => {
  it("confirms without saying whether the account exists", () => {
    const sent = resetOutcome(null);
    expect(sent.tone).toBe("sent");
    expect(sent.message).toMatch(/if that address has a studio account/i);
  });

  /**
   * The point of the whole helper: anyone can reach the screen, so every
   * answer that is not a rate limit or an outright fault has to be the same
   * words. Otherwise the form becomes a way to test who holds an account.
   */
  it("gives an unrecognised error the same answer as success", () => {
    expect(resetOutcome({ message: "User not found" })).toEqual(resetOutcome(null));
    expect(resetOutcome({ message: "Unable to validate email address" })).toEqual(
      resetOutcome(null),
    );
    expect(resetOutcome({ message: "" })).toEqual(resetOutcome(null));
    expect(resetOutcome({})).toEqual(resetOutcome(null));
  });

  it("says so when the request was throttled", () => {
    for (const message of [
      "email rate limit exceeded",
      "Too many requests",
      "For security purposes, you can only request this after 54 seconds.",
    ]) {
      expect(resetOutcome({ message }).tone).toBe("wait");
    }
  });

  it("admits when nothing could be sent", () => {
    for (const message of [
      "Failed to fetch",
      "network error",
      "Error sending recovery email: smtp failure",
    ]) {
      expect(resetOutcome({ message }).tone).toBe("broken");
    }
  });

  it("points a broken send at someone who can help", () => {
    expect(resetOutcome({ message: "Failed to fetch" }).message).toMatch(/super admin/i);
  });
});

describe("setPasswordUrl", () => {
  it("lands on the set-password screen of the studio it was asked from", () => {
    expect(setPasswordUrl("https://content.kharis.org")).toBe(
      "https://content.kharis.org/set-password",
    );
    expect(setPasswordUrl("http://localhost:3002")).toBe("http://localhost:3002/set-password");
  });

  it("does not double the slash", () => {
    expect(setPasswordUrl("https://content.kharis.org/")).toBe(
      "https://content.kharis.org/set-password",
    );
  });
});
