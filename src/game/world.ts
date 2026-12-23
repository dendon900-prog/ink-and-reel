import {
  BossState,
  CharmId,
  DifficultyMode,
  Enemy,
  Particle,
  Platform,
  PlayerState,
  WorldState,
} from './types';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 5120;
export const WORLD_H = 720;
export const FLOOR_Y = 610;
export const CATACOMBS_START_X = 2560;
export const STAGE_START_X = 3840;

export function hasCharm(world: WorldState, id: CharmId): boolean {
  return world.equippedCharms.includes(id);
}

export function createInitialPlayer(
  startAtStage: boolean,
  equippedCharms: CharmId[] = ['rubber_boots']
): PlayerState {
  const startX = startAtStage ? STAGE_START_X + 160 : 120;
  const startY = FLOOR_Y - 64;
  const scarf = Array.from({ length: 6 }, (_, i) => ({ x: startX - i * 8, y: startY + 26 }));
  const dashMaxCooldown = equippedCharms.includes('golden_reel') ? 0.31 : 0.44;

  return {
    x: startX,
    y: startY,
    w: 38,
    h: 58,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    onOneWay: false,
    wallSlideDir: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    doubleJumpUnlocked: startAtStage,
    doubleJumpUsed: false,
    dashTimer: 0,
    dashCooldown: 0,
    dashMaxCooldown,
    dashAirUsed: false,
    dashDir: 1,
    iFrames: 0,
    hp: 5,
    maxHp: 5,
    ink: startAtStage ? 40 : 25,
    maxInk: 100,
    coins: 0,
    comboStep: 0,
    comboResetTimer: 0,
    attackCooldown: 0,
    parryActiveTimer: 0,
    parryCooldown: 0,
    parrySuccessFlash: 0,
    healFlashTimer: 0,
    hurtTimer: 0,
    animTime: 0,
    squashX: 1,
    squashY: 1,
    scarf,
    afterimages: [],
    checkpointX: startX,
    checkpointY: startY,
    nearBench: false,
  };
}

export function createInitialBoss(difficulty: DifficultyMode = 'normal'): BossState {
  const cx = STAGE_START_X + 920;
  const cy = 270;
  const maxHp = difficulty === 'expert' ? Math.round(620 * 1.2) : 620;

  return {
    active: false,
    engaged: false,
    defeated: false,
    name: 'МАЭСТРО КИНОПЛЁНКА',
    subtitle: difficulty === 'expert' ? 'Экспертный Режим • Призрак Студии' : 'Призрак Заброшенной Студии',
    phase: 1,
    hp: maxHp,
    maxHp,
    x: cx,
    y: cy,
    baseY: cy,
    vx: 0,
    vy: 0,
    w: 126,
    h: 132,
    facing: -1,
    state: 'dormant',
    stateTimer: 0,
    attackIndex: 0,
    flashTimer: 0,
    animTime: 0,
    reelAngle: 0,
    spotlightX: STAGE_START_X + 640,
    spotlightAlpha: 0,
    filmstripY: FLOOR_Y - 32,
    filmstripX: STAGE_START_X + 1280,
    filmstripActive: false,
    filmstripDir: -1,
    clappers: [
      { side: 'left', x: STAGE_START_X - 160, y: FLOOR_Y - 96, vx: 0, jawAngle: 0.6, active: false, timer: 0 },
      { side: 'right', x: STAGE_START_X + 1440, y: FLOOR_Y - 96, vx: 0, jawAngle: 0.6, active: false, timer: 0 },
    ],
    hands: [
      { side: 'left', x: STAGE_START_X + 340, y: 180, targetX: STAGE_START_X + 340, targetY: 180, state: 'hover', timer: 0, active: false },
      { side: 'right', x: STAGE_START_X + 940, y: 180, targetX: STAGE_START_X + 940, targetY: 180, state: 'hover', timer: 0, active: false },
    ],
    vulnerableToParry: false,
    staggerTimer: 0,
    parryMeter: 0,
  };
}

export function createInitialEnemies(
  startAtStage: boolean,
  difficulty: DifficultyMode = 'normal'
): Enemy[] {
  if (startAtStage) return [];

  const hpScale = difficulty === 'expert' ? 1.2 : 1;
  const sHp = (base: number) => Math.round(base * hpScale);

  return [
    // Zone 1: Drafting Workshop
    {
      id: 'hopper-1',
      kind: 'hopper',
      x: 720,
      y: FLOOR_Y - 48,
      w: 48,
      h: 48,
      vx: 0,
      vy: 0,
      hp: sHp(46),
      maxHp: sHp(46),
      facing: -1,
      state: 'idle',
      stateTimer: 1.0,
      flashTimer: 0,
      attackParryable: false,
      shieldFront: false,
      animTime: 0,
      homeX: 720,
      homeY: FLOOR_Y - 48,
      dead: false,
    },
    {
      id: 'metronome-1',
      kind: 'metronome',
      x: 1120,
      y: FLOOR_Y - 74,
      w: 52,
      h: 74,
      vx: 0,
      vy: 0,
      hp: sHp(72),
      maxHp: sHp(72),
      facing: -1,
      state: 'idle',
      stateTimer: 0.8,
      flashTimer: 0,
      attackParryable: false,
      shieldFront: true,
      animTime: 0,
      homeX: 1120,
      homeY: FLOOR_Y - 74,
      dead: false,
    },

    // Zone 2: Projection Catwalk
    {
      id: 'moth-1',
      kind: 'moth',
      x: 2060,
      y: 325,
      w: 56,
      h: 44,
      vx: 0,
      vy: 0,
      hp: sHp(48),
      maxHp: sHp(48),
      facing: -1,
      state: 'idle',
      stateTimer: 1.1,
      flashTimer: 0,
      attackParryable: false,
      shieldFront: false,
      animTime: 0.3,
      homeX: 2060,
      homeY: 325,
      dead: false,
    },
    {
      id: 'hopper-2',
      kind: 'hopper',
      x: 2180,
      y: FLOOR_Y - 48,
      w: 48,
      h: 48,
      vx: 0,
      vy: 0,
      hp: sHp(50),
      maxHp: sHp(50),
      facing: -1,
      state: 'idle',
      stateTimer: 0.7,
      flashTimer: 0,
      attackParryable: false,
      shieldFront: false,
      animTime: 1.4,
      homeX: 2180,
      homeY: FLOOR_Y - 48,
      dead: false,
    },
    {
      id: 'metronome-2',
      kind: 'metronome',
      x: 2410,
      y: FLOOR_Y - 74,
      w: 52,
      h: 74,
      vx: 0,
      vy: 0,
      hp: sHp(78),
      maxHp: sHp(78),
      facing: -1,
      state: 'idle',
      stateTimer: 1.1,
      flashTimer: 0,
      attackParryable: false,
      shieldFront: true,
      animTime: 0.5,
      homeX: 2410,
      homeY: FLOOR_Y - 74,
      dead: false,
    },

    // Zone 3: Jazz Catacombs
    {
      id: 'moth-2',
      kind: 'moth',
      x: 2880,
      y: 245,
      w: 56,
      h: 44,
      vx: 0,
      vy: 0,
      hp: sHp(54),
      maxHp: sHp(54),
      facing: -1,
      state: 'idle',
      stateTimer: 0.9,
      flashTimer: 0,
      attackParryable: false,
      shieldFront: false,
      animTime: 1.9,
      homeX: 2880,
      homeY: 245,
      dead: false,
    },
    {
      id: 'baron-trombone',
      kind: 'baron_trombone',
      x: 3260,
      y: FLOOR_Y - 102,
      w: 76,
      h: 102,
      vx: 0,
      vy: 0,
      hp: sHp(220),
      maxHp: sHp(220),
      facing: -1,
      state: 'idle',
      stateTimer: 0.95,
      flashTimer: 0,
      attackParryable: false,
      shieldFront: false,
      animTime: 0,
      homeX: 3260,
      homeY: FLOOR_Y - 102,
      dead: false,
      isMiniBoss: true,
      parryCount: 0,
    },
  ];
}

export function createWorld(
  bossMode: boolean,
  difficulty: DifficultyMode = 'normal',
  equippedCharms: CharmId[] = ['rubber_boots'],
  unlockedCharms: CharmId[] = ['rubber_boots']
): WorldState {
  const safeEquipped = Array.from(new Set(equippedCharms)).slice(0, 2);
  const safeUnlocked = Array.from(new Set([...unlockedCharms, ...safeEquipped]));

  const player = createInitialPlayer(bossMode, safeEquipped);
  const boss = createInitialBoss(difficulty);

  const platforms: Platform[] = [
    // Outer world bounds
    { id: 'bound-left', x: -40, y: 0, w: 40, h: WORLD_H, kind: 'wall' },
    { id: 'bound-right', x: WORLD_W, y: 0, w: 40, h: WORLD_H, kind: 'wall' },
    { id: 'ceiling', x: 0, y: -40, w: WORLD_W, h: 40, kind: 'solid' },

    // ZONE 1: Drafting Workshop (0..1340)
    { id: 'floor-z1', x: 0, y: FLOOR_Y, w: 1460, h: 120, kind: 'solid' },
    { id: 'desk-1', x: 350, y: 490, w: 190, h: 22, kind: 'oneway', label: 'Стол' },
    { id: 'desk-2', x: 600, y: 405, w: 170, h: 22, kind: 'oneway' },
    { id: 'desk-3', x: 860, y: 475, w: 180, h: 22, kind: 'oneway' },

    // Secret Alcove Wall & Floor (Zone 1/2 transition)
    { id: 'secret-roof', x: 1260, y: 310, w: 200, h: 26, kind: 'solid' },
    { id: 'secret-floor', x: 1260, y: 445, w: 195, h: 24, kind: 'solid' },
    { id: 'secret-wall', x: 1260, y: 336, w: 26, h: 110, kind: 'breakable', hp: 3, maxHp: 3 },

    // ZONE 2: Projection Catwalk (1340..2560) — Ink vat below with wall-jump shaft & parry rings!
    { id: 'ink-vat', x: 1460, y: FLOOR_Y + 40, w: 590, h: 70, kind: 'hazard' },
    { id: 'catwalk-entry-pillar', x: 1460, y: 455, w: 58, h: 200, kind: 'wall' },
    { id: 'catwalk-shaft-left', x: 1560, y: 230, w: 36, h: 290, kind: 'wall' },
    { id: 'catwalk-shaft-right', x: 1730, y: 170, w: 36, h: 350, kind: 'wall' },
    { id: 'relic-ledge', x: 1766, y: 255, w: 240, h: 26, kind: 'oneway' },
    { id: 'catwalk-exit-floor', x: 2050, y: FLOOR_Y, w: 510, h: 120, kind: 'solid' },
    { id: 'catwalk-bridge', x: 2150, y: 455, w: 190, h: 22, kind: 'oneway' },
    // High alcove holding the Golden Reel charm
    { id: 'catwalk-charm-alcove', x: 2155, y: 316, w: 175, h: 22, kind: 'oneway' },

    // ZONE 3: Jazz Catacombs (2560..3840) — Elevators, Sax Balcony & Baron Trombone!
    { id: 'floor-catacombs', x: CATACOMBS_START_X, y: FLOOR_Y, w: STAGE_START_X - CATACOMBS_START_X, h: 120, kind: 'solid' },
    {
      id: 'catacombs-elev-1',
      x: 2630,
      y: 450,
      baseY: 450,
      prevY: 450,
      w: 132,
      h: 22,
      kind: 'elevator',
      moveAmp: 92,
      moveSpeed: 1.85,
      movePhase: 0,
    },
    { id: 'sax-balcony', x: 2775, y: 342, w: 215, h: 24, kind: 'oneway', label: 'Сакс-балкон' },
    {
      id: 'catacombs-elev-2',
      x: 3005,
      y: 415,
      baseY: 415,
      prevY: 415,
      w: 132,
      h: 22,
      kind: 'elevator',
      moveAmp: 100,
      moveSpeed: 2.05,
      movePhase: Math.PI * 0.75,
    },
    { id: 'catacombs-arch-ledge', x: 3180, y: 385, w: 195, h: 22, kind: 'oneway' },
    {
      id: 'catacombs-elev-3',
      x: 3425,
      y: 430,
      baseY: 430,
      prevY: 430,
      w: 124,
      h: 22,
      kind: 'elevator',
      moveAmp: 82,
      moveSpeed: 1.7,
      movePhase: 1.65,
    },

    // Curtain Gate between Zone 3 and Zone 4 (activates once boss starts)
    { id: 'stage-gate', x: STAGE_START_X - 18, y: 0, w: 32, h: FLOOR_Y, kind: 'curtain_gate', active: bossMode },

    // ZONE 4: Grand Velvet Stage (3840..5120)
    { id: 'floor-stage', x: STAGE_START_X - 20, y: FLOOR_Y, w: 1320, h: 120, kind: 'solid' },
    { id: 'stage-pillar-l', x: STAGE_START_X + 14, y: 110, w: 28, h: 410, kind: 'wall' },
    { id: 'stage-pillar-r', x: WORLD_W - 42, y: 110, w: 28, h: 410, kind: 'wall' },

    // Dynamic Phase 2/3 Film-Reel Stage Platforms
    {
      id: 'boss-reel-l',
      x: STAGE_START_X + 220,
      y: 455,
      baseY: 455,
      prevY: 455,
      w: 185,
      h: 22,
      kind: 'boss_reel',
      active: false,
    },
    {
      id: 'boss-reel-r',
      x: STAGE_START_X + 875,
      y: 455,
      baseY: 455,
      prevY: 455,
      w: 185,
      h: 22,
      kind: 'boss_reel',
      active: false,
    },
  ];

  const parryRings = [
    { id: 'ring-1', x: 1645, y: 470, radius: 22, cooldown: 0, bobPhase: 0 },
    { id: 'ring-2', x: 1845, y: 420, radius: 22, cooldown: 0, bobPhase: 1.2 },
    { id: 'ring-3', x: 1965, y: 380, radius: 22, cooldown: 0, bobPhase: 2.5 },
    { id: 'ring-4', x: 3275, y: 270, radius: 22, cooldown: 0, bobPhase: 0.9 },
  ];

  const pickups = [
    // Zone 1: Bench, Secret Heart Vessel, and 3 Reel Coins
    { id: 'bench-1', kind: 'bench' as const, x: 195, y: FLOOR_Y, collected: false, bobPhase: 0 },
    { id: 'heart-secret', kind: 'heart_vessel' as const, x: 1385, y: 398, collected: false, bobPhase: 0.7 },
    { id: 'coin-z1-1', kind: 'coin' as const, x: 1315, y: 408, collected: false, bobPhase: 0.2 },
    { id: 'coin-z1-2', kind: 'coin' as const, x: 1348, y: 368, collected: false, bobPhase: 1.0 },
    { id: 'coin-z1-3', kind: 'coin' as const, x: 1428, y: 408, collected: false, bobPhase: 1.8 },

    // Zone 2: Winged Nib Relic, Golden Reel Charm, and Catwalk Coins
    { id: 'relic-double-jump', kind: 'double_jump' as const, x: 1890, y: 205, collected: bossMode, bobPhase: 1.5 },
    {
      id: 'charm-golden-reel',
      kind: 'charm' as const,
      charmId: 'golden_reel' as const,
      x: 2240,
      y: 270,
      collected: bossMode,
      bobPhase: 0.4,
    },
    { id: 'coin-z2-1', kind: 'coin' as const, x: 2205, y: 412, collected: bossMode, bobPhase: 0.6 },
    { id: 'coin-z2-2', kind: 'coin' as const, x: 2285, y: 412, collected: bossMode, bobPhase: 1.4 },

    // Zone 3: Jazz Catacombs Coins, Crimson Counter Charm (guarded by Baron Trombone), and 2nd Bench
    { id: 'coin-z3-1', kind: 'coin' as const, x: 2845, y: 294, collected: bossMode, bobPhase: 0.3 },
    { id: 'coin-z3-2', kind: 'coin' as const, x: 2915, y: 294, collected: bossMode, bobPhase: 1.1 },
    { id: 'coin-z3-3', kind: 'coin' as const, x: 3070, y: 270, collected: bossMode, bobPhase: 1.9 },
    { id: 'coin-z3-4', kind: 'coin' as const, x: 3275, y: 342, collected: bossMode, bobPhase: 2.4 },
    {
      id: 'charm-crimson-counter',
      kind: 'charm' as const,
      charmId: 'crimson_counter' as const,
      x: 3560,
      y: FLOOR_Y - 56,
      collected: bossMode,
      bobPhase: 1.2,
    },
    { id: 'bench-2', kind: 'bench' as const, x: 3680, y: FLOOR_Y, collected: false, bobPhase: 0.5 },
  ];

  const hints = [
    { x: 250, y: 430, title: 'КОМБО ×3 + ПОГО', sub: 'Жми УДАР в ритме • Вниз + Удар в прыжке = отскок!' },
    { x: 760, y: 335, title: 'РОЗОВОЕ = ПАРИРУЙ!', sub: 'Кнопка ПАРИР отражает розовые атаки и даёт Чернила' },
    { x: 1645, y: 195, title: 'ОТТАЛКИВАЙСЯ ОТ СТЕН', sub: 'Прыгай по катушкам или парируй розовые кольца!' },
    { x: 2740, y: 455, title: 'ДЖАЗОВЫЕ КАТАКОМБЫ', sub: 'Лифты ведут на балкон • Впереди Барон Тромбон!' },
    { x: 3655, y: 430, title: 'БОЛЬШАЯ СЦЕНА →', sub: 'Отдохни на скамье — за алым занавесом Маэстро!' },
  ];

  return {
    width: WORLD_W,
    height: WORLD_H,
    zone: bossMode ? 'stage' : 'workshop',
    discoveredZones: bossMode
      ? { workshop: true, catwalk: true, catacombs: true, stage: true }
      : { workshop: true, catwalk: false, catacombs: false, stage: false },
    difficulty,
    equippedCharms: safeEquipped,
    unlockedCharms: safeUnlocked,
    platforms,
    parryRings,
    pickups,
    hints,
    enemies: createInitialEnemies(bossMode, difficulty),
    boss,
    projectiles: [],
    slashes: [],
    particles: [],
    player,
    stats: {
      elapsed: 0,
      parries: 0,
      currentCombo: 0,
      comboTimer: 0,
      maxCombo: 0,
      damageTaken: 0,
      enemiesDefeated: 0,
      miniBossDefeated: false,
      secretFound: false,
      coinsCollected: 0,
    },
    cameraX: bossMode ? STAGE_START_X : 0,
    cameraY: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    hitstopTimer: 0,
    parryFreezeTint: 0,
    irisRadius: 0,
    irisTarget: 1500,
    banner: bossMode
      ? null
      : {
          title: 'АКТ I — МАСТЕРСКАЯ',
          subtitle: difficulty === 'expert' ? 'Экспертный режим • Оживи перо и покори Сцену!' : 'Оживи перо и доберись до Большой Сцены',
          timer: 2.6,
          maxTimer: 2.6,
          accent: '#e0a938',
        },
    bossMode,
    screen: 'playing',
    time: 0,
    nearbyPinkThreat: false,
  };
}

export function spawnParticles(
  world: WorldState,
  x: number,
  y: number,
  count: number,
  opts: Partial<Particle> & { speedMin?: number; speedMax?: number; spread?: number; baseAngle?: number }
): void {
  const speedMin = opts.speedMin ?? 60;
  const speedMax = opts.speedMax ?? 260;
  const spread = opts.spread ?? Math.PI * 2;
  const baseAngle = opts.baseAngle ?? 0;

  for (let i = 0; i < count; i++) {
    const a = baseAngle + (Math.random() - 0.5) * spread;
    const spd = speedMin + Math.random() * (speedMax - speedMin);
    const maxLife = opts.maxLife ?? 0.32 + Math.random() * 0.28;
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: opts.size ?? 4 + Math.random() * 5,
      color: opts.color ?? '#1b1410',
      outline: opts.outline,
      alpha: 1,
      life: maxLife,
      maxLife,
      gravity: opts.gravity ?? 540,
      kind: opts.kind ?? 'ink',
      text: opts.text,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 10,
    });
  }
}

export function spawnFloatingText(
  world: WorldState,
  x: number,
  y: number,
  text: string,
  color = '#f8ecd1',
  size = 20
): void {
  world.particles.push({
    x,
    y,
    vx: (Math.random() - 0.5) * 35,
    vy: -95,
    size,
    color,
    outline: '#1b1410',
    alpha: 1,
    life: 0.78,
    maxLife: 0.78,
    gravity: 60,
    kind: 'text',
    text,
    rotation: (Math.random() - 0.5) * 0.14,
    vRot: 0,
  });
}

export function addShake(world: WorldState, intensity: number, duration: number): void {
  world.shakeIntensity = Math.max(world.shakeIntensity, intensity);
  world.shakeTimer = Math.max(world.shakeTimer, duration);
}

export function addComboHit(world: WorldState, amount = 1): void {
  world.stats.currentCombo += amount;
  world.stats.comboTimer = 3.2;
  if (world.stats.currentCombo > world.stats.maxCombo) {
    world.stats.maxCombo = world.stats.currentCombo;
  }
}
