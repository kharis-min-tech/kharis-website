import type { SpotlightTheme } from "@/lib/spotlight";

export interface Kp2SpotlightThemeStyle {
  editionLabel: string;
  sheetClass: string;
  mastheadClass: string;
  heroClass: string;
  badgeClass: string;
  detailCardClass: string;
  highlightCardClass: string;
  highlightTimeClass: string;
  closingCardClass: string;
  ctaClass: string;
  secondaryBtnClass: string;
  pillClass: string;
  pillDotClass: string;
  accentHex: string;
  secondaryHex: string;
  stampText: string;
}

export const KP2_SPOTLIGHT_THEMES: Record<SpotlightTheme, Kp2SpotlightThemeStyle> = {
  christmas: {
    editionLabel: "KP2 SPOTLIGHT // CHRISTMAS EDITION",
    sheetClass:
      "border-[4px] border-[#151218] bg-[#faf8ff] text-[#151218] shadow-[10px_10px_0_#151218]",
    mastheadClass: "border-b-[3px] border-[#151218] bg-[#073042] text-white",
    heroClass:
      "bg-[radial-gradient(ellipse_62%_65%_at_14%_20%,rgba(18,186,255,0.44),transparent_56%),radial-gradient(ellipse_55%_60%_at_52%_86%,rgba(192,132,252,0.36),transparent_56%),radial-gradient(ellipse_52%_58%_at_88%_18%,rgba(168,228,44,0.28),transparent_54%),radial-gradient(ellipse_60%_55%_at_86%_84%,rgba(18,168,42,0.42),transparent_56%),linear-gradient(138deg,#062a3b_0%,#0d2438_42%,#1a183b_70%,#083321_100%)] text-white",
    badgeClass: "border-2 border-[#151218] bg-[#A8E42C] text-[#151218] shadow-[3px_3px_0_#151218]",
    detailCardClass:
      "border-[3px] border-[#151218] bg-white text-[#151218] shadow-[4px_4px_0_#12BAFF]",
    highlightCardClass:
      "border-[3px] border-[#151218] bg-white text-[#151218] shadow-[5px_5px_0_#12A82A]",
    highlightTimeClass: "bg-[#C084FC] text-[#151218] border-2 border-[#151218]",
    closingCardClass:
      "border-[3px] border-[#151218] bg-gradient-to-r from-[#073042] via-[#122645] to-[#0a3b20] text-white shadow-[6px_6px_0_#A8E42C]",
    ctaClass:
      "border-[3px] border-[#151218] bg-[#D8B4FE] text-[#151218] shadow-[4px_4px_0_#151218] hover:bg-[#e5cbff] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#151218]",
    secondaryBtnClass: "border-[3px] border-[#151218] bg-white text-[#151218] hover:bg-[#f3e8ff]",
    pillClass:
      "border-2 border-[#151218] bg-[#073042] text-white shadow-[4px_4px_0_#12BAFF] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none",
    pillDotClass: "bg-[#A8E42C]",
    accentHex: "#12BAFF",
    secondaryHex: "#D8B4FE",
    stampText: "DEC 2026",
  },
  nye: {
    editionLabel: "KP2 SPOTLIGHT // CROSSOVER '27",
    sheetClass:
      "border-[4px] border-[#151218] bg-[#140c26] text-[#faf8ff] shadow-[10px_10px_0_#ffde59]",
    mastheadClass: "border-b-[3px] border-[#ffde59]/40 bg-[#0c0618] text-white",
    heroClass:
      "bg-[radial-gradient(circle_at_80%_20%,rgba(255,222,89,0.34),transparent_48%),radial-gradient(circle_at_18%_82%,rgba(99,14,212,0.75),transparent_55%),linear-gradient(145deg,#210a4d_0%,#110724_58%,#080412_100%)] text-white",
    badgeClass: "border-2 border-[#151218] bg-[#ffde59] text-[#151218] shadow-[3px_3px_0_#151218]",
    detailCardClass:
      "border-[3px] border-[#ffde59]/35 bg-[#1d1136] text-white shadow-[4px_4px_0_#630ed4]",
    highlightCardClass:
      "border-[3px] border-[#151218] bg-[#faf8ff] text-[#151218] shadow-[5px_5px_0_#ffde59]",
    highlightTimeClass: "bg-[#630ed4] text-white border-2 border-[#151218]",
    closingCardClass:
      "border-[3px] border-[#ffde59] bg-[#630ed4] text-white shadow-[6px_6px_0_#151218]",
    ctaClass:
      "border-[3px] border-[#151218] bg-[#ffde59] text-[#151218] shadow-[4px_4px_0_#151218] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#151218]",
    secondaryBtnClass: "border-[3px] border-white/30 bg-white/10 text-white hover:bg-white/20",
    pillClass:
      "border-2 border-[#151218] bg-[#ffde59] text-[#151218] shadow-[4px_4px_0_#151218] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none",
    pillDotClass: "bg-[#630ed4]",
    accentHex: "#ffde59",
    secondaryHex: "#9b7bff",
    stampText: "2027",
  },
  announcement: {
    editionLabel: "KP2 SPOTLIGHT // SPECIAL EDITION",
    sheetClass:
      "border-[4px] border-[#151218] bg-[#faf8ff] text-[#151218] shadow-[10px_10px_0_#630ed4]",
    mastheadClass: "border-b-[3px] border-[#151218] bg-[#630ed4] text-white",
    heroClass:
      "bg-[radial-gradient(circle_at_20%_25%,rgba(255,222,89,0.28),transparent_48%),linear-gradient(145deg,#630ed4_0%,#3a0782_60%,#180833_100%)] text-white",
    badgeClass: "border-2 border-[#151218] bg-[#ffde59] text-[#151218] shadow-[3px_3px_0_#151218]",
    detailCardClass:
      "border-[3px] border-[#151218] bg-white text-[#151218] shadow-[4px_4px_0_#151218]",
    highlightCardClass:
      "border-[3px] border-[#151218] bg-white text-[#151218] shadow-[5px_5px_0_#630ed4]",
    highlightTimeClass: "bg-[#630ed4] text-white border-2 border-[#151218]",
    closingCardClass:
      "border-[3px] border-[#151218] bg-[#151218] text-white shadow-[6px_6px_0_#ffde59]",
    ctaClass:
      "border-[3px] border-[#151218] bg-[#ffde59] text-[#151218] shadow-[4px_4px_0_#151218] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#151218]",
    secondaryBtnClass: "border-[3px] border-[#151218] bg-white text-[#151218] hover:bg-[#eeedf5]",
    pillClass:
      "border-2 border-[#151218] bg-[#630ed4] text-white shadow-[4px_4px_0_#151218] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none",
    pillDotClass: "bg-[#ffde59]",
    accentHex: "#ffde59",
    secondaryHex: "#630ed4",
    stampText: "KP2",
  },
  custom: {
    editionLabel: "KP2 SPOTLIGHT",
    sheetClass:
      "border-[4px] border-[#151218] bg-[#faf8ff] text-[#151218] shadow-[10px_10px_0_#151218]",
    mastheadClass: "border-b-[3px] border-[#151218] bg-[#151218] text-white",
    heroClass: "bg-gradient-to-br from-[#1f1a2c] to-[#121014] text-white",
    badgeClass: "border-2 border-[#151218] bg-[#ffde59] text-[#151218] shadow-[3px_3px_0_#151218]",
    detailCardClass:
      "border-[3px] border-[#151218] bg-white text-[#151218] shadow-[4px_4px_0_#151218]",
    highlightCardClass:
      "border-[3px] border-[#151218] bg-white text-[#151218] shadow-[5px_5px_0_#151218]",
    highlightTimeClass: "bg-[#151218] text-white border-2 border-[#151218]",
    closingCardClass:
      "border-[3px] border-[#151218] bg-[#151218] text-white shadow-[6px_6px_0_#ffde59]",
    ctaClass:
      "border-[3px] border-[#151218] bg-[#ffde59] text-[#151218] shadow-[4px_4px_0_#151218] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#151218]",
    secondaryBtnClass: "border-[3px] border-[#151218] bg-white text-[#151218] hover:bg-[#eeedf5]",
    pillClass:
      "border-2 border-[#151218] bg-[#151218] text-white shadow-[4px_4px_0_#ffde59] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none",
    pillDotClass: "bg-[#ffde59]",
    accentHex: "#ffde59",
    secondaryHex: "#ffffff",
    stampText: "KP2",
  },
};
