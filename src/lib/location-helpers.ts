import type { Location } from "@/types/database";

export function getLocationMapsHref(location: Location): string | null {
  if (location.maps_url?.trim()) return location.maps_url.trim();
  if (
    typeof location.latitude === "number" &&
    typeof location.longitude === "number"
  ) {
    return `https://maps.google.com/?q=${location.latitude},${location.longitude}`;
  }
  return null;
}
