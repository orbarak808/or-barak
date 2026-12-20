"use client";

import { useSyncExternalStore } from "react";

/*
 * Whether a story is playing full-screen (Watch mode). The story player sets
 * it; the site's navbar and footer step aside while it is on. Everywhere
 * else, library pages included, they show as usual.
 */
let watching = false;
const listeners = new Set<() => void>();

export function setStoryWatchMode(next: boolean) {
  if (watching === next) return;
  watching = next;
  listeners.forEach((fn) => fn());
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

export function HideInWatchMode({ children }: { children: React.ReactNode }) {
  const hidden = useSyncExternalStore(
    subscribe,
    () => watching,
    () => false
  );
  return hidden ? null : children;
}
