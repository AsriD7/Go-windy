"use server";

import { getBikeDetailBySlug, type RentalRulesSummary } from "@/lib/catalog";
import type { CatalogBikeItem } from "@/lib/catalog";

export interface BikeDetailPayload {
  bike: CatalogBikeItem;
  rules: RentalRulesSummary;
  isPreviewMode: boolean;
}

export async function getBikeDetailAction(
  slug: string
): Promise<BikeDetailPayload | null> {
  if (!slug) return null;
  const detail = await getBikeDetailBySlug(slug);
  if (!detail) return null;
  return {
    bike: detail.bike,
    rules: detail.rules,
    isPreviewMode: detail.isPreviewMode,
  };
}
