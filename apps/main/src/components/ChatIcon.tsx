"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { useSiteFeatures } from "@/components/SiteFeaturesProvider";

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
  labels?: {
    altText?: string;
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

/**
 * Lightweight inline SVG representation of Mochi for small repeated avatars
 * (assistant messages, chat header, nudge) so only the floating launcher mounts
 * a live WebGL2 context and animation loop.
 */
export function ChatIconStatic({ size = 26 }: { size?: number }) {
  const { mascotChristmasHat } = useSiteFeatures();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      style={{ display: "block", flexShrink: 0 }}
    >
      {/* Rounded cream Mochi body */}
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
      {/* Subtle bottom shading */}
      <path
        d="M9.5 34.5C12 39 36 39 38.5 34.5V35C38.5 39 35 41.5 31 41.5H17C13 41.5 9.5 39 9.5 35V34.5Z"
        fill="#E4DDD2"
      />
      {/* Capsule eyes */}
      <rect x="17" y="23.5" width="3.8" height="7" rx="1.9" fill="#1C1A19" />
      <rect x="27.2" y="23.5" width="3.8" height="7" rx="1.9" fill="#1C1A19" />
      {/* Eye highlights */}
      <circle cx="18.3" cy="25.3" r="0.9" fill="#FFFFFF" />
      <circle cx="28.5" cy="25.3" r="0.9" fill="#FFFFFF" />
      {mascotChristmasHat ? (
        <>
          {/* Festive scarf */}
          <rect x="9" y="34.5" width="30" height="4.8" rx="2.4" fill="#B5382F" />
          <rect x="28.5" y="36.5" width="4.6" height="6.8" rx="2" fill="#9E2D25" />
          {/* Santa hat */}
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

/**
 * Interactive Framer Mochi mascot, replacing Grace's launcher chat icon.
 */
export function ChatIcon({ size = 56 }: { size?: number }) {
  const { mascotChristmasHat } = useSiteFeatures();
  // Mochi leaves headroom inside its frame for its Christmas hat, leaning, and hopping,
  // so sizing the inner stage ~1.45x makes the figure fill the launcher/avatar cleanly.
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
