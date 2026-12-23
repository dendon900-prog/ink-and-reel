export type ZoneId = 'workshop' | 'catwalk' | 'catacombs' | 'stage';

export type GameScreen = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type DifficultyMode = 'normal' | 'expert';

export type CharmId = 'crimson_counter' | 'golden_reel' | 'rubber_boots';

export interface CharmDef {
  id: CharmId;
  name: string;
  shortDesc: string;
  color: string;
}

export interface SaveData {
  bestRankStory: string | null;
  bestRankBoss: string | null;
  bestTimeBoss: number | null;
  unlockedCharms: CharmId[];
  equippedCharms: CharmId[];
  difficulty: DifficultyMode;
  totalParries: number;
  victories: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type PlatformKind =
  | 'solid'
  | 'oneway'
  | 'wall'
  | 'breakable'
  | 'hazard'
  | 'boss_reel'
  | 'curtain_gate'
  | 'elevator';

export interface Platform extends Rect {
  id: string;
  kind: PlatformKind;
  hp?: number;
  maxHp?: number;
  active?: boolean;
  label?: string;
  baseY?: number;
  moveAmp?: number;
  moveSpeed?: number;
  movePhase?: number;
  prevY?: number;
}

export interface ParryRing {
  id: string;
  x: number;
  y: number;
  radius: number;
  cooldown: number;
  bobPhase: number;
}

export interface Pickup {
  id: string;
  kind: 'bench' | 'double_jump' | 'heart_vessel' | 'charm' | 'coin';
  charmId?: CharmId;
  x: number;
  y: number;
  collected: boolean;
  bobPhase: number;
}

export interface ChalkHint {
  x: number;
  y: number;
  title: string;
  sub: string;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  jumpPressed: boolean;
  jumpReleased: boolean;
  slashPressed: boolean;
  parryPressed: boolean;
  dashPressed: boolean;
  blastPressed: boolean;
  healPressed: boolean;
}

export type SlashDir = 'forward' | 'up' | 'down';

export interface SlashHitbox {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  dir: SlashDir;
  facing: 1 | -1;
  comboStep: 1 | 2 | 3;
  dmg: number;
  timer: number;
  maxTimer: number;
  hitIds: Set<string>;
}

export interface Afterimage {
  x: number;
  y: number;
  facing: 1 | -1;
  alpha: number;
  squashX: number;
  squashY: number;
}

export interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  onOneWay: boolean;
  wallSlideDir: -1 | 0 | 1;
  coyoteTimer: number;
  jumpBufferTimer: number;
  doubleJumpUnlocked: boolean;
  doubleJumpUsed: boolean;
  dashTimer: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  dashAirUsed: boolean;
  dashDir: 1 | -1;
  iFrames: number;
  hp: number;
  maxHp: number;
  ink: number;
  maxInk: number;
  coins: number;
  comboStep: 0 | 1 | 2 | 3;
  comboResetTimer: number;
  attackCooldown: number;
  parryActiveTimer: number;
  parryCooldown: number;
  parrySuccessFlash: number;
  healFlashTimer: number;
  hurtTimer: number;
  animTime: number;
  squashX: number;
  squashY: number;
  scarf: Vec2[];
  afterimages: Afterimage[];
  checkpointX: number;
  checkpointY: number;
  nearBench: boolean;
}

export type ProjectileKind =
  | 'ink_blast'
  | 'homing_spark'
  | 'bubble'
  | 'flash_bulb'
  | 'trombone_blast'
  | 'jazz_note'
  | 'reel_boomerang'
  | 'ink_drop'
  | 'brass_wave'
  | 'star_orb';

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  owner: 'player' | 'enemy';
  parryable: boolean;
  parried: boolean;
  kind: ProjectileKind;
  dmg: number;
  angle: number;
  spin: number;
  life: number;
  maxLife: number;
  gravity?: number;
  bounceFloor?: number;
  boomerangOriginX?: number;
  boomerangTimer?: number;
  homing?: boolean;
}

export interface Enemy {
  id: string;
  kind: 'hopper' | 'metronome' | 'moth' | 'baron_trombone';
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  state: 'idle' | 'windup' | 'attack' | 'recover' | 'stagger';
  stateTimer: number;
  flashTimer: number;
  attackParryable: boolean;
  shieldFront: boolean;
  animTime: number;
  homeX: number;
  homeY: number;
  dead: boolean;
  isMiniBoss?: boolean;
  parryCount?: number;
}

export interface BossHand {
  side: 'left' | 'right';
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  state: 'hover' | 'telegraph' | 'slam' | 'recover';
  timer: number;
  active: boolean;
}

export interface ClapperHazard {
  side: 'left' | 'right';
  x: number;
  y: number;
  vx: number;
  jawAngle: number;
  active: boolean;
  timer: number;
}

export interface BossState {
  active: boolean;
  engaged: boolean;
  defeated: boolean;
  name: string;
  subtitle: string;
  phase: 1 | 2 | 3;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  baseY: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  state:
    | 'dormant'
    | 'intro'
    | 'hover'
    | 'stagger'
    | 'jazz_notes'
    | 'spotlight_track'
    | 'spotlight_dive'
    | 'filmstrip_whip'
    | 'phase_shift'
    | 'brass_blast'
    | 'clapper_chomp'
    | 'reel_boomerang'
    | 'final_slam'
    | 'dying';
  stateTimer: number;
  attackIndex: number;
  flashTimer: number;
  animTime: number;
  reelAngle: number;
  spotlightX: number;
  spotlightAlpha: number;
  filmstripY: number;
  filmstripX: number;
  filmstripActive: boolean;
  filmstripDir: 1 | -1;
  clappers: ClapperHazard[];
  hands: [BossHand, BossHand];
  vulnerableToParry: boolean;
  staggerTimer: number;
  parryMeter: number;
}

export type ParticleKind = 'ink' | 'star' | 'ring' | 'dust' | 'spark' | 'text' | 'note' | 'slash_drop';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  outline?: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  kind: ParticleKind;
  text?: string;
  rotation: number;
  vRot: number;
}

export interface BannerCard {
  title: string;
  subtitle: string;
  timer: number;
  maxTimer: number;
  accent: string;
}

export interface CombatStats {
  elapsed: number;
  parries: number;
  currentCombo: number;
  comboTimer: number;
  maxCombo: number;
  damageTaken: number;
  enemiesDefeated: number;
  miniBossDefeated: boolean;
  secretFound: boolean;
  coinsCollected: number;
}

export interface WorldState {
  width: number;
  height: number;
  zone: ZoneId;
  discoveredZones: Record<ZoneId, boolean>;
  difficulty: DifficultyMode;
  equippedCharms: CharmId[];
  unlockedCharms: CharmId[];
  platforms: Platform[];
  parryRings: ParryRing[];
  pickups: Pickup[];
  hints: ChalkHint[];
  enemies: Enemy[];
  boss: BossState;
  projectiles: Projectile[];
  slashes: SlashHitbox[];
  particles: Particle[];
  player: PlayerState;
  stats: CombatStats;
  cameraX: number;
  cameraY: number;
  shakeTimer: number;
  shakeIntensity: number;
  hitstopTimer: number;
  parryFreezeTint: number;
  irisRadius: number;
  irisTarget: number;
  banner: BannerCard | null;
  bossMode: boolean;
  screen: GameScreen;
  time: number;
  nearbyPinkThreat: boolean;
}
