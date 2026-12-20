/**
 * Index of the sentence playing at time t: the last one that has started.
 * Binary search over the sentence start times. Before the first start, 0.
 */
export function sentenceIndexAt(timings: [number, number][], t: number) {
  let lo = 0;
  let hi = timings.length - 1;
  let found = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (timings[mid][0] <= t) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

/** 108.4 -> "1:48" */
export function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
