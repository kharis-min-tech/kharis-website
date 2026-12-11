"use client";

import { createContext, useContext } from "react";
import { DEFAULT_FASTING_SETTINGS, DEFAULT_SEASONAL_FEATURES } from "../../../../shared/fasting";

export interface SiteFeatures {
  fastingEnabled: boolean;
  mascotChristmasHat: boolean;
}

const DEFAULT_FEATURES: SiteFeatures = {
  fastingEnabled: DEFAULT_FASTING_SETTINGS.isEnabled,
  mascotChristmasHat: DEFAULT_SEASONAL_FEATURES.mascotChristmasHat,
};

const SiteFeaturesContext = createContext<SiteFeatures>(DEFAULT_FEATURES);

export function SiteFeaturesProvider({
  features,
  children,
}: {
  features: SiteFeatures;
  children: React.ReactNode;
}) {
  return <SiteFeaturesContext.Provider value={features}>{children}</SiteFeaturesContext.Provider>;
}

export function useSiteFeatures(): SiteFeatures {
  return useContext(SiteFeaturesContext);
}
