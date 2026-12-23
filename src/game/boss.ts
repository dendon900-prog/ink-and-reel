import { CartoonAudio } from './audio';
import { WorldState } from './types';
import { circleIntersectsRect, damagePlayer, gainPlayerInk, rectsOverlap, triggerParrySuccess } from './player';
import { addComboHit, addShake, FLOOR_Y, STAGE_START_X, spawnFloatingText, spawnParticles, WORLD_W } from './world';

let bossProjId = 1;

export function addBossParryStagger(world: WorldState, audio: CartoonAudio): void {
  const b = world.boss;
  if (
    !b.active ||
    b.defeated ||
    b.state === 'intro' ||
    b.state === 'dying' ||
    b.state === 'phase_shift' ||
    b.state === 'stagger'
  ) {
    return;
  }

  b.parryMeter += 1;
  const bCx = b.x + b.w * 0.5;
  const bCy = b.y + b.h * 0.5;

  if (b.parryMeter >= 3) {
    b.parryMeter = 0;
    b.state = 'stagger';
    b.stateTimer = 1.65;
    b.staggerTimer = 1.65;
    b.vx = 0;
    b.vy = 0;
    b.filmstripActive = false;
    b.spotlightAlpha = 0;
    b.clappers.forEach((c) => (c.active = false));
    b.hands.forEach((h) => {
      if (h.active) {
        h.state = 'recover';
        h.timer = 1.65;
      }
    });

    audio.playBossStagger();
    addShake(world, 11, 0.32);
    spawnParticles(world, bCx, bCy, 22, {
      kind: 'star',
      color: '#ff4fa3',
      outline: '#1b1410',
      size: 11,
      speedMin: 110,
      speedMax: 340,
      gravity: 110,
    });
    spawnFloatingText(world, bCx, b.y - 20, 'ОГЛУШЁН!', '#ff7ec0', 28);
    world.banner = {
      title: 'ОГЛУШЁН!',
      subtitle: 'Маэстро сбит с ритма — бей серией в объектив!',
      timer: 1.65,
      maxTimer: 1.65,
      accent: '#ff4fa3',
    };
  }
}

export function damageBoss(
  world: WorldState,
  audio: CartoonAudio,
  dmg: number,
  hitX: number,
  hitY: number,
  heavy = false
): void {
  const b = world.boss;
  if (!b.active || b.defeated || b.state === 'intro' || b.state === 'dying') return;

  const finalDmg = b.state === 'stagger' ? Math.round(dmg * 1.25) : dmg;
  b.hp = Math.max(0, b.hp - finalDmg);
  b.flashTimer = 0.12;
  gainPlayerInk(world, heavy ? 12 : 8);
  addComboHit(world, 1);
  world.hitstopTimer = Math.max(world.hitstopTimer, heavy ? 0.06 : 0.035);
  addShake(world, heavy ? 8 : 4, 0.12);
  audio.playHit(heavy);

  spawnParticles(world, hitX, hitY, heavy ? 12 : 7, {
    color: '#1b1410',
    outline: '#f8ecd1',
    size: 6,
    speedMin: 90,
    speedMax: 300,
  });
  spawnFloatingText(
    world,
    hitX,
    hitY - 14,
    `${finalDmg}`,
    b.state === 'stagger' ? '#ff7ec0' : heavy ? '#f6d573' : '#f8ecd1',
    heavy || b.state === 'stagger' ? 24 : 18
  );

  // Check phase transitions
  const hpRatio = b.hp / b.maxHp;
  if (b.hp <= 0) {
    b.state = 'dying';
    b.stateTimer = 2.4;
    b.filmstripActive = false;
    b.spotlightAlpha = 0;
    b.clappers.forEach((c) => (c.active = false));
    b.hands.forEach((h) => (h.active = false));
    world.projectiles = world.projectiles.filter((pr) => pr.owner === 'player');
    audio.playKnockout();
    audio.stopMusic();
    addShake(world, 14, 1.2);
    world.banner = {
      title: 'СНЯТО! KNOCKOUT!',
      subtitle: 'Маэстро Киноплёнка повержен!',
      timer: 2.8,
      maxTimer: 2.8,
      accent: '#f6d573',
    };
    return;
  }

  if (b.phase === 1 && hpRatio <= 0.66 && b.state !== 'phase_shift') {
    b.phase = 2;
    b.state = 'phase_shift';
    b.stateTimer = 1.65;
    b.staggerTimer = 0;
    b.filmstripActive = false;
    b.spotlightAlpha = 0;
    audio.playBossFanfare();
    audio.setIntensity('boss');
    addShake(world, 10, 0.5);
    // Activate floating brass film-reel platforms!
    for (const plat of world.platforms) {
      if (plat.kind === 'boss_reel') plat.active = true;
    }
    world.banner = {
      title: 'ФАЗА II — ДЖАЗОВЫЙ ПЕРЕГРЕВ!',
      subtitle: 'Катушки поднялись • Берегись хлопушек!',
      timer: 2.3,
      maxTimer: 2.3,
      accent: '#e04f3e',
    };
  } else if (b.phase === 2 && hpRatio <= 0.33 && b.state !== 'phase_shift') {
    b.phase = 3;
    b.state = 'phase_shift';
    b.stateTimer = 1.75;
    b.staggerTimer = 0;
    b.clappers.forEach((c) => (c.active = false));
    audio.playBossFanfare();
    audio.setIntensity('climax');
    addShake(world, 13, 0.65);
    world.banner = {
      title: 'ФАЗА III — ФИНАЛЬНЫЙ МОНТАЖ!',
      subtitle: 'Парируй звёздные катушки и кулаки Маэстро!',
      timer: 2.4,
      maxTimer: 2.4,
      accent: '#ff4fa3',
    };
  }
}

export function startBossEncounter(world: WorldState, audio: CartoonAudio): void {
  const b = world.boss;
  if (b.engaged) return;
  b.engaged = true;
  b.active = true;
  b.state = 'intro';
  b.stateTimer = 2.0;
  b.x = STAGE_START_X + 940;
  b.y = 240;

  // Lock velvet curtain gate behind player
  for (const plat of world.platforms) {
    if (plat.kind === 'curtain_gate') plat.active = true;
  }

  audio.playBossFanfare();
  audio.setIntensity('boss');
  addShake(world, 8, 0.45);
  world.banner = {
    title: 'СВЕТ! КАМЕРА! В БОЙ!',
    subtitle: 'МАЭСТРО КИНОПЛЁНКА выходит на сцену!',
    timer: 2.2,
    maxTimer: 2.2,
    accent: '#e0a938',
  };
}

export function updateBoss(world: WorldState, audio: CartoonAudio, dt: number): void {
  const b = world.boss;
  const p = world.player;
  const pCx = p.x + p.w * 0.5;
  const pCy = p.y + p.h * 0.5;
  const isExpert = world.difficulty === 'expert';
  const cadence = isExpert ? 0.75 : 1;

  // Trigger encounter when player steps onto the Grand Velvet Stage
  if (!b.engaged && p.x >= STAGE_START_X + 85) {
    startBossEncounter(world, audio);
  }

  if (!b.active) return;

  b.animTime += dt;
  b.reelAngle += dt * (b.phase === 3 ? 8.5 : b.phase === 2 ? 5.6 : 3.4);
  if (b.flashTimer > 0) b.flashTimer -= dt;
  if (b.staggerTimer > 0) b.staggerTimer -= dt;

  const bCx = b.x + b.w * 0.5;
  const bCy = b.y + b.h * 0.5;
  b.facing = pCx < bCx ? -1 : 1;

  b.stateTimer -= dt;

  // Dying fireworks finale
  if (b.state === 'dying') {
    if (Math.random() < 0.45) {
      spawnParticles(world, b.x + Math.random() * b.w, b.y + Math.random() * b.h, 5, {
        kind: 'star',
        color: Math.random() < 0.5 ? '#f6d573' : '#ff4fa3',
        outline: '#1b1410',
        size: 11,
        speedMin: 80,
        speedMax: 320,
      });
    }
    b.y += Math.sin(b.animTime * 24) * 2;
    if (b.stateTimer <= 0) {
      b.defeated = true;
      b.active = false;
      world.screen = 'victory';
    }
    return;
  }

  // Intro pose
  if (b.state === 'intro') {
    b.y = 250 + Math.sin(b.animTime * 5) * 14;
    if (b.stateTimer <= 0) {
      b.state = 'hover';
      b.stateTimer = 0.85 * cadence;
    }
    return;
  }

  // Staggered! Drops to comfortable melee combo height y = 415
  if (b.state === 'stagger') {
    const targetY = 415;
    b.y += (targetY - b.y) * Math.min(1, dt * 8.5);
    b.x += Math.sin(b.animTime * 30) * 1.5;
    b.x = Math.max(STAGE_START_X + 90, Math.min(WORLD_W - b.w - 90, b.x));

    // Gently retract hands during stagger
    for (const hand of b.hands) {
      if (!hand.active) continue;
      hand.y += (170 - hand.y) * Math.min(1, dt * 5);
    }

    if (Math.random() < 0.3) {
      spawnParticles(world, bCx + (Math.random() - 0.5) * 80, b.y + 8, 1, {
        kind: 'star',
        color: Math.random() < 0.5 ? '#ff7ec0' : '#f6d573',
        outline: '#1b1410',
        size: 9,
        speedMin: 40,
        speedMax: 130,
        gravity: 30,
        maxLife: 0.45,
      });
    }

    if (b.stateTimer <= 0) {
      b.state = 'hover';
      b.stateTimer = 0.65 * cadence;
      b.staggerTimer = 0;
    }
    return;
  }

  // Phase Shift dramatic laugh
  if (b.state === 'phase_shift') {
    const targetX = STAGE_START_X + 640 - b.w * 0.5;
    const targetY = b.phase === 3 ? 175 : 220;
    b.x += (targetX - b.x) * Math.min(1, dt * 4);
    b.y += (targetY - b.y) * Math.min(1, dt * 4);
    if (Math.random() < 0.35) {
      spawnParticles(world, bCx, bCy, 2, {
        kind: 'star',
        color: b.phase === 3 ? '#ff4fa3' : '#e0a938',
        outline: '#1b1410',
        size: 8,
        speedMin: 100,
        speedMax: 260,
      });
    }
    if (b.stateTimer <= 0) {
      b.state = 'hover';
      b.stateTimer = 0.65 * cadence;
      if (b.phase === 3) {
        b.hands[0].active = true;
        b.hands[1].active = true;
        b.hands[0].state = 'hover';
        b.hands[1].state = 'hover';
        b.hands[0].timer = 0.9 * cadence;
        b.hands[1].timer = 1.9 * cadence;
      }
    }
    return;
  }

  // Idle hover between attacks — chooses next non-repetitive pattern for current phase!
  if (b.state === 'hover') {
    const stageCenter = STAGE_START_X + 640;
    const desiredX =
      b.phase === 3
        ? stageCenter - b.w * 0.5 + Math.sin(b.animTime * 1.6) * 210
        : b.attackIndex % 2 === 0
          ? STAGE_START_X + 910
          : STAGE_START_X + 250;
    const desiredY =
      b.phase === 3
        ? 185 + Math.sin(b.animTime * 3) * 24
        : 250 + Math.sin(b.animTime * 3.2) * 32;

    b.x += (desiredX - b.x) * Math.min(1, dt * 3.4);
    b.y += (desiredY - b.y) * Math.min(1, dt * 3.4);

    if (b.stateTimer <= 0) {
      b.attackIndex++;
      if (b.phase === 1) {
        const pattern = b.attackIndex % 3;
        if (pattern === 1) {
          b.state = 'jazz_notes';
          b.stateTimer = 2.1;
        } else if (pattern === 2) {
          b.state = 'spotlight_track';
          b.stateTimer = 1.15 * (isExpert ? 0.82 : 1);
          b.spotlightX = pCx;
          b.spotlightAlpha = 1;
        } else {
          b.state = 'filmstrip_whip';
          b.stateTimer = isExpert ? 1.65 : 1.9;
          b.filmstripActive = true;
          b.filmstripDir = bCx > STAGE_START_X + 640 ? -1 : 1;
          b.filmstripX = b.filmstripDir === -1 ? STAGE_START_X + 1260 : STAGE_START_X + 20;
          b.filmstripY = FLOOR_Y - 38;
        }
      } else if (b.phase === 2) {
        const pattern = b.attackIndex % 3;
        if (pattern === 1) {
          b.state = 'brass_blast';
          b.stateTimer = 2.0;
        } else if (pattern === 2) {
          b.state = 'clapper_chomp';
          b.stateTimer = isExpert ? 2.15 : 2.45;
          const clapperSpd = isExpert ? 425 : 350;
          b.clappers[0].active = true;
          b.clappers[0].x = STAGE_START_X - 80;
          b.clappers[0].vx = clapperSpd;
          b.clappers[0].timer = 2.4;
          b.clappers[1].active = true;
          b.clappers[1].x = WORLD_W + 80;
          b.clappers[1].vx = -clapperSpd;
          b.clappers[1].timer = 2.4;
        } else {
          b.state = 'reel_boomerang';
          b.stateTimer = 2.15 * (isExpert ? 0.88 : 1);
          // Throw spinning film-reel boomerangs (2 normal, 3 on expert; middle/bottom one pink parryable!)
          const lanes = isExpert ? [-1, 0, 1] : [-1, 1];
          lanes.forEach((lane, idx) => {
            world.projectiles.push({
              id: `reel-${bossProjId++}`,
              x: bCx,
              y: bCy + lane * 48,
              vx: b.facing * (isExpert ? 560 : 520),
              vy: lane * 55,
              radius: 24,
              owner: 'enemy',
              parryable: idx === 1,
              parried: false,
              kind: 'reel_boomerang',
              dmg: 1,
              angle: 0,
              spin: 12,
              life: 3.1,
              maxLife: 3.1,
              boomerangOriginX: bCx,
              boomerangTimer: 0.95,
            });
          });
          audio.playSlash(3);
        }
      } else {
        // Phase 3: Final Cut — Giant Glove Slams + Star-Reel Rain!
        b.state = 'final_slam';
        b.stateTimer = 3.2;
      }
    }
  }

  // --- PHASE 1 ATTACK A: JAZZ NOTE BARRAGE ---
  else if (b.state === 'jazz_notes') {
    b.y = 240 + Math.sin(b.animTime * 8) * 18;
    const interval = 0.44 * cadence;
    const prevBucket = Math.floor((b.stateTimer + dt) / interval);
    const currBucket = Math.floor(b.stateTimer / interval);
    if (currBucket !== prevBucket && b.stateTimer > 0.2) {
      const isPink = currBucket % 2 === 0;
      const aimAngle = Math.atan2(pCy - bCy, pCx - bCx) + (Math.random() - 0.5) * 0.22;
      const speed = isExpert ? 385 : 340;
      const offsets = isExpert ? [0, 0.26] : [0];
      offsets.forEach((off, idx) => {
        const ang = aimAngle + (idx === 1 ? (currBucket % 2 === 0 ? off : -off) : 0);
        world.projectiles.push({
          id: `note-${bossProjId++}`,
          x: bCx + b.facing * 45,
          y: bCy,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 90,
          radius: 19,
          owner: 'enemy',
          parryable: idx === 0 && isPink,
          parried: false,
          kind: 'jazz_note',
          dmg: 1,
          angle: 0,
          spin: 3,
          life: 3.6,
          maxLife: 3.6,
          gravity: 320,
          bounceFloor: FLOOR_Y - 19,
        });
      });
      audio.playSlash(1);
    }
    if (b.stateTimer <= 0) {
      b.state = 'hover';
      b.stateTimer = 0.95 * cadence;
    }
  }

  // --- PHASE 1 ATTACK B: SPOTLIGHT DIVE ---
  else if (b.state === 'spotlight_track') {
    b.spotlightAlpha = 1;
    // Track player smoothly, then lock in final 0.32s
    if (b.stateTimer > 0.32) {
      b.spotlightX += (pCx - b.spotlightX) * Math.min(1, dt * (isExpert ? 8.0 : 6.5));
      b.spotlightX = Math.max(STAGE_START_X + 120, Math.min(WORLD_W - 120, b.spotlightX));
    }
    b.x += (b.spotlightX - b.w * 0.5 - b.x) * Math.min(1, dt * 5.5);
    b.y += (120 - b.y) * Math.min(1, dt * 5.5);

    if (b.stateTimer <= 0) {
      b.state = 'spotlight_dive';
      b.stateTimer = isExpert ? 0.82 : 1.0;
      b.vy = isExpert ? 1080 : 940;
      audio.playDash();
    }
  } else if (b.state === 'spotlight_dive') {
    b.y += b.vy * dt;
    if (b.y + b.h >= FLOOR_Y) {
      b.y = FLOOR_Y - b.h;
      if (b.vy > 0) {
        b.vy = 0;
        b.spotlightAlpha = 0;
        addShake(world, 12, 0.28);
        audio.playHit(true);
        // Shockwave ink droplets left & right (+1 extra arcing pink droplet on expert!)
        [-1, 1].forEach((dir) => {
          world.projectiles.push({
            id: `shock-${bossProjId++}`,
            x: bCx + dir * 48,
            y: FLOOR_Y - 22,
            vx: dir * (isExpert ? 465 : 410),
            vy: 0,
            radius: 18,
            owner: 'enemy',
            parryable: dir === 1,
            parried: false,
            kind: 'ink_drop',
            dmg: 1,
            angle: 0,
            spin: 6,
            life: 2.2,
            maxLife: 2.2,
          });
        });
        if (isExpert) {
          world.projectiles.push({
            id: `shock-arc-${bossProjId++}`,
            x: bCx,
            y: FLOOR_Y - 40,
            vx: b.facing * 240,
            vy: -430,
            radius: 19,
            owner: 'enemy',
            parryable: true,
            parried: false,
            kind: 'star_orb',
            dmg: 1,
            angle: 0,
            spin: 8,
            life: 2.6,
            maxLife: 2.6,
            gravity: 560,
          });
        }
        spawnParticles(world, bCx, FLOOR_Y - 8, 18, {
          color: '#1b1410',
          outline: '#f8ecd1',
          size: 7,
          speedMin: 110,
          speedMax: 340,
        });
      }
    }
    if (b.stateTimer <= 0) {
      b.state = 'hover';
      b.stateTimer = 0.85 * cadence;
    }
  }

  // --- PHASE 1 ATTACK C: FILMSTRIP WHIP ---
  else if (b.state === 'filmstrip_whip') {
    b.y = 260 + Math.sin(b.animTime * 6) * 14;
    b.filmstripX += b.filmstripDir * (isExpert ? 820 : 680) * dt;
    const stripRect = {
      x: b.filmstripX - 150,
      y: b.filmstripY - 26,
      w: 300,
      h: 48,
    };
    if (rectsOverlap(p, stripRect)) {
      damagePlayer(world, audio, 1, b.filmstripX);
    }
    if (b.stateTimer <= 0) {
      b.filmstripActive = false;
      b.state = 'hover';
      b.stateTimer = 0.85 * cadence;
    }
  }

  // --- PHASE 2 ATTACK A: BRASS GRAMOPHONE WAVE ---
  else if (b.state === 'brass_blast') {
    const centerX = STAGE_START_X + 640 - b.w * 0.5;
    b.x += (centerX - b.x) * Math.min(1, dt * 4);
    b.y = 205 + Math.sin(b.animTime * 7) * 16;

    const interval = 0.55 * cadence;
    const prevBucket = Math.floor((b.stateTimer + dt) / interval);
    const currBucket = Math.floor(b.stateTimer / interval);
    if (currBucket !== prevBucket && b.stateTimer > 0.2) {
      audio.playTromboneBlast();
      const count = isExpert ? 6 : 5;
      const half = (count - 1) * 0.5;
      const pinkIdx = Math.floor(count / 2);
      const baseAim = Math.atan2(pCy - bCy, pCx - bCx);
      const speed = isExpert ? 395 : 355;
      for (let i = 0; i < count; i++) {
        const spreadAngle = baseAim + (i - half) * 0.23;
        const isPink = i === pinkIdx;
        world.projectiles.push({
          id: `brass-${bossProjId++}`,
          x: bCx,
          y: bCy + 12,
          vx: Math.cos(spreadAngle) * speed,
          vy: Math.sin(spreadAngle) * speed,
          radius: isPink ? 21 : 17,
          owner: 'enemy',
          parryable: isPink,
          parried: false,
          kind: isPink ? 'star_orb' : 'brass_wave',
          dmg: 1,
          angle: spreadAngle,
          spin: isPink ? 6 : 0,
          life: 3.2,
          maxLife: 3.2,
        });
      }
    }
    if (b.stateTimer <= 0) {
      b.state = 'hover';
      b.stateTimer = 0.85 * cadence;
    }
  }

  // --- PHASE 2 ATTACK B: CLAPPERBOARD CHOMP ---
  else if (b.state === 'clapper_chomp') {
    b.y = 180 + Math.sin(b.animTime * 6) * 15;
    for (const c of b.clappers) {
      if (!c.active) continue;
      c.x += c.vx * dt;
      c.jawAngle = 0.15 + Math.abs(Math.sin(world.time * 11)) * 0.65;
      const cBox = { x: c.x - 54, y: c.y - 44, w: 108, h: 92 };
      if (rectsOverlap(p, cBox)) {
        damagePlayer(world, audio, 1, c.x);
      }
      // Bounce back after meeting near center
      if (c.side === 'left' && c.x > STAGE_START_X + 585 && c.vx > 0) {
        c.vx = isExpert ? -480 : -420;
        addShake(world, 9, 0.2);
        audio.playHit(true);
        // Spawn pink star orb from clash! (+1 extra angled drop on expert)
        world.projectiles.push({
          id: `clash-star-${bossProjId++}`,
          x: STAGE_START_X + 640,
          y: FLOOR_Y - 120,
          vx: 0,
          vy: -190,
          radius: 22,
          owner: 'enemy',
          parryable: true,
          parried: false,
          kind: 'star_orb',
          dmg: 1,
          angle: 0,
          spin: 7,
          life: 3.0,
          maxLife: 3.0,
          gravity: 160,
        });
        if (isExpert) {
          [-1, 1].forEach((dir) => {
            world.projectiles.push({
              id: `clash-drop-${bossProjId++}`,
              x: STAGE_START_X + 640,
              y: FLOOR_Y - 115,
              vx: dir * 250,
              vy: -260,
              radius: 16,
              owner: 'enemy',
              parryable: false,
              parried: false,
              kind: 'ink_drop',
              dmg: 1,
              angle: 0,
              spin: 6,
              life: 2.6,
              maxLife: 2.6,
              gravity: 480,
            });
          });
        }
      }
      if (c.side === 'right' && c.x < STAGE_START_X + 695 && c.vx < 0) {
        c.vx = isExpert ? 480 : 420;
      }
    }
    if (b.stateTimer <= 0) {
      b.clappers.forEach((c) => (c.active = false));
      b.state = 'hover';
      b.stateTimer = 0.8 * cadence;
    }
  }

  // --- PHASE 2 ATTACK C: REEL BOOMERANGS ---
  else if (b.state === 'reel_boomerang') {
    b.y = 250 + Math.sin(b.animTime * 8) * 18;
    if (b.stateTimer <= 0) {
      b.state = 'hover';
      b.stateTimer = 0.75 * cadence;
    }
  }

  // --- PHASE 3: FINAL CUT — GIANT CONDUCTOR GLOVE SLAMS + STAR RAIN ---
  else if (b.state === 'final_slam') {
    const centerX = STAGE_START_X + 640 - b.w * 0.5;
    b.x += (centerX + Math.sin(b.animTime * 2.1) * 180 - b.x) * Math.min(1, dt * 3.5);
    b.y = 185 + Math.sin(b.animTime * 4.5) * 26;

    // Periodic falling rain of ink drops & pink parryable star orbs
    const dropInterval = 0.52 * cadence;
    const prevDrop = Math.floor((b.stateTimer + dt) / dropInterval);
    const currDrop = Math.floor(b.stateTimer / dropInterval);
    if (currDrop !== prevDrop && b.stateTimer > 0.2) {
      const dropsThisTick = isExpert ? 2 : 1;
      for (let dIdx = 0; dIdx < dropsThisTick; dIdx++) {
        const isPink = dIdx === 0 && currDrop % 2 === 0;
        const dropX = STAGE_START_X + 140 + Math.random() * 1000;
        world.projectiles.push({
          id: `rain-${bossProjId++}`,
          x: dropX,
          y: 35,
          vx: (Math.random() - 0.5) * 60,
          vy: isPink ? 215 : isExpert ? 360 : 320,
          radius: isPink ? 21 : 16,
          owner: 'enemy',
          parryable: isPink,
          parried: false,
          kind: isPink ? 'star_orb' : 'ink_drop',
          dmg: 1,
          angle: 0,
          spin: 5,
          life: 3.2,
          maxLife: 3.2,
        });
      }
    }

    // Update giant slamming white cartoon hands
    for (const hand of b.hands) {
      if (!hand.active) continue;
      hand.timer -= dt;
      if (hand.state === 'hover') {
        const restX = hand.side === 'left' ? STAGE_START_X + 240 : STAGE_START_X + 1040;
        hand.x += (restX - hand.x) * Math.min(1, dt * 4);
        hand.y += (210 + Math.sin(world.time * 4) * 16 - hand.y) * Math.min(1, dt * 4);
        if (hand.timer <= 0) {
          hand.state = 'telegraph';
          hand.timer = 0.65 * (isExpert ? 0.8 : 1);
          hand.targetX = Math.max(STAGE_START_X + 120, Math.min(WORLD_W - 120, pCx));
          hand.targetY = 170;
        }
      } else if (hand.state === 'telegraph') {
        hand.x += (hand.targetX - hand.x) * Math.min(1, dt * 8);
        hand.y += (hand.targetY - hand.y) * Math.min(1, dt * 8);
        if (hand.timer <= 0) {
          hand.state = 'slam';
          hand.timer = 0.55;
          audio.playDash();
        }
      } else if (hand.state === 'slam') {
        const prevY = hand.y;
        hand.y = Math.min(FLOOR_Y - 38, hand.y + (isExpert ? 1620 : 1450) * dt);
        if (prevY < FLOOR_Y - 40 && hand.y >= FLOOR_Y - 40) {
          addShake(world, 11, 0.22);
          audio.playHit(true);
          spawnParticles(world, hand.x, FLOOR_Y - 6, 12, {
            color: '#f2dfba',
            size: 7,
            speedMin: 80,
            speedMax: 260,
            kind: 'dust',
          });
        }
        // Damage / parry check against slamming glove
        if (circleIntersectsRect(hand.x, hand.y, 44, p)) {
          if (p.parryActiveTimer > 0 && hand.y < FLOOR_Y - 50) {
            triggerParrySuccess(world, audio, hand.x, hand.y, 'СБИЛ КУЛАК!');
            hand.state = 'recover';
            hand.timer = 0.9;
            addBossParryStagger(world, audio);
          } else {
            damagePlayer(world, audio, 1, hand.x);
          }
        }
        if (hand.timer <= 0) {
          hand.state = 'recover';
          hand.timer = 0.7 * cadence;
        }
      } else if (hand.state === 'recover') {
        hand.y += (210 - hand.y) * Math.min(1, dt * 5);
        if (hand.timer <= 0) {
          hand.state = 'hover';
          hand.timer = 1.1 * cadence;
        }
      }
    }

    if (b.stateTimer <= 0) {
      b.state = 'hover';
      b.stateTimer = 0.5 * cadence;
    }
  }

  // Contact damage with boss chassis
  const bossHitbox = { x: b.x + 14, y: b.y + 14, w: b.w - 28, h: b.h - 24 };
  if (rectsOverlap(p, bossHitbox)) {
    damagePlayer(world, audio, 1, bCx);
  }
}
