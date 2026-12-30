"use client";

import dynamic from "next/dynamic";
import { FormEvent, type ComponentType, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useKpSiteFeatures } from "@/components/KpSiteFeaturesProvider";
import { withBasePath } from "@/lib/base-path";

type MochiProps = {
  shape?: "cube" | "pill" | "hex" | "sphere";
  eyes?: "capsule" | "slant" | "dot" | "square";
  fill?: string;
  material?: "matte" | "satin" | "gloss";
  mood?: "auto" | "watching" | "asleep" | "happy" | "wobbling";
  showControls?: boolean;
  motion?: {
    follow?: number;
    bounce?: number;
    glances?: boolean;
    blink?: boolean;
    sleep?: number;
    tap?: boolean;
    scroll?: boolean;
    entrance?: "off" | "hop" | "wake";
  };
  styling?: {
    eyeColor?: string;
    shadow?: boolean;
    align?: "center" | "left" | "right";
  };
  outfit?: {
    season?: "off" | "auto" | "christmas";
    color?: string;
    accent?: string;
    snow?: boolean;
  };
};

const Mochi = dynamic(
  () => import("@/vendor/framer/Mochi.js") as Promise<{ default: ComponentType<MochiProps> }>,
  { ssr: false },
);

const MOCHI_MOTION: NonNullable<MochiProps["motion"]> = {
  follow: 65,
  bounce: 55,
  glances: true,
  blink: true,
  sleep: 45,
  tap: true,
  scroll: true,
  entrance: "off",
};

const MOCHI_OUTFIT_CHRISTMAS: NonNullable<MochiProps["outfit"]> = {
  season: "christmas",
  color: "#B5382F",
  accent: "#F3ECDD",
  snow: false,
};

const MOCHI_OUTFIT_DEFAULT: NonNullable<MochiProps["outfit"]> = {
  season: "off",
  color: "#B5382F",
  accent: "#F3ECDD",
  snow: false,
};

const MOCHI_STYLING: NonNullable<MochiProps["styling"]> = {
  shadow: true,
  align: "center",
};

function ChatMarkStatic({ size = 30 }: { size?: number }) {
  const { mascotChristmasHat } = useKpSiteFeatures();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      style={{ display: "block", flexShrink: 0 }}
    >
      <rect
        x="8"
        y="16"
        width="32"
        height="26"
        rx="9"
        fill="#F3F1ED"
        stroke="#D8D2C8"
        strokeWidth="1.5"
      />
      <path
        d="M9.5 34.5C12 39 36 39 38.5 34.5V35C38.5 39 35 41.5 31 41.5H17C13 41.5 9.5 39 9.5 35V34.5Z"
        fill="#E4DDD2"
      />
      <rect x="17" y="23.5" width="3.8" height="7" rx="1.9" fill="#1C1A19" />
      <rect x="27.2" y="23.5" width="3.8" height="7" rx="1.9" fill="#1C1A19" />
      <circle cx="18.3" cy="25.3" r="0.9" fill="#FFFFFF" />
      <circle cx="28.5" cy="25.3" r="0.9" fill="#FFFFFF" />
      {mascotChristmasHat ? (
        <>
          <rect x="9" y="34.5" width="30" height="4.8" rx="2.4" fill="#B5382F" />
          <rect x="28.5" y="36.5" width="4.6" height="6.8" rx="2" fill="#9E2D25" />
          <path
            d="M12 17.5C14 8.5 24 5.5 32.5 9.5C35.2 10.8 36.6 13.5 36.2 17.5H12Z"
            fill="#B5382F"
          />
          <rect
            x="10.5"
            y="15.2"
            width="27"
            height="4.8"
            rx="2.4"
            fill="#F3ECDD"
            stroke="#DDD4C3"
            strokeWidth="1"
          />
          <circle cx="35.8" cy="11.2" r="3.4" fill="#F3ECDD" stroke="#DDD4C3" strokeWidth="1" />
        </>
      ) : null}
    </svg>
  );
}

function ChatMark({ size = 54 }: { size?: number }) {
  const { mascotChristmasHat } = useKpSiteFeatures();
  const stage = Math.round(size * 1.45);
  return (
    <span
      aria-hidden="true"
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        overflow: "visible",
        pointerEvents: "none",
      }}
    >
      <span
        style={{
          position: "absolute",
          width: stage,
          height: stage,
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -52%)",
          pointerEvents: "none",
        }}
      >
        <Mochi
          shape="cube"
          eyes="capsule"
          fill="#F3F1ED"
          material="satin"
          mood="auto"
          showControls={false}
          motion={MOCHI_MOTION}
          styling={MOCHI_STYLING}
          outfit={mascotChristmasHat ? MOCHI_OUTFIT_CHRISTMAS : MOCHI_OUTFIT_DEFAULT}
        />
      </span>
    </span>
  );
}

type Turn = { role: "user" | "assistant"; content: string };

type Answer =
  | { state: "pending" }
  | { state: "streaming"; text: string }
  | { state: "received" | "failed"; text: string };

type Exchange = { id: number; question: string; answer: Answer };

const WELCOME =
  "Hi, I'm Grace, your assistant. I can help you find a KP2 branch, a service, or the right page.";

const CHIPS = [
  { label: "Find a branch", prompt: "Help me find a Kharis Phase 2 branch near me." },
  { label: "What's on", prompt: "What events are coming up, and where do I see them?" },
  { label: "Give", prompt: "How do I give?" },
  { label: "Contact", prompt: "How do I contact the team?" },
];

/** Drop characters that would be read as HTML if this string were inserted as markup. */
function neutralizeHtml(value: string) {
  return value.replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function safeHref(raw: string) {
  let url: URL;
  try {
    url = new URL(raw.trim(), "https://kharis.org");
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password) return null;
  const local = url.hostname === "kharis.org" || url.hostname === "www.kharis.org";
  const href = local
    ? withBasePath(`${url.pathname}${url.search}${url.hash}`)
    : url.protocol === "https:"
      ? url.href
      : "";
  return href ? neutralizeHtml(href) : null;
}

function Reply({ text }: { text: string }) {
  const chunks = text.split(/(\[[^\]]+\]\([^)\s]+\))/g);
  return (
    <>
      {chunks.map((chunk, index) => {
        const match = chunk.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
        if (!match) return <span key={index}>{neutralizeHtml(chunk)}</span>;
        const href = safeHref(match[2]);
        const label = neutralizeHtml(match[1]);
        if (!href) return <span key={index}>{label}</span>;
        return (
          <a key={index} href={href}>
            {label}
          </a>
        );
      })}
    </>
  );
}

export function GraceChat() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const nextId = useRef(0);
  const exchangesRef = useRef<Exchange[]>([]);
  const logRef = useRef<HTMLDivElement>(null);
  const followLatest = useRef(true);

  useEffect(() => {
    const log = logRef.current;
    if (log && followLatest.current) log.scrollTop = log.scrollHeight;
  }, [open, exchanges]);

  function publish(updated: Exchange[]) {
    exchangesRef.current = updated;
    setExchanges(updated);
  }

  async function send(text: string) {
    const question = text.trim();
    if (!question) return;
    const id = nextId.current++;
    const exchange: Exchange = { id, question, answer: { state: "pending" } };
    const next = [...exchangesRef.current, exchange];
    followLatest.current = true;
    publish(next);
    setInput("");

    function setAnswer(answer: Answer) {
      publish(exchangesRef.current.map((item) => (item.id === id ? { ...item, answer } : item)));
    }

    // Snapshot what the visitor had said and received when they sent this question.
    const messages = next.flatMap<Turn>(({ question, answer }) => {
      const turns: Turn[] = [{ role: "user", content: question }];
      if (answer.state === "received") turns.push({ role: "assistant", content: answer.text });
      return turns;
    });
    try {
      const response = await fetch(withBasePath("/api/chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
        body: JSON.stringify({ page: pathname || "/", messages: messages.slice(-12) }),
        signal: AbortSignal.timeout(60_000),
      });
      if (
        response.ok &&
        response.body &&
        response.headers.get("content-type")?.startsWith("text/event-stream")
      ) {
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        let text = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += value;
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const event = JSON.parse(line.slice(5));
            if (event.type === "chunk" && typeof event.text === "string") {
              text += event.text;
              setAnswer({ state: "streaming", text });
            } else if (event.type === "done" && (event.reply || text)) {
              setAnswer({ state: "received", text: event.reply || text });
              return;
            } else if (event.type === "error") {
              setAnswer({ state: "failed", text: event.error || "Please try again." });
              return;
            }
          }
        }
        throw new Error("Incomplete reply");
      }
      const data = (await response.json()) as { ok?: boolean; reply?: string; error?: string };
      if (!response.ok || !data.ok || !data.reply?.trim()) {
        setAnswer({
          state: "failed",
          text: data.error || "Grace couldn't reply. Please try again.",
        });
        return;
      }
      setAnswer({ state: "received", text: data.reply });
    } catch {
      setAnswer({ state: "failed", text: "Grace couldn't reply. Please try again." });
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void send(input);
  }

  return (
    <div className="kp-grace">
      {open ? (
        <section className="kp-grace__panel" aria-label="Chat with Grace">
          <header className="kp-grace__head">
            <span className="kp-grace__mark">
              <ChatMarkStatic size={30} />
            </span>
            <div>
              <strong>Grace</strong>
              <p>Your KP2 assistant</p>
            </div>
            <button type="button" className="kp-grace__close" onClick={() => setOpen(false)}>
              Close
            </button>
          </header>
          <div
            className="kp-grace__log"
            role="log"
            aria-label="Conversation with Grace"
            ref={logRef}
            onScroll={(event) => {
              const log = event.currentTarget;
              followLatest.current = log.scrollHeight - log.scrollTop - log.clientHeight < 32;
            }}
          >
            <div className="kp-grace__bubble kp-grace__bubble--assistant">{WELCOME}</div>
            {exchanges.length === 0 && (
              <div className="kp-grace__chips">
                {CHIPS.map((chip) => (
                  <button key={chip.label} type="button" onClick={() => void send(chip.prompt)}>
                    {chip.label}
                  </button>
                ))}
              </div>
            )}
            {exchanges.map(({ id, question, answer }) => (
              <div key={id}>
                <div className="kp-grace__bubble kp-grace__bubble--user">
                  <Reply text={question} />
                </div>
                {answer.state === "received" || answer.state === "streaming" ? (
                  <div className="kp-grace__bubble kp-grace__bubble--assistant">
                    <Reply text={answer.text} />
                  </div>
                ) : answer.state === "failed" ? (
                  <p className="kp-grace__error">{answer.text}</p>
                ) : (
                  <p className="kp-grace__status">Grace is typing…</p>
                )}
              </div>
            ))}
          </div>
          <form className="kp-grace__form" onSubmit={onSubmit}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={1500}
              placeholder="Ask Grace"
              aria-label="Message Grace"
            />
            <button type="submit" disabled={!input.trim()}>
              Send
            </button>
          </form>
        </section>
      ) : (
        <button
          type="button"
          className="kp-grace__fab"
          aria-label="Open chat with Grace"
          onClick={() => setOpen(true)}
        >
          <ChatMark size={54} />
        </button>
      )}
    </div>
  );
}
