import { CartoonAudio } from './audio';
import { addBossParryStagger, damageBoss, updateBoss } from './boss';
import { damageEnemy, updateEnemies } from './enemies';
import {
  circleIntersectsRect,
  damagePlayer,
  gainPlayerInk,
  rectsOverlap,
  triggerParrySuccess,
  updatePlayer,
} from './player';
import { InputState, WorldState, ZoneId } from './types';
import {
  addShake,
  CATACOMBS_START_X,
  hasCharm,
  spawnFloatingText,
  spawnParticles,
  STAGE_START_X,
  VIEW_W,
  WORLD_W,
} from './world';

export function computeRank(world: WorldState): { grade: 'S' | 'A' | 'B' | 'C'; title: string } {
  const s = world.stats;
  let score = 0;

  if (s.damageTaken === 0) score += 38;
  else if (s.damageTaken <= 2) score += 26;
  else if (s.damageTaken <= 4) score += 14;

  score += Math.min(25, s.parries * 5);
  score += Math.min(18, s.maxCombo * 2);

  const fastTarget = world.bossMode ? 85 : 150;
  const goodTarget = world.bossMode ? 130 : 225;
  if (s.elapsed < fastTarget) score += 15;
  else if (s.elapsed < goodTarget) score += 8;

  if (s.secretFound) score += 10;
  if (s.miniBossDefeated) score += 10;
  score += Math.min(8, s.coinsCollected);
  if (world.difficulty === 'expert') score += 14;

  if (score >= 86) {
    return {
      grade: 'S',
      title: world.difficulty === 'expert' ? 'ЗОЛОТОЙ КАДР (ЭКСПЕРТ)!' : 'ЗОЛОТОЙ КАДР!',
    };
  }
  if (score >= 62) return { grade: 'A', title: 'ШЕДЕВР АНИМАЦИИ!' };
  if (score >= 42) return { grade: 'B', title: 'ОТЛИЧНЫЙ ДУБЛЬ!' };
  return { grade: 'C', title: 'СНЯТО С ПЕРВОГО РАЗА!' };
}

function updateMovingPlatforms(world: WorldState): void {
  for (const plat of world.platforms) {
    if (plat.kind === 'elevator' && plat.baseY !== undefined) {
      plat.prevY = plat.y;
      const amp = plat.moveAmp ?? 90;
      const speed = plat.moveSpeed ?? 1.85;
      const phase = plat.movePhase ?? 0;
      plat.y = plat.baseY + Math.sin(world.time * speed + phase) * amp;
    } else if (plat.kind === 'boss_reel' && plat.active && plat.baseY !== undefined) {
      plat.prevY = plat.y;
      const offset = plat.id.endsWith('l') ? 0 : Math.PI;
      plat.y = plat.baseY + Math.sin(world.time * 2.1 + offset) * 14;
    }
  }
}

function updateNearbyPinkThreat(world: WorldState): void {
  const p = world.player;
  const pCx = p.x + p.w * 0.5;
  const pCy = p.y + p.h * 0.5;
  const radius = 190;
  let threat = false;

  for (const pr of world.projectiles) {
    if (pr.owner === 'enemy' && pr.parryable) {
      if (Math.hypot(pr.x - pCx, pr.y - pCy) <= radius) {
        threat = true;
        break;
      }
    }
  }

  if (!threat) {
    for (const ring of world.parryRings) {
      if (ring.cooldown > 0) continue;
      const ry = ring.y + Math.sin(world.time * 3 + ring.bobPhase) * 6;
      if (Math.hypot(ring.x - pCx, ry - pCy) <= radius) {
        threat = true;
        break;
      }
    }
  }

  if (!threat) {
    for (const e of world.enemies) {
      if (e.dead || !e.attackParryable) continue;
      const eCx = e.x + e.w * 0.5;
      const eCy = e.y + e.h * 0.5;
      if (Math.hypot(eCx - pCx, eCy - pCy) <= radius) {
        threat = true;
        break;
      }
    }
  }

  if (!threat && world.boss.active && !world.boss.defeated && world.boss.phase === 3) {
    for (const hand of world.boss.hands) {
      if (hand.active && hand.state === 'slam' && Math.hypot(hand.x - pCx, hand.y - pCy) <= radius) {
        threat = true;
        break;
      }
    }
  }

  world.nearbyPinkThreat = threat;
}

export function stepWorld(world: WorldState, input: InputState, audio: CartoonAudio, rawDt: number): void {
  const dt = Math.min(rawDt, 0.04);
  world.time += dt;

  // Smooth circular iris transition
  world.irisRadius += (world.irisTarget - world.irisRadius) * Math.min(1, dt * 6.5);

  if (world.banner) {
    world.banner.timer -= dt;
    if (world.banner.timer <= 0) world.banner = null;
  }

  if (world.screen !== 'playing') return;

  // Hitstop freeze frame for crunchy impact
  if (world.hitstopTimer > 0) {
    world.hitstopTimer -= dt;
    if (world.parryFreezeTint > 0) {
      world.parryFreezeTint = Math.max(0, world.parryFreezeTint - dt * 0.45);
    }
    updateParticles(world, dt * 0.25);
    return;
  }

  // Smooth decay of parry freeze tint
  if (world.parryFreezeTint > 0) {
    world.parryFreezeTint = Math.max(0, world.parryFreezeTint - dt * 1.45);
  }

  world.stats.elapsed += dt;
  if (world.stats.comboTimer > 0) {
    world.stats.comboTimer -= dt;
    if (world.stats.comboTimer <= 0) {
      world.stats.currentCombo = 0;
    }
  }

  // Screen shake decay
  if (world.shakeTimer > 0) {
    world.shakeTimer -= dt;
    if (world.shakeTimer <= 0) world.shakeIntensity = 0;
  }

  // Advance moving elevators & dynamic boss platforms before player collision
  updateMovingPlatforms(world);

  // Update player, enemies, and 3-phase boss
  updatePlayer(world, input, audio, dt);
  updateEnemies(world, audio, dt);
  updateBoss(world, audio, dt);

  // Resolve active melee slashes
  updateSlashes(world, audio, dt);

  // Resolve projectiles, homing sparks & pink parry reflection
  updateProjectiles(world, audio, dt);

  // Update particles
  updateParticles(world, dt);

  // Track nearby pink parryable threats (pulses mobile PARRY button)
  updateNearbyPinkThreat(world);

  // Update current Metroidvania zone, zone discovery, audio intensity & camera
  const p = world.player;
  const pCx = p.x + p.w * 0.5;
  let nextZone: ZoneId = 'workshop';
  if (pCx >= STAGE_START_X) {
    nextZone = 'stage';
  } else if (pCx >= CATACOMBS_START_X) {
    nextZone = 'catacombs';
  } else if (pCx >= 1340) {
    nextZone = 'catwalk';
  }

  world.zone = nextZone;
  if (!world.discoveredZones[nextZone]) {
    world.discoveredZones[nextZone] = true;
    if (!world.banner) {
      if (nextZone === 'catwalk') {
        world.banner = {
          title: 'АКТ II — МОСТКИ ПРОЕКЦИИ',
          subtitle: 'Отыщи Крылатое Перо и Золотую Катушку',
          timer: 2.5,
          maxTimer: 2.5,
          accent: '#e0a938',
        };
      } else if (nextZone === 'catacombs') {
        world.banner = {
          title: 'АКТ III — ДЖАЗОВЫЕ КАТАКОМБЫ',
          subtitle: 'Остерегайся Барона Тромбона в глубине оркестровой ямы',
          timer: 2.7,
          maxTimer: 2.7,
          accent: '#c9382b',
        };
      }
    }
  }

  // Dynamic adaptive music intensity
  if (world.boss.engaged && !world.boss.defeated) {
    audio.setIntensity(world.boss.phase === 3 ? 'climax' : 'boss');
  } else {
    const baron = world.enemies.find((e) => e.kind === 'baron_trombone' && !e.dead);
    const nearBaron = baron ? Math.abs(baron.x + baron.w * 0.5 - pCx) <= 700 : false;
    if (nearBaron) {
      audio.setIntensity('miniboss');
    } else if (world.zone === 'catacombs') {
      audio.setIntensity('catacombs');
    } else {
      audio.setIntensity('studio');
    }
  }

  let targetCamX = pCx - VIEW_W * 0.44 + p.facing * 65;
  if (world.boss.engaged) {
    // Lock camera seamlessly onto the Grand Velvet Stage!
    targetCamX = STAGE_START_X;
  } else {
    targetCamX = Math.max(0, Math.min(WORLD_W - VIEW_W, targetCamX));
  }
  world.cameraX += (targetCamX - world.cameraX) * Math.min(1, dt * 6.5);
}

function triggerPogoBounce(world: WorldState, audio: CartoonAudio, x: number, y: number): void {
  const p = world.player;
  p.vy = hasCharm(world, 'rubber_boots') ? -635 : -575;
  p.doubleJumpUsed = false;
  p.dashAirUsed = false;
  p.squashX = 0.78;
  p.squashY = 1.28;
  audio.playPogo();
  spawnParticles(world, x, y, 7, {
    kind: 'spark',
    color: '#f6d573',
    size: 6,
    speedMin: 80,
    speedMax: 210,
  });
}

function updateSlashes(world: WorldState, audio: CartoonAudio, dt: number): void {
  const p = world.player;
  const pCx = p.x + p.w * 0.5;

  for (let i = world.slashes.length - 1; i >= 0; i--) {
    const s = world.slashes[i];
    s.timer -= dt;

    // Follow player slightly during slash
    if (s.dir === 'forward') {
      s.x = s.facing === 1 ? pCx + 6 : pCx - 6 - s.w;
      s.y = p.y + p.h * 0.5 - s.h * 0.5;
    } else if (s.dir === 'up') {
      s.x = pCx - s.w * 0.5;
      s.y = p.y - s.h + 14;
    } else {
      s.x = pCx - s.w * 0.5;
      s.y = p.y + p.h - 14;
    }

    const isHeavy = s.comboStep === 3;

    // 1. Hit breakable secret sketch wall
    for (const plat of world.platforms) {
      if (plat.kind !== 'breakable' || (plat.hp ?? 0) <= 0) continue;
      if (!s.hitIds.has(plat.id) && rectsOverlap(s, plat)) {
        s.hitIds.add(plat.id);
        plat.hp = (plat.hp ?? 1) - 1;
        audio.playHit(true);
        addShake(world, 6, 0.14);
        spawnParticles(world, plat.x + plat.w * 0.5, plat.y + plat.h * 0.5, 10, {
          color: '#d9c298',
          outline: '#1b1410',
          size: 7,
          speedMin: 80,
          speedMax: 260,
        });
        if (plat.hp <= 0) {
          spawnFloatingText(world, plat.x + 15, plat.y + 30, 'ТАЙНИК!', '#f6d573', 24);
        }
      }
    }

    // 2. Hit studio enemies & mini-boss
    for (const e of world.enemies) {
      if (e.dead || s.hitIds.has(e.id)) continue;
      if (rectsOverlap(s, e)) {
        s.hitIds.add(e.id);
        const bypass = s.dir === 'down' || isHeavy;
        damageEnemy(world, audio, e, s.dmg, pCx, isHeavy, bypass);
        if (s.dir === 'down') {
          triggerPogoBounce(world, audio, e.x + e.w * 0.5, e.y);
        }
      }
    }

    // 3. Hit Maestro Reelton boss
    const b = world.boss;
    if (b.active && !b.defeated && b.state !== 'intro' && b.state !== 'dying') {
      const bossBox = { x: b.x + 6, y: b.y + 6, w: b.w - 12, h: b.h - 12 };
      if (!s.hitIds.has('boss') && rectsOverlap(s, bossBox)) {
        s.hitIds.add('boss');
        damageBoss(world, audio, s.dmg, b.x + b.w * 0.5, b.y + b.h * 0.5, isHeavy);
        if (s.dir === 'down') {
          triggerPogoBounce(world, audio, b.x + b.w * 0.5, b.y + 10);
        }
      }

      // Allow POGO off the filmstrip whip & clapperboards!
      if (s.dir === 'down' && b.filmstripActive && !s.hitIds.has('filmstrip')) {
        const stripBox = { x: b.filmstripX - 150, y: b.filmstripY - 26, w: 300, h: 48 };
        if (rectsOverlap(s, stripBox)) {
          s.hitIds.add('filmstrip');
          triggerPogoBounce(world, audio, pCx, b.filmstripY - 20);
        }
      }
      if (s.dir === 'down') {
        for (const c of b.clappers) {
          if (!c.active || s.hitIds.has(`clap-${c.side}`)) continue;
          const cBox = { x: c.x - 54, y: c.y - 44, w: 108, h: 92 };
          if (rectsOverlap(s, cBox)) {
            s.hitIds.add(`clap-${c.side}`);
            triggerPogoBounce(world, audio, c.x, c.y - 40);
          }
        }
      }
    }

    // 4. Down-slash POGO off pink parry rings too!
    if (s.dir === 'down') {
      for (const ring of world.parryRings) {
        if (ring.cooldown > 0 || s.hitIds.has(ring.id)) continue;
        const ry = ring.y + Math.sin(world.time * 3 + ring.bobPhase) * 6;
        if (circleIntersectsRect(ring.x, ry, ring.radius + 10, s)) {
          s.hitIds.add(ring.id);
          ring.cooldown = 0.8;
          triggerPogoBounce(world, audio, ring.x, ry);
          gainPlayerInk(world, 12);
        }
      }
    }

    if (s.timer <= 0) {
      world.slashes.splice(i, 1);
    }
  }
}

function updateProjectiles(world: WorldState, audio: CartoonAudio, dt: number): void {
  const p = world.player;
  const pCx = p.x + p.w * 0.5;
  const pCy = p.y + p.h * 0.5;
  const b = world.boss;

  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const pr = world.projectiles[i];
    pr.life -= dt;
    pr.angle += pr.spin * dt;

    if (pr.gravity) {
      pr.vy += pr.gravity * dt;
    }

    // Homing player projectiles (Crimson Counter sparks) curve cleanly toward boss or nearest enemy!
    if (pr.owner === 'player' && (pr.homing || pr.kind === 'homing_spark')) {
      let targetX: number | null = null;
      let targetY: number | null = null;

      if (b.active && !b.defeated && b.state !== 'intro' && b.state !== 'dying') {
        targetX = b.x + b.w * 0.5;
        targetY = b.y + b.h * 0.5;
      } else {
        let bestDist = 850;
        for (const e of world.enemies) {
          if (e.dead) continue;
          const eCx = e.x + e.w * 0.5;
          const eCy = e.y + e.h * 0.5;
          const d = Math.hypot(eCx - pr.x, eCy - pr.y);
          if (d < bestDist) {
            bestDist = d;
            targetX = eCx;
            targetY = eCy;
          }
        }
      }

      if (targetX !== null && targetY !== null) {
        const curAng = Math.atan2(pr.vy, pr.vx);
        const desiredAng = Math.atan2(targetY - pr.y, targetX - pr.x);
        let diff = desiredAng - curAng;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const maxTurn = 9.5 * dt;
        const newAng = curAng + Math.max(-maxTurn, Math.min(maxTurn, diff));
        const curSpd = Math.hypot(pr.vx, pr.vy);
        const nextSpd = Math.min(640, curSpd + 460 * dt);
        pr.vx = Math.cos(newAng) * nextSpd;
        pr.vy = Math.sin(newAng) * nextSpd;
        pr.angle = newAng;
      }

      if (Math.random() < 0.4) {
        spawnParticles(world, pr.x, pr.y, 1, {
          kind: 'spark',
          color: Math.random() < 0.5 ? '#ff4fa3' : '#f6d573',
          size: 4,
          speedMin: 15,
          speedMax: 60,
          gravity: 0,
          maxLife: 0.22,
        });
      }
    }

    // Boomerang return curve
    if (pr.kind === 'reel_boomerang' && pr.boomerangTimer !== undefined && !pr.parried) {
      pr.boomerangTimer -= dt;
      if (pr.boomerangTimer <= 0 && pr.boomerangOriginX !== undefined) {
        const pull = Math.sign(b.x + b.w * 0.5 - pr.x) * 920;
        pr.vx += pull * dt;
      }
    }

    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;

    if (pr.bounceFloor !== undefined && pr.y >= pr.bounceFloor) {
      pr.y = pr.bounceFloor;
      pr.vy = -Math.abs(pr.vy) * 0.84;
      if (Math.abs(pr.vy) < 260) pr.vy = -340;
    }

    // Remove out of life or out of world
    if (pr.life <= 0 || pr.x < -120 || pr.x > WORLD_W + 120 || pr.y > world.height + 120) {
      world.projectiles.splice(i, 1);
      continue;
    }

    if (pr.owner === 'enemy') {
      // Generous Pink-Parry detection radius!
      const parryDist = Math.hypot(pr.x - pCx, pr.y - pCy);
      if (pr.parryable && p.parryActiveTimer > 0 && parryDist <= pr.radius + 54) {
        pr.owner = 'player';
        pr.parried = true;
        pr.parryable = false;
        pr.dmg = 44;
        pr.gravity = 0;
        pr.bounceFloor = undefined;
        pr.life = 2.0;

        // Aim reflected projectile straight toward Boss or nearest enemy!
        let targetX = pCx + p.facing * 400;
        let targetY = pCy - 30;
        if (b.active && !b.defeated) {
          targetX = b.x + b.w * 0.5;
          targetY = b.y + b.h * 0.5;
        } else {
          let bestDist = 9999;
          for (const e of world.enemies) {
            if (e.dead) continue;
            const d = Math.hypot(e.x - pr.x, e.y - pr.y);
            if (d < bestDist) {
              bestDist = d;
              targetX = e.x + e.w * 0.5;
              targetY = e.y + e.h * 0.5;
            }
          }
        }
        const ang = Math.atan2(targetY - pr.y, targetX - pr.x);
        pr.vx = Math.cos(ang) * 760;
        pr.vy = Math.sin(ang) * 760;
        triggerParrySuccess(world, audio, pr.x, pr.y, 'ОТРАЖЕНО!');
        continue;
      }

      // Hit player
      if (circleIntersectsRect(pr.x, pr.y, pr.radius * 0.82, p)) {
        damagePlayer(world, audio, pr.dmg, pr.x);
        world.projectiles.splice(i, 1);
      }
    } else {
      // Player projectile (Ink Blast, Homing Spark, or Reflected Pink Projectile!)
      let consumed = false;
      for (const e of world.enemies) {
        if (e.dead) continue;
        if (circleIntersectsRect(pr.x, pr.y, pr.radius, e)) {
          damageEnemy(world, audio, e, pr.dmg, pr.x, true, true);
          if (pr.parried && e.kind === 'baron_trombone' && !e.dead && e.state !== 'stagger') {
            e.state = 'stagger';
            e.stateTimer = 1.4;
            e.attackParryable = false;
            audio.playBossStagger();
            spawnFloatingText(world, e.x + e.w * 0.5, e.y - 24, 'ОГЛУШЁН!', '#ff7ec0', 22);
          }
          if (pr.kind !== 'ink_blast') {
            consumed = true;
            break;
          }
        }
      }
      if (!consumed && b.active && !b.defeated && b.state !== 'intro' && b.state !== 'dying') {
        const bossBox = { x: b.x, y: b.y, w: b.w, h: b.h };
        if (circleIntersectsRect(pr.x, pr.y, pr.radius, bossBox)) {
          damageBoss(world, audio, pr.dmg, pr.x, pr.y, true);
          if (pr.parried) {
            addBossParryStagger(world, audio);
          }
          consumed = true;
        }
      }
      if (consumed) {
        world.projectiles.splice(i, 1);
      }
    }
  }
}

function updateParticles(world: WorldState, dt: number): void {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) {
      world.particles.splice(i, 1);
      continue;
    }
    pt.vy += pt.gravity * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.rotation += pt.vRot * dt;
    pt.alpha = Math.max(0, pt.life / pt.maxLife);
    if (pt.kind === 'ring') {
      pt.size += dt * 210;
    }
  }
}
