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
 * Interactive Framer Mochi mascot wearing its Christmas hat, replacing Grace's chat icon.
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
