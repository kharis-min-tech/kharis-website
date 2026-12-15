"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_SITE_MEDIA } from "../lib/site-media-defaults";

type SiteMedia = typeof DEFAULT_SITE_MEDIA;
const SiteMediaContext = createContext<SiteMedia>(DEFAULT_SITE_MEDIA);

export function SiteMediaProvider({ media, children }: { media: SiteMedia; children: ReactNode }) {
  return <SiteMediaContext.Provider value={media}>{children}</SiteMediaContext.Provider>;
}

export function useSiteMedia() {
  return useContext(SiteMediaContext);
}
