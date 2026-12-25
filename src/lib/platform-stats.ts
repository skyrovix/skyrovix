import { createServerFn } from "@tanstack/react-start";
import type { PublicPlatformStats, PublicPricingInfo } from "./platform-stats.server";

export type { PublicPlatformStats, PublicPricingInfo };

export const getPublicPlatformStats = createServerFn({ method: "GET" })
  .handler(async (): Promise<PublicPlatformStats> => {
    const { getPublicPlatformStatsServer } = await import("./platform-stats.server");
    return getPublicPlatformStatsServer();
  });

export const getPublicPricing = createServerFn({ method: "GET" })
  .handler(async (): Promise<PublicPricingInfo> => {
    const { getPublicPricingServer } = await import("./platform-stats.server");
    return getPublicPricingServer();
  });
