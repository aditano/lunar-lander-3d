import { STORAGE_KEY } from "./constants";

export interface BestScores {
  [levelId: string]: number;
}

export function loadBests(): BestScores {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as BestScores;
  } catch {
    return {};
  }
}

export function saveBest(levelId: number, score: number): BestScores {
  const current = loadBests();
  const key = String(levelId);
  const prev = current[key] ?? 0;
  if (score > prev) {
    current[key] = score;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    } catch {
      /* ignore quota */
    }
  }
  return current;
}
