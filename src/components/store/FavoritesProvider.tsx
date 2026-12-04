"use client";

import { useCallback, useMemo, useSyncExternalStore, type ReactNode } from "react";

const STORAGE_KEY = "clothing-by-asma-favorites-v1";
type FavoritesState = { ids: string[]; ready: boolean };
const serverSnapshot: FavoritesState = { ids: [], ready: false };
let clientSnapshot: FavoritesState | null = null;
let storageSnapshot: string | null | undefined;
let storageUnavailable = false;
const listeners = new Set<() => void>();

function parseIds(raw: string | null) {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === "string"))] : [];
  } catch {
    return [];
  }
}

function getClientSnapshot(): FavoritesState {
  if (typeof window === "undefined") return serverSnapshot;
  if (storageUnavailable && clientSnapshot) return clientSnapshot;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (clientSnapshot && raw === storageSnapshot) return clientSnapshot;
    storageSnapshot = raw;
    storageUnavailable = false;
    clientSnapshot = { ids: parseIds(raw), ready: true };
  } catch {
    storageUnavailable = true;
    clientSnapshot ??= { ids: [], ready: true };
  }
  return clientSnapshot;
}

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    storageUnavailable = false;
    storageSnapshot = undefined;
    clientSnapshot = null;
    notify();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function toggle(productId: string) {
  const current = getClientSnapshot().ids;
  const ids = current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId];
  const raw = JSON.stringify(ids);
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
    storageSnapshot = raw;
    storageUnavailable = false;
  } catch {
    storageUnavailable = true;
  }
  clientSnapshot = { ids, ready: true };
  notify();
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  return children;
}

export function useFavorites() {
  const state = useSyncExternalStore(subscribe, getClientSnapshot, () => serverSnapshot);
  const toggleFavorite = useCallback((productId: string) => toggle(productId), []);
  return useMemo(() => ({
    ...state,
    count: state.ids.length,
    isFavorite: (productId: string) => state.ids.includes(productId),
    toggleFavorite,
  }), [state, toggleFavorite]);
}
