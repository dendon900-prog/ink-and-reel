import { CartoonAudio } from './audio';
import { CHARM_DEFS, hapticPulse } from './storage';
import { InputState, Platform, Rect, SlashDir, WorldState } from './types';
import { addComboHit, addShake, FLOOR_Y, hasCharm, spawnFloatingText, spawnParticles } from './world';

const MOVE_SPEED = 365;
const GROUND_ACCEL = 3400;
const AIR_ACCEL = 2300;
const GRAVITY = 1580;
const MAX_FALL = 790;
const WALL_SLIDE_SPEED = 165;
const JUMP_VEL = -635;
const DOUBLE_JUMP_VEL = -585;
const WALL_JUMP_VX = 420;
const WALL_JUMP_VY = -600;
const DASH_SPEED = 780;
const DASH_DURATION = 0.165;
const BASE_DASH_COOLDOWN = 0.44;
const GOLDEN_REEL_DASH_COOLDOWN = 0.31;

let nextSlashId = 1;
let nextProjId = 1;

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function circleIntersectsRect(cx: number, cy: number, r: number, rect: Rect): boolean {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= r * r;
}

export function gainPlayerInk(world: WorldState, baseAmount: number): void {
  const p = world.player;
  const mult = hasCharm(world, 'golden_reel') ? 1.35 : 1;
  const gained = Math.round(baseAmount * mult);
  p.ink = Math.min(p.maxInk, p.ink + gained);
}

function isSolid(p: Platform): boolean {
  if (p.kind === 'boss_reel' && !p.active) return false;
  if (p.kind === 'curtain_gate' && !p.active) return false;
  if (p.kind === 'breakable' && (p.hp ?? 0) <= 0) return false;
  return p.kind === 'solid' || p.kind === 'wall' || p.kind === 'breakable' || p.kind === 'curtain_gate';
}

function isOneWay(p: Platform): boolean {
  if (p.kind === 'boss_reel') return !!p.active;
  return p.kind === 'oneway' || p.kind === 'elevator';
}

export function damagePlayer(world: WorldState, audio: CartoonAudio, amount: number, sourceX: number): void {
  const p = world.player;
  if (p.iFrames > 0 || p.dashTimer > 0 || world.screen !== 'playing') return;

  p.hp = Math.max(0, p.hp - amount);
  p.iFrames = 1.25;
  p.hurtTimer = 0.24;
  world.stats.damageTaken += amount;
  world.stats.currentCombo = 0;
  world.stats.comboTimer = 0;

  const pushDir = p.x + p.w * 0.5 < sourceX ? -1 : 1;
  p.vx = pushDir * 330;
  p.vy = -380;
  p.squashX = 1.3;
  p.squashY = 0.72;

  world.hitstopTimer = 0.085;
  addShake(world, 11, 0.24);
  hapticPulse([45, 30, 60]);
  audio.playHurt();
  spawnParticles(world, p.x + p.w * 0.5, p.y + p.h * 0.5, 16, {
    color: '#1b1410',
    outline: '#f8ecd1',
    size: 7,
    speedMin: 120,
    speedMax: 340,
  });
  spawnFloatingText(world, p.x + p.w * 0.5, p.y - 10, 'ОЙ!', '#e04f3e', 24);

  if (p.hp <= 0) {
    world.screen = 'gameover';
    world.irisTarget = 0;
  }
}

export function triggerParrySuccess(
  world: WorldState,
  audio: CartoonAudio,
  px: number,
  py: number,
  label = 'ПАРИРОВАНО!'
): void {
  const p = world.player;
  p.vy = hasCharm(world, 'rubber_boots') ? -600 : -565;
  p.doubleJumpUsed = false;
  p.dashAirUsed = false;
  p.dashCooldown = Math.min(p.dashCooldown, 0.08);
  p.iFrames = Math.max(p.iFrames, 0.36);
  p.parrySuccessFlash = 0.3;
  p.parryActiveTimer = 0;
  gainPlayerInk(world, 34);
  p.squashX = 0.76;
  p.squashY = 1.32;

  world.stats.parries += 1;
  addComboHit(world, 2);
  world.hitstopTimer = 0.095;
  world.parryFreezeTint = 0.35;
  addShake(world, 9, 0.18);
  hapticPulse([18, 24, 24]);
  audio.playParry();

  // Crimson Counter charm: unleash 3 homing pink/gold sparks on every parry!
  if (hasCharm(world, 'crimson_counter')) {
    const spreadAngles = [-Math.PI * 0.78, -Math.PI * 0.5, -Math.PI * 0.22];
    spreadAngles.forEach((ang) => {
      const spd = 340;
      world.projectiles.push({
        id: `homing-spark-${nextProjId++}`,
        x: px,
        y: py,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 11,
        owner: 'player',
        parryable: false,
        parried: false,
        kind: 'homing_spark',
        dmg: 16,
        angle: ang,
        spin: 12,
        life: 2.4,
        maxLife: 2.4,
        homing: true,
      });
    });
  }

  spawnParticles(world, px, py, 14, {
    kind: 'star',
    color: '#ff4fa3',
    outline: '#1b1410',
    size: 10,
    speedMin: 140,
    speedMax: 380,
    gravity: 160,
    maxLife: 0.45,
  });
  world.particles.push({
    x: px,
    y: py,
    vx: 0,
    vy: 0,
    size: 16,
    color: '#ff4fa3',
    outline: '#fff4d6',
    alpha: 1,
    life: 0.3,
    maxLife: 0.3,
    gravity: 0,
    kind: 'ring',
    rotation: 0,
    vRot: 0,
  });
  spawnFloatingText(world, px, py - 24, label, '#ff7ec0', 22);
}

export function updatePlayer(world: WorldState, input: InputState, audio: CartoonAudio, dt: number): void {
  const p = world.player;
  p.animTime += dt;

  // Keep dashMaxCooldown synced with equipped Golden Reel charm
  p.dashMaxCooldown = hasCharm(world, 'golden_reel') ? GOLDEN_REEL_DASH_COOLDOWN : BASE_DASH_COOLDOWN;

  // Carry player smoothly on moving elevator / boss_reel platforms before physics integration
  if (p.grounded && p.vy >= 0) {
    const feetY = p.y + p.h;
    for (const plat of world.platforms) {
      const isMovingPlat = plat.kind === 'elevator' || (plat.kind === 'boss_reel' && plat.active);
      if (!isMovingPlat || plat.prevY === undefined) continue;
      if (p.x + p.w > plat.x + 2 && p.x < plat.x + plat.w - 2 && Math.abs(feetY - plat.prevY) <= 10) {
        p.y += plat.y - plat.prevY;
        break;
      }
    }
  }

  // Cooldowns & timers
  if (p.coyoteTimer > 0) p.coyoteTimer -= dt;
  if (p.jumpBufferTimer > 0) p.jumpBufferTimer -= dt;
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (p.iFrames > 0) p.iFrames -= dt;
  if (p.attackCooldown > 0) p.attackCooldown -= dt;
  if (p.comboResetTimer > 0) {
    p.comboResetTimer -= dt;
    if (p.comboResetTimer <= 0) p.comboStep = 0;
  }
  if (p.parryActiveTimer > 0) p.parryActiveTimer -= dt;
  if (p.parryCooldown > 0) p.parryCooldown -= dt;
  if (p.parrySuccessFlash > 0) p.parrySuccessFlash -= dt;
  if (p.healFlashTimer > 0) p.healFlashTimer -= dt;
  if (p.hurtTimer > 0) p.hurtTimer -= dt;

  // Recover elastic squash & stretch
  p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
  p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

  // Fade dash afterimages
  for (let i = p.afterimages.length - 1; i >= 0; i--) {
    p.afterimages[i].alpha -= dt * 4.5;
    if (p.afterimages[i].alpha <= 0) p.afterimages.splice(i, 1);
  }

  // Input buffering for jump
  if (input.jumpPressed) {
    p.jumpBufferTimer = 0.13;
  }

  // Horizontal intent
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveDir !== 0 && p.dashTimer <= 0 && p.hurtTimer <= 0.08) {
    p.facing = moveDir > 0 ? 1 : -1;
  }

  // Dash initiation
  if (input.dashPressed && p.dashCooldown <= 0 && (p.grounded || !p.dashAirUsed)) {
    p.dashTimer = DASH_DURATION;
    p.dashCooldown = p.dashMaxCooldown;
    if (!p.grounded) p.dashAirUsed = true;
    p.dashDir = moveDir !== 0 ? (moveDir > 0 ? 1 : -1) : p.facing;
    p.facing = p.dashDir;
    p.vx = p.dashDir * DASH_SPEED;
    p.vy = 0;
    p.squashX = 1.38;
    p.squashY = 0.68;
    hapticPulse(10);
    audio.playDash();
    spawnParticles(world, p.x + p.w * 0.5, p.y + p.h * 0.55, 8, {
      color: '#1b1410',
      size: 6,
      speedMin: 50,
      speedMax: 160,
      gravity: 120,
    });
  }

  // Movement physics
  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.vx = p.dashDir * DASH_SPEED;
    p.vy = 0;
    if (Math.random() < 0.7) {
      p.afterimages.push({
        x: p.x,
        y: p.y,
        facing: p.facing,
        alpha: 0.55,
        squashX: p.squashX,
        squashY: p.squashY,
      });
    }
  } else {
    const accel = p.grounded ? GROUND_ACCEL : AIR_ACCEL;
    const targetVx = moveDir * MOVE_SPEED;
    if (p.hurtTimer <= 0.1) {
      if (p.vx < targetVx) {
        p.vx = Math.min(targetVx, p.vx + accel * dt);
      } else if (p.vx > targetVx) {
        p.vx = Math.max(targetVx, p.vx - accel * dt);
      }
    }

    // Gravity + Wall slide
    p.vy += GRAVITY * dt;
    if (p.wallSlideDir !== 0 && p.vy > WALL_SLIDE_SPEED) {
      p.vy = WALL_SLIDE_SPEED;
      if (Math.random() < 0.25) {
        spawnParticles(world, p.wallSlideDir === 1 ? p.x + p.w : p.x, p.y + 20, 1, {
          color: '#f2dfba',
          size: 4,
          speedMin: 15,
          speedMax: 50,
          gravity: 80,
          kind: 'dust',
        });
      }
    }
    if (p.vy > MAX_FALL) p.vy = MAX_FALL;
  }

  // Jump execution (Normal / Coyote / Wall Jump / Double Jump)
  if (p.jumpBufferTimer > 0 && p.dashTimer <= 0) {
    if (p.coyoteTimer > 0) {
      // Ground or Coyote Jump (unless intentionally dropping through a one-way platform)
      if (!(input.down && p.onOneWay)) {
        p.vy = JUMP_VEL;
        p.grounded = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.squashX = 0.74;
        p.squashY = 1.3;
        audio.playJump(false);
        spawnParticles(world, p.x + p.w * 0.5, p.y + p.h, 6, {
          color: '#f2dfba',
          size: 6,
          speedMin: 40,
          speedMax: 130,
          gravity: 90,
          kind: 'dust',
        });
      } else {
        // Drop through one-way / elevator platform
        p.y += 8;
        p.grounded = false;
        p.onOneWay = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
      }
    } else if (p.wallSlideDir !== 0) {
      // Wall Jump
      p.vx = -p.wallSlideDir * WALL_JUMP_VX;
      p.vy = WALL_JUMP_VY;
      p.facing = p.wallSlideDir === 1 ? -1 : 1;
      p.wallSlideDir = 0;
      p.jumpBufferTimer = 0;
      p.dashAirUsed = false;
      p.squashX = 0.72;
      p.squashY = 1.32;
      audio.playJump(false);
      spawnParticles(world, p.x + p.w * 0.5, p.y + p.h * 0.5, 8, {
        color: '#f2dfba',
        size: 5,
        speedMin: 60,
        speedMax: 160,
        gravity: 100,
        kind: 'dust',
      });
    } else if (p.doubleJumpUnlocked && !p.doubleJumpUsed) {
      // Winged Nib Double Jump
      p.vy = DOUBLE_JUMP_VEL;
      p.doubleJumpUsed = true;
      p.jumpBufferTimer = 0;
      p.squashX = 0.76;
      p.squashY = 1.28;
      audio.playJump(true);
      spawnParticles(world, p.x + p.w * 0.5, p.y + p.h, 10, {
        color: '#e6b84c',
        outline: '#1b1410',
        size: 6,
        speedMin: 70,
        speedMax: 200,
        gravity: 120,
        kind: 'star',
      });
    }
  }

  // Variable jump height cut
  if (input.jumpReleased && p.vy < -230) {
    p.vy *= 0.54;
  }

  // Integrate X + solid collision
  const prevBottom = p.y + p.h;
  p.x += p.vx * dt;
  p.wallSlideDir = 0;

  for (const plat of world.platforms) {
    if (!isSolid(plat)) continue;
    if (rectsOverlap(p, plat)) {
      if (p.vx > 0) {
        p.x = plat.x - p.w;
        p.vx = 0;
        if (!p.grounded && plat.kind === 'wall' && input.right) {
          p.wallSlideDir = 1;
        }
      } else if (p.vx < 0) {
        p.x = plat.x + plat.w;
        p.vx = 0;
        if (!p.grounded && plat.kind === 'wall' && input.left) {
          p.wallSlideDir = -1;
        }
      }
    }
  }

  // Also check wall-touch adjacency when airborne so wall-slide feels generous
  if (!p.grounded && p.wallSlideDir === 0) {
    const probeLeft = { x: p.x - 4, y: p.y + 8, w: 4, h: p.h - 16 };
    const probeRight = { x: p.x + p.w, y: p.y + 8, w: 4, h: p.h - 16 };
    for (const plat of world.platforms) {
      if (plat.kind !== 'wall') continue;
      if (input.right && rectsOverlap(probeRight, plat)) p.wallSlideDir = 1;
      if (input.left && rectsOverlap(probeLeft, plat)) p.wallSlideDir = -1;
    }
  }

  // Integrate Y + solid & one-way/elevator collision
  const wasGrounded = p.grounded;
  p.y += p.vy * dt;
  p.grounded = false;
  p.onOneWay = false;

  for (const plat of world.platforms) {
    if (isSolid(plat)) {
      if (rectsOverlap(p, plat)) {
        if (p.vy >= 0) {
          p.y = plat.y - p.h;
          if (!wasGrounded && p.vy > 220) {
            p.squashX = 1.28;
            p.squashY = 0.74;
            spawnParticles(world, p.x + p.w * 0.5, p.y + p.h, 5, {
              color: '#f2dfba',
              size: 5,
              speedMin: 35,
              speedMax: 110,
              gravity: 80,
              kind: 'dust',
            });
          }
          p.vy = 0;
          p.grounded = true;
          p.coyoteTimer = 0.11;
          p.doubleJumpUsed = false;
          p.dashAirUsed = false;
        } else {
          p.y = plat.y + plat.h;
          p.vy = 0;
        }
      }
    } else if (isOneWay(plat)) {
      const dropThrough = input.down && input.jumpPressed;
      const platTopAllowance = Math.max(plat.y, plat.prevY ?? plat.y) + 14;
      if (!dropThrough && p.vy >= 0 && prevBottom <= platTopAllowance && rectsOverlap(p, plat)) {
        p.y = plat.y - p.h;
        if (!wasGrounded && p.vy > 220) {
          p.squashX = 1.24;
          p.squashY = 0.78;
        }
        p.vy = 0;
        p.grounded = true;
        p.onOneWay = true;
        p.coyoteTimer = 0.11;
        p.doubleJumpUsed = false;
        p.dashAirUsed = false;
      }
    } else if (plat.kind === 'hazard') {
      if (rectsOverlap(p, plat)) {
        damagePlayer(world, audio, 1, p.x + p.w * 0.5);
        // Bounce safely back to nearest solid ledge if fell into ink vat
        if (p.hp > 0) {
          p.x = 1470;
          p.y = 385;
          p.vx = 0;
          p.vy = -260;
        }
      }
    }
  }

  // Clamp inside world horizontally
  if (p.x < 4) p.x = 4;
  if (p.x + p.w > world.width - 4) p.x = world.width - p.w - 4;
  if (p.y > world.height + 120) {
    p.x = p.checkpointX;
    p.y = p.checkpointY;
    p.vy = 0;
  }

  // --- COMBAT: 3-Hit Combo + Up Slash + Down Pogo ---
  if (input.slashPressed && p.attackCooldown <= 0) {
    let dir: SlashDir = 'forward';
    if (!p.grounded && input.down) {
      dir = 'down';
    } else if (input.up) {
      dir = 'up';
    }

    const nextStep = (p.comboStep >= 3 ? 1 : p.comboStep + 1) as 1 | 2 | 3;
    p.comboStep = dir === 'forward' ? nextStep : 1;
    p.comboResetTimer = 0.58;
    p.attackCooldown = p.comboStep === 3 ? 0.27 : 0.18;

    const baseDmg = p.comboStep === 3 ? 24 : p.comboStep === 2 ? 15 : 13;
    const dmg = hasCharm(world, 'crimson_counter') ? Math.round(baseDmg * 1.15) : baseDmg;
    const cx = p.x + p.w * 0.5;
    const cy = p.y + p.h * 0.5;

    let sx = cx;
    let sy = cy;
    let sw = 88;
    let sh = 64;

    if (dir === 'forward') {
      sw = p.comboStep === 3 ? 114 : 92;
      sh = p.comboStep === 3 ? 74 : 62;
      sx = p.facing === 1 ? cx + 8 : cx - 8 - sw;
      sy = cy - sh * 0.5;
      if (p.comboStep === 3) {
        p.vx += p.facing * 170;
        hapticPulse(16);
      }
    } else if (dir === 'up') {
      sw = 82;
      sh = 90;
      sx = cx - sw * 0.5;
      sy = p.y - sh + 14;
    } else {
      // Down pogo slash!
      sw = 84;
      sh = 86;
      sx = cx - sw * 0.5;
      sy = p.y + p.h - 14;
    }

    world.slashes.push({
      id: nextSlashId++,
      x: sx,
      y: sy,
      w: sw,
      h: sh,
      dir,
      facing: p.facing,
      comboStep: p.comboStep,
      dmg,
      timer: 0.145,
      maxTimer: 0.145,
      hitIds: new Set<string>(),
    });

    p.squashX = dir === 'forward' ? 1.18 : 0.88;
    p.squashY = dir === 'forward' ? 0.88 : 1.16;
    audio.playSlash(p.comboStep);
  }

  // --- COMBAT: Pink-Glow Parry ---
  if (input.parryPressed && p.parryCooldown <= 0) {
    p.parryActiveTimer = hasCharm(world, 'rubber_boots') ? 0.32 : 0.24;
    p.parryCooldown = 0.36;
    p.squashX = 1.2;
    p.squashY = 0.84;
    world.particles.push({
      x: p.x + p.w * 0.5,
      y: p.y + p.h * 0.5,
      vx: 0,
      vy: 0,
      size: 28,
      color: '#ff4fa3',
      outline: '#fff4d6',
      alpha: 0.75,
      life: 0.2,
      maxLife: 0.2,
      gravity: 0,
      kind: 'ring',
      rotation: 0,
      vRot: 0,
    });
  }

  // Check Parry Ring interaction when parrying
  const pCx = p.x + p.w * 0.5;
  const pCy = p.y + p.h * 0.5;
  for (const ring of world.parryRings) {
    if (ring.cooldown > 0) {
      ring.cooldown -= dt;
      continue;
    }
    const ry = ring.y + Math.sin(world.time * 3 + ring.bobPhase) * 6;
    const dist = Math.hypot(pCx - ring.x, pCy - ry);
    if (p.parryActiveTimer > 0 && dist <= ring.radius + 46) {
      ring.cooldown = 1.2;
      triggerParrySuccess(world, audio, ring.x, ry, 'ОТЛЁТ!');
    }
  }

  // --- COMBAT: Ink Blast Super Shot ---
  if (input.blastPressed && p.ink >= 33) {
    p.ink -= 33;
    p.vx -= p.facing * 180;
    p.squashX = 0.75;
    p.squashY = 1.25;
    audio.playInkBlast();
    addShake(world, 6, 0.14);

    world.projectiles.push({
      id: `ink-blast-${nextProjId++}`,
      x: pCx + p.facing * 32,
      y: pCy - 4,
      vx: p.facing * 720,
      vy: 0,
      radius: 26,
      owner: 'player',
      parryable: false,
      parried: false,
      kind: 'ink_blast',
      dmg: 40,
      angle: p.facing === 1 ? 0 : Math.PI,
      spin: 0,
      life: 1.5,
      maxLife: 1.5,
    });

    spawnParticles(world, pCx + p.facing * 24, pCy, 12, {
      color: '#1b1410',
      outline: '#e6b84c',
      size: 7,
      speedMin: 80,
      speedMax: 240,
      baseAngle: p.facing === 1 ? 0 : Math.PI,
      spread: 1.2,
    });
  }

  // --- COMBAT: Ink Heal ---
  if (input.healPressed && p.ink >= 33 && p.hp < p.maxHp) {
    p.ink -= 33;
    p.hp = Math.min(p.maxHp, p.hp + 1);
    p.healFlashTimer = 0.45;
    p.squashX = 0.8;
    p.squashY = 1.26;
    audio.playHeal();
    spawnParticles(world, pCx, pCy, 16, {
      kind: 'star',
      color: '#f8ecd1',
      outline: '#e0a938',
      size: 8,
      speedMin: 70,
      speedMax: 210,
      gravity: -80,
    });
    spawnFloatingText(world, pCx, p.y - 16, '+1 ЖИЗНЬ', '#f6d573', 22);
  }

  // --- PICKUPS, CHARMS, COINS & CHECKPOINT BENCHES ---
  p.nearBench = false;
  for (const item of world.pickups) {
    if (item.collected) continue;
    const dist = Math.hypot(pCx - item.x, pCy - (item.y - 20));
    if (item.kind === 'bench') {
      if (dist <= 85) {
        p.nearBench = true;
      }
      if (dist < 64) {
        p.checkpointX = item.x - 18;
        p.checkpointY = FLOOR_Y - p.h;
        if (p.hp < p.maxHp) {
          p.hp = p.maxHp;
          p.ink = Math.max(p.ink, 50);
          p.healFlashTimer = 0.4;
          audio.playHeal();
          spawnFloatingText(world, item.x, item.y - 68, 'ОТДЫХ НА СКАМЬЕ', '#f6d573', 19);
        }
      }
    } else if (item.kind === 'coin') {
      const coinDist = Math.hypot(pCx - item.x, pCy - item.y);
      if (coinDist < 46) {
        item.collected = true;
        p.coins += 1;
        world.stats.coinsCollected += 1;
        audio.playCoin();
        spawnParticles(world, item.x, item.y, 10, {
          kind: 'star',
          color: '#f6d573',
          outline: '#1b1410',
          size: 7,
          speedMin: 60,
          speedMax: 190,
          gravity: 110,
        });
        spawnFloatingText(world, item.x, item.y - 18, '+1 МОНЕТА', '#f6d573', 18);
      }
    } else if (dist < 52) {
      item.collected = true;
      audio.playPickup();
      addShake(world, 7, 0.2);

      if (item.kind === 'charm' && item.charmId) {
        const def = CHARM_DEFS[item.charmId];
        if (!world.unlockedCharms.includes(item.charmId)) {
          world.unlockedCharms.push(item.charmId);
        }
        let autoEquipped = false;
        if (world.equippedCharms.length < 2 && !world.equippedCharms.includes(item.charmId)) {
          world.equippedCharms.push(item.charmId);
          autoEquipped = true;
        }
        p.dashMaxCooldown = hasCharm(world, 'golden_reel') ? GOLDEN_REEL_DASH_COOLDOWN : BASE_DASH_COOLDOWN;

        spawnParticles(world, item.x, item.y, 24, {
          kind: 'star',
          color: def.color,
          outline: '#1b1410',
          size: 11,
          speedMin: 100,
          speedMax: 320,
          gravity: 100,
        });
        world.banner = {
          title: `АМУЛЕТ: ${def.name.toUpperCase()}!`,
          subtitle: autoEquipped ? `Надет сразу! ${def.shortDesc}` : `Открыт! ${def.shortDesc}`,
          timer: 3.3,
          maxTimer: 3.3,
          accent: def.color,
        };
      } else {
        spawnParticles(world, item.x, item.y, 20, {
          kind: 'star',
          color: '#e6b84c',
          outline: '#1b1410',
          size: 10,
          speedMin: 90,
          speedMax: 290,
          gravity: 100,
        });

        if (item.kind === 'double_jump') {
          p.doubleJumpUnlocked = true;
          world.banner = {
            title: 'КРЫЛАТОЕ ПЕРО!',
            subtitle: 'Открыт Двойной Прыжок — жми Прыжок в воздухе',
            timer: 3.1,
            maxTimer: 3.1,
            accent: '#e6b84c',
          };
        } else if (item.kind === 'heart_vessel') {
          p.maxHp += 1;
          p.hp = p.maxHp;
          world.stats.secretFound = true;
          world.banner = {
            title: 'СЕКРЕТ СТУДИИ!',
            subtitle: 'Сосуд Чернил найден — Макс. Здоровье +1',
            timer: 3.0,
            maxTimer: 3.0,
            accent: '#ff4fa3',
          };
        }
      }
    }
  }

  // --- UPDATE VERLET SCARF ---
  const anchorX = p.x + p.w * 0.5 - p.facing * 8;
  const anchorY = p.y + 32;
  p.scarf[0].x = anchorX;
  p.scarf[0].y = anchorY;
  for (let i = 1; i < p.scarf.length; i++) {
    const prev = p.scarf[i - 1];
    const curr = p.scarf[i];
    // Wind flutter behind facing direction
    curr.x += (-p.facing * 110 + Math.sin(world.time * 12 + i * 1.1) * 35) * dt;
    curr.y += (40 + Math.cos(world.time * 9 + i) * 28) * dt;
    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    const dist = Math.hypot(dx, dy) || 1;
    const segLen = 9.5;
    curr.x = prev.x + (dx / dist) * segLen;
    curr.y = prev.y + (dy / dist) * segLen;
  }
}
