import type { SpotlightTheme } from "@/lib/spotlight";

export interface SpotlightThemeStyle {
  editionLabel: string;
  sheetClass: string;
  mastheadClass: string;
  heroArtworkClass: string;
  badgeClass: string;
  detailTileClass: string;
  highlightCardClass: string;
  highlightTimeClass: string;
  closingBoxClass: string;
  ctaClass: string;
  secondaryBtnClass: string;
  pillClass: string;
  pillDotClass: string;
  accentHex: string;
  secondaryAccentHex: string;
}

export const SPOTLIGHT_THEME_STYLES: Record<SpotlightTheme, SpotlightThemeStyle> = {
  christmas: {
    editionLabel: "Kharis Church Spotlight · Christmas Edition",
    sheetClass:
      "bg-gradient-to-b from-[#132c23] via-[#10241d] to-[#160b0e] border-[#B27F49]/35 text-white",
    mastheadClass: "border-b border-[#B27F49]/25 bg-[#163329]/92 backdrop-blur-md",
    heroArtworkClass:
      "bg-[radial-gradient(ellipse_80%_75%_at_18%_22%,rgba(160,6,27,0.52),transparent_58%),radial-gradient(ellipse_70%_65%_at_82%_76%,rgba(40,96,76,0.55),transparent_60%),radial-gradient(ellipse_55%_45%_at_55%_10%,rgba(178,127,73,0.28),transparent_55%),linear-gradient(142deg,#2c0810_0%,#1c0b10_36%,#122921_74%,#1b2c23_100%)]",
    badgeClass: "bg-[#B27F49]/20 text-[#f1d5a8] border border-[#B27F49]/50",
    detailTileClass: "border-[#B27F49]/22 bg-[#28604C]/22",
    highlightCardClass:
      "border-[#B27F49]/22 bg-[#3E5647]/20 hover:border-[#B27F49]/45 hover:bg-[#28604C]/28",
    highlightTimeClass: "text-[#dfb06e]",
    closingBoxClass:
      "border-[#B27F49]/35 bg-gradient-to-r from-[#28604C]/55 via-[#3E5647]/42 to-[#A0061B]/38",
    ctaClass:
      "bg-[#fffdf9] text-[#1a1210] hover:bg-[#f5e7d2] border border-[#B27F49]/45 shadow-[0_8px_24px_rgba(0,0,0,0.32)]",
    secondaryBtnClass:
      "border-[#B27F49]/35 bg-[#3E5647]/30 text-white/90 hover:bg-[#28604C]/55 hover:border-[#B27F49]/60",
    pillClass: "bg-[#28604C]/95 border-[#B27F49]/60 hover:border-[#B27F49] hover:bg-[#3E5647]",
    pillDotClass: "bg-[#B27F49]",
    accentHex: "#B27F49",
    secondaryAccentHex: "#A0061B",
  },
  nye: {
    editionLabel: "Kharis Church Spotlight · Crossover Edition",
    sheetClass:
      "bg-gradient-to-b from-[#0d0720] via-[#090516] to-[#060310] border-purple-300/25 text-white",
    mastheadClass: "border-b border-purple-300/15 bg-[#0a0619]/90 backdrop-blur-md",
    heroArtworkClass:
      "bg-[radial-gradient(ellipse_70%_60%_at_78%_18%,rgba(255,222,89,0.28),transparent_52%),radial-gradient(ellipse_75%_65%_at_22%_82%,rgba(99,14,212,0.58),transparent_58%),linear-gradient(155deg,#140933_0%,#090517_54%,#18102b_100%)]",
    badgeClass: "bg-[#ffde59]/15 text-[#ffde59] border border-[#ffde59]/40",
    detailTileClass: "border-purple-300/20 bg-white/[0.035]",
    highlightCardClass: "border-purple-300/18 bg-white/[0.03] hover:border-[#ffde59]/40",
    highlightTimeClass: "text-[#ffde59]",
    closingBoxClass:
      "border-purple-300/25 bg-gradient-to-r from-[#190c3d]/85 via-[#110829]/85 to-[#1c1328]/85",
    ctaClass:
      "bg-[#ffde59] text-[#14111b] hover:bg-[#ffe885] shadow-[0_10px_30px_rgba(255,222,89,0.3)]",
    secondaryBtnClass: "border-purple-300/25 bg-white/[0.04] text-white/85 hover:bg-white/[0.1]",
    pillClass: "bg-[#100824]/95 border-[#ffde59]/45 hover:border-[#ffde59]/80 hover:bg-[#180c36]",
    pillDotClass: "bg-[#ffde59]",
    accentHex: "#ffde59",
    secondaryAccentHex: "#9b7bff",
  },
  announcement: {
    editionLabel: "Kharis Church Spotlight",
    sheetClass:
      "bg-gradient-to-b from-[#160a30] via-[#100822] to-[#0a0616] border-purple-300/25 text-white",
    mastheadClass: "border-b border-purple-300/15 bg-[#120828]/90 backdrop-blur-md",
    heroArtworkClass:
      "bg-[radial-gradient(ellipse_65%_55%_at_25%_22%,rgba(155,123,255,0.35),transparent_55%),radial-gradient(ellipse_70%_60%_at_82%_78%,rgba(99,14,212,0.52),transparent_58%),linear-gradient(155deg,#210c48_0%,#110826_55%,#0a0616_100%)]",
    badgeClass: "bg-[#630ed4]/35 text-purple-100 border border-purple-300/35",
    detailTileClass: "border-purple-300/18 bg-white/[0.035]",
    highlightCardClass: "border-purple-300/18 bg-white/[0.03] hover:border-purple-300/35",
    highlightTimeClass: "text-[#c4a6ff]",
    closingBoxClass: "border-purple-300/20 bg-[#1a0d38]/80",
    ctaClass:
      "bg-[#630ed4] text-white hover:bg-[#7722ea] border border-purple-300/30 shadow-[0_10px_28px_rgba(99,14,212,0.45)]",
    secondaryBtnClass: "border-white/20 bg-white/[0.04] text-white/85 hover:bg-white/[0.1]",
    pillClass: "bg-[#120922]/95 border-purple-400/40 hover:border-purple-300/75 hover:bg-[#1a0d30]",
    pillDotClass: "bg-[#9b7bff]",
    accentHex: "#c4a6ff",
    secondaryAccentHex: "#630ed4",
  },
  custom: {
    editionLabel: "Kharis Church Spotlight",
    sheetClass:
      "bg-gradient-to-b from-[#141418] via-[#100e15] to-[#0a090d] border-white/15 text-white",
    mastheadClass: "border-b border-white/10 bg-[#121116]/90 backdrop-blur-md",
    heroArtworkClass:
      "bg-[radial-gradient(circle_at_25%_20%,rgba(255,222,89,0.22),transparent_48%),radial-gradient(circle_at_80%_75%,rgba(155,123,255,0.3),transparent_55%),linear-gradient(145deg,#1d1927_0%,#0f0d15_100%)]",
    badgeClass: "bg-white/12 text-white border border-white/20",
    detailTileClass: "border-white/12 bg-white/[0.035]",
    highlightCardClass: "border-white/12 bg-white/[0.03] hover:border-white/25",
    highlightTimeClass: "text-white/90",
    closingBoxClass: "border-white/15 bg-white/[0.04]",
    ctaClass:
      "bg-white text-[#141418] hover:bg-neutral-100 shadow-[0_8px_24px_rgba(255,255,255,0.18)]",
    secondaryBtnClass: "border-white/20 bg-white/[0.04] text-white/85 hover:bg-white/[0.1]",
    pillClass: "bg-[#121116]/95 border-white/25 hover:border-white/55 hover:bg-[#1b1922]",
    pillDotClass: "bg-white",
    accentHex: "#ffffff",
    secondaryAccentHex: "#ffde59",
  },
};
