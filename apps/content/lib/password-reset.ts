/**
 * What to tell someone who asked for a reset link.
 *
 * Deliberately says the same thing whether or not the address has an account.
 * Anyone can reach this screen, so a reply that distinguished "sent" from "no
 * such user" would turn it into a way to find out who holds a studio account.
 * Supabase behaves the same way on its side: resetPasswordForEmail reports
 * success for an address it has never seen.
 *
 * The one thing worth saying out loud is a rate limit, because then no email
 * is coming and silence would leave someone waiting on it. Knowing a request
 * was throttled reveals nothing about whether the account exists.
 */
export type ResetOutcome = {
  tone: "sent" | "wait" | "broken";
  message: string;
};

const SENT =
  "If that address has a studio account, a reset link is on its way. It expires, and it only works once.";

export function resetOutcome(error: { message?: string } | null): ResetOutcome {
  if (!error) return { tone: "sent", message: SENT };

  const text = error.message ?? "";

  // Supabase throttles recovery emails per address and per project.
  if (/rate limit|too many requests|after \d+ seconds?/i.test(text)) {
    return {
      tone: "wait",
      message: "That has been asked for a few times already. Wait a minute, then try again.",
    };
  }

  // A real fault - the project is misconfigured, or the network failed. Saying
  // "sent" here would leave someone waiting for an email that never comes.
  if (/fetch|network|failed to send|smtp|configuration/i.test(text)) {
    return {
      tone: "broken",
      message: "The reset email could not be sent. Tell a super admin, who can send one for you.",
    };
  }

  // Anything else is treated as sent, so an unrecognised error cannot become
  // an answer to "does this person have an account?".
  return { tone: "sent", message: SENT };
}

/**
 * Where the emailed link should land. Taken from the page the request was made
 * on, so a local studio sends you back to localhost and the deployed one sends
 * you to content.kharis.org, with no build-time address to keep in step.
 *
 * Supabase only honours this if it is on the project's allowed redirect list;
 * otherwise it quietly substitutes the project Site URL.
 */
export function setPasswordUrl(origin: string) {
  return `${origin.replace(/\/+$/, "")}/set-password`;
}
