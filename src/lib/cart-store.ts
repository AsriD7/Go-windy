"use client";

import { useSyncExternalStore } from "react";
import type { ScheduleSelection } from "@/lib/schedule";

export interface CartBikeItem {
  bikeId: string;
  bikeName: string;
  bikeSlug: string;
  categoryName: string;
  categoryCode: string;
  hourlyRate: number;
  imageUrl: string | null;
  checkedScheduleKey?: string | null;
}

export function getScheduleKey(schedule: ScheduleSelection): string {
  const duration = Number.isFinite(Number(schedule.durationHours))
    ? Math.floor(Number(schedule.durationHours))
    : 1;
  return `${schedule.date}|${schedule.startTime}|${duration}`;
}

export interface CartState {
  items: CartBikeItem[];
  schedule: ScheduleSelection | null;
}

const STORAGE_KEY = "kayuh_cart_v3";

const EMPTY_STATE: CartState = { items: [], schedule: null };

let cachedState: CartState = EMPTY_STATE;
let hasHydratedFromStorage = false;
const listeners = new Set<() => void>();

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function normalizeSchedule(value: unknown): ScheduleSelection | null {
  if (!value || typeof value !== "object") return null;
  const r = value as Record<string, unknown>;
  const duration = toFiniteNumber(r.durationHours);
  if (
    typeof r.date !== "string" ||
    typeof r.startTime !== "string" ||
    duration === null ||
    duration <= 0
  ) {
    return null;
  }
  return {
    date: r.date,
    startTime: r.startTime,
    durationHours: duration,
  };
}

function normalizeCartBike(value: unknown): CartBikeItem | null {
  if (!value || typeof value !== "object") return null;
  const r = value as Record<string, unknown>;
  const rate = toFiniteNumber(r.hourlyRate);
  if (
    typeof r.bikeId !== "string" ||
    typeof r.bikeName !== "string" ||
    typeof r.bikeSlug !== "string" ||
    rate === null ||
    rate < 0
  ) {
    return null;
  }
  return {
    bikeId: r.bikeId,
    bikeName: r.bikeName,
    bikeSlug: r.bikeSlug,
    categoryName: typeof r.categoryName === "string" ? r.categoryName : "",
    categoryCode: typeof r.categoryCode === "string" ? r.categoryCode : "",
    hourlyRate: rate,
    imageUrl: typeof r.imageUrl === "string" ? r.imageUrl : null,
    checkedScheduleKey:
      typeof r.checkedScheduleKey === "string" ? r.checkedScheduleKey : null,
  };
}

function readFromStorage(): CartState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return EMPTY_STATE;
    const r = parsed as Record<string, unknown>;
    const items = Array.isArray(r.items)
      ? r.items
          .map(normalizeCartBike)
          .filter((item): item is CartBikeItem => item !== null)
      : [];
    const schedule = normalizeSchedule(r.schedule);
    return { items, schedule };
  } catch {
    return EMPTY_STATE;
  }
}

function persistState(next: CartState) {
  cachedState = next;
  hasHydratedFromStorage = true;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  listeners.forEach((l) => l());
}

function getSnapshot(): CartState {
  if (typeof window === "undefined") return EMPTY_STATE;
  if (!hasHydratedFromStorage) {
    cachedState = readFromStorage();
    hasHydratedFromStorage = true;
  }
  return cachedState;
}

function getServerSnapshot(): CartState {
  return EMPTY_STATE;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === "undefined") {
    return () => {
      listeners.delete(listener);
    };
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      cachedState = readFromStorage();
      hasHydratedFromStorage = true;
      listeners.forEach((fn) => fn());
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

export function addBikeToCart(item: CartBikeItem): boolean {
  const normalized = normalizeCartBike(item);
  if (!normalized) return false;
  const current = getSnapshot();
  const existingIndex = current.items.findIndex(
    (i) => i.bikeId === normalized.bikeId
  );
  if (existingIndex !== -1) {
    if (normalized.checkedScheduleKey) {
      const updatedItems = current.items.map((existing, idx) =>
        idx === existingIndex
          ? { ...existing, checkedScheduleKey: normalized.checkedScheduleKey }
          : existing
      );
      persistState({ ...current, items: updatedItems });
    }
    return false;
  }
  persistState({ ...current, items: [...current.items, normalized] });
  return true;
}

export function markBikesAvailabilityForSchedule(
  availableBikeIds: string[],
  unavailableBikeIds: string[],
  schedule: ScheduleSelection
): void {
  const current = getSnapshot();
  const scheduleKey = getScheduleKey(schedule);
  const availableSet = new Set(availableBikeIds);
  const unavailableSet = new Set(unavailableBikeIds);
  let changed = false;

  const nextItems = current.items.map((item) => {
    if (availableSet.has(item.bikeId)) {
      if (item.checkedScheduleKey !== scheduleKey) {
        changed = true;
        return { ...item, checkedScheduleKey: scheduleKey };
      }
    } else if (unavailableSet.has(item.bikeId)) {
      if (item.checkedScheduleKey === scheduleKey) {
        changed = true;
        return { ...item, checkedScheduleKey: null };
      }
    }
    return item;
  });

  if (changed) {
    persistState({ ...current, items: nextItems });
  }
}

export function removeBikeFromCart(bikeId: string): void {
  const current = getSnapshot();
  const next = current.items.filter((i) => i.bikeId !== bikeId);
  if (next.length === current.items.length) return;
  persistState({ ...current, items: next });
}

export function setCartSchedule(schedule: ScheduleSelection | null): void {
  const current = getSnapshot();
  const normalized = schedule === null ? null : normalizeSchedule(schedule);
  persistState({ ...current, schedule: normalized });
}

export function clearCart(): void {
  persistState(EMPTY_STATE);
}

export function useCart() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return {
    items: state.items,
    schedule: state.schedule,
    count: state.items.length,
    hasBike: (bikeId: string) => state.items.some((i) => i.bikeId === bikeId),
    addBike: addBikeToCart,
    removeBike: removeBikeFromCart,
    setSchedule: setCartSchedule,
    markBikesAvailability: markBikesAvailabilityForSchedule,
    clearCart,
  };
}
