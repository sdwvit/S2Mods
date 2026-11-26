import { logger } from "../logger.mts";

/** Hits and misses per cache level; one summary line per used level at exit, instead of a line per lookup. */
const stats: Record<string, { hits: number; misses: number }> = {};
const entry = (level: string) => (stats[level] ??= { hits: 0, misses: 0 });
export const cacheHit = (level: string) => void entry(level).hits++;
export const cacheMiss = (level: string) => void entry(level).misses++;

process.once("exit", () => {
  for (const [level, { hits, misses }] of Object.entries(stats)) logger.log(`Got ${level} hits/misses: ${hits}/${misses}`);
});
