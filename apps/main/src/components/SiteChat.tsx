"use client";

import { usePathname } from "next/navigation";
import { lazy, Suspense, useState } from "react";
import { ChatIcon } from "@/components/ChatIcon";
import { markChatOpened, useChatAttention } from "@/components/useChatAttention";
import { LIFE_GALLERY_WIDE_QUERY } from "@/lib/life-gallery";
import { useMediaQuery } from "@/lib/use-media-query";
import "./chat-attention.css";

const loadChat = () => import("@/components/LifeChatbot");

const LifeChatbot = lazy(() => loadChat().then((m) => ({ default: m.LifeChatbot })));

// What Grace's attention bubble says, by page, so the nudge reads as a
// relevant offer rather than the same generic "Need help?" everywhere.
const CONTEXT_BUBBLES: Record<string, string> = {
  "/": "Need help?",
  "/about": "Want to know more about us?",
  "/messages": "Want help finding a message?",
  "/locations": "Let me help you find a branch",
};
const DEFAULT_BUBBLE = "Need help?";

function Launcher({
  busy = false,
  pop = false,
  className = "",
  onOpen,
}: {
  busy?: boolean;
  pop?: boolean;
  className?: string;
  onOpen?: () => void;
}) {
  const [popping, setPopping] = useState(pop);
  return (
    <button
      type="button"
      className={`life-chat__fab${popping ? " chat-attn--pop" : ""} ${className}`.trim()}
      aria-label="Open chat with Grace"
      aria-busy={busy || undefined}
      onClick={onOpen}
      onPointerEnter={() => void loadChat()}
      onFocus={() => void loadChat()}
      onAnimationEnd={(e) => {
        if (e.animationName === "chat-attn-pop") setPopping(false);
      }}
    >
      <ChatIcon />
    </button>
  );
}

function AttentionCue({
  bouncing,
  bubble,
  text,
}: {
  bouncing: boolean;
  bubble: boolean;
  text: string;
}) {
  return (
    <>
      <span className={`chat-attn__shadow${bouncing ? " is-on" : ""}`} aria-hidden />
      <span className={`chat-attn__bubble${bubble ? " is-on" : ""}`} aria-hidden>
        {text}
      </span>
    </>
  );
}

/**
 * Grace chat on every page. Lives in the root layout so the conversation survives navigation.
 * The chat code loads on demand, with an automatic prompt in the desktop Life gallery.
 * On other pages the launcher pops in and bounces now and then for
 * people who keep scrolling, until the chat has been opened once.
 */
export function SiteChat() {
  const pathname = usePathname();
  const onLife = pathname === "/life";
  const wideGallery = useMediaQuery(LIFE_GALLERY_WIDE_QUERY);
  const autoNudge = onLife && wideGallery;
  const [requested, setRequested] = useState(false);
  const [phoneStartSheet, setPhoneStartSheet] = useState(false);
  const [loaded, setLoaded] = useState(autoNudge);
  const [opened, setOpened] = useState(false);
  // Once the chat has loaded it stays mounted, so leaving Life keeps the conversation.
  if (autoNudge && !loaded) setLoaded(true);

  const cueOn = !onLife && !opened;
  const { bouncing, bubble } = useChatAttention(cueOn);
  const fabClass = bouncing ? "chat-attn--bounce" : "";
  const markOpened = () => {
    markChatOpened();
    setOpened(true);
  };

  const bubbleText = CONTEXT_BUBBLES[pathname ?? ""] ?? DEFAULT_BUBBLE;
  const cue = cueOn ? <AttentionCue bouncing={bouncing} bubble={bubble} text={bubbleText} /> : null;

  if (!loaded && !requested) {
    return (
      <>
        {cue}
        <Launcher
          pop
          className={fabClass}
          onOpen={() => {
            markOpened();
            setRequested(true);
            setPhoneStartSheet(window.matchMedia("(max-width: 639px)").matches);
          }}
        />
      </>
    );
  }
  return (
    <>
      {cue}
      <Suspense fallback={<Launcher busy />}>
        <LifeChatbot
          nudge={autoNudge && !requested && !phoneStartSheet}
          startOpen={requested && !phoneStartSheet}
          startSheet={phoneStartSheet}
          onStartSheetClose={() => setPhoneStartSheet(false)}
          fabClassName={fabClass}
          onOpen={markOpened}
        />
      </Suspense>
    </>
  );
}
