"use client";

import { createContext, useContext } from "react";
import { DEFAULT_FASTING_SETTINGS, DEFAULT_SEASONAL_FEATURES } from "../../../shared/fasting";

export interface KpSiteFeatures {
  fastingEnabled: boolean;
  mascotChristmasHat: boolean;
}

const DEFAULT_FEATURES: KpSiteFeatures = {
  fastingEnabled: DEFAULT_FASTING_SETTINGS.isEnabled,
  mascotChristmasHat: DEFAULT_SEASONAL_FEATURES.mascotChristmasHat,
};

const KpSiteFeaturesContext = createContext<KpSiteFeatures>(DEFAULT_FEATURES);

export function KpSiteFeaturesProvider({
  features,
  children,
}: {
  features: KpSiteFeatures;
  children: React.ReactNode;
}) {
  return (
    <KpSiteFeaturesContext.Provider value={features}>{children}</KpSiteFeaturesContext.Provider>
  );
}

export function useKpSiteFeatures(): KpSiteFeatures {
  return useContext(KpSiteFeaturesContext);
}
