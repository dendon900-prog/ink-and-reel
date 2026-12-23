import { CharmDef, CharmId, DifficultyMode, SaveData } from './types';

const STORAGE_KEY = 'ink_and_reel_save_v2';

export const CHARM_DEFS: Record<CharmId, CharmDef> = {
  rubber_boots: {
    id: 'rubber_boots',
    name: 'Резиновые Сапоги',
    shortDesc: 'Выше пого-отскок и шире окно парирования (+35%)',
    color: '#ff4fa3',
  },
  golden_reel: {
    id: 'golden_reel',
    name: 'Золотая Катушка',
    shortDesc: '+35% Чернил за удары и быстрее откат рывка (-28%)',
    color: '#e0a938',
  },
  crimson_counter: {
    id: 'crimson_counter',
    name: 'Алый Контрапункт',
    shortDesc: 'Парирование выпускает 3 самонаводящиеся искры и +15% к урону пера',
    color: '#c9382b',
  },
};

export const ALL_CHARMS: CharmId[] = ['rubber_boots', 'golden_reel', 'crimson_counter'];

const DEFAULT_SAVE: SaveData = {
  bestRankStory: null,
  bestRankBoss: null,
  bestTimeBoss: null,
  unlockedCharms: ['rubber_boots'],
  equippedCharms: ['rubber_boots'],
  difficulty: 'normal',
  totalParries: 0,
  victories: 0,
};

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, unlockedCharms: [...DEFAULT_SAVE.unlockedCharms], equippedCharms: [...DEFAULT_SAVE.equippedCharms] };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      bestRankStory: parsed.bestRankStory ?? null,
      bestRankBoss: parsed.bestRankBoss ?? null,
      bestTimeBoss: parsed.bestTimeBoss ?? null,
      unlockedCharms: Array.isArray(parsed.unlockedCharms) && parsed.unlockedCharms.length > 0 ? parsed.unlockedCharms : ['rubber_boots'],
      equippedCharms: Array.isArray(parsed.equippedCharms) ? parsed.equippedCharms.slice(0, 2) : ['rubber_boots'],
      difficulty: parsed.difficulty === 'expert' ? 'expert' : 'normal',
      totalParries: typeof parsed.totalParries === 'number' ? parsed.totalParries : 0,
      victories: typeof parsed.victories === 'number' ? parsed.victories : 0,
    };
  } catch {
    return { ...DEFAULT_SAVE, unlockedCharms: [...DEFAULT_SAVE.unlockedCharms], equippedCharms: [...DEFAULT_SAVE.equippedCharms] };
  }
}

export function saveSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

const RANK_ORDER: Record<string, number> = { C: 1, B: 2, A: 3, S: 4 };

export function recordVictory(
  current: SaveData,
  bossMode: boolean,
  grade: string,
  elapsed: number,
  parries: number,
  unlockedCharms: CharmId[]
): SaveData {
  const next: SaveData = {
    ...current,
    unlockedCharms: Array.from(new Set([...current.unlockedCharms, ...unlockedCharms])),
    totalParries: current.totalParries + parries,
    victories: current.victories + 1,
  };
  if (bossMode) {
    if (!next.bestRankBoss || (RANK_ORDER[grade] ?? 0) > (RANK_ORDER[next.bestRankBoss] ?? 0)) {
      next.bestRankBoss = grade;
    }
    if (next.bestTimeBoss === null || elapsed < next.bestTimeBoss) {
      next.bestTimeBoss = elapsed;
    }
  } else {
    if (!next.bestRankStory || (RANK_ORDER[grade] ?? 0) > (RANK_ORDER[next.bestRankStory] ?? 0)) {
      next.bestRankStory = grade;
    }
  }
  saveSaveData(next);
  return next;
}

export function setSavedDifficulty(current: SaveData, diff: DifficultyMode): SaveData {
  const next = { ...current, difficulty: diff };
  saveSaveData(next);
  return next;
}

export function hapticPulse(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported platforms
  }
}
