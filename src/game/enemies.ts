import { CartoonAudio } from './audio';
import { Enemy, WorldState } from './types';
import { damagePlayer, gainPlayerInk, rectsOverlap, triggerParrySuccess } from './player';
import { addComboHit, addShake, FLOOR_Y, spawnFloatingText, spawnParticles } from './world';

let enemyProjId = 1;
const baronAttackPattern = new WeakMap<Enemy, 'lunge' | 'blast'>();

export function damageEnemy(
  world: WorldState,
  audio: CartoonAudio,
  enemy: Enemy,
  dmg: number,
  fromX: number,
  isHeavy = false,
  bypassShield = false
): boolean {
  if (enemy.dead) return false;

  // Metronome knight blocks frontal ground hits when shielding
  const hitFromFront =
    (fromX < enemy.x + enemy.w * 0.5 && enemy.facing === -1) ||
    (fromX > enemy.x + enemy.w * 0.5 && enemy.facing === 1);

  if (enemy.shieldFront && hitFromFront && !bypassShield && enemy.state !== 'stagger') {
    enemy.flashTimer = 0.08;
    audio.playHit(false);
    spawnParticles(world, enemy.x + enemy.w * 0.5 + enemy.facing * 24, enemy.y + 34, 6, {
      color: '#e6b84c',
      size: 5,
      speedMin: 90,
      speedMax: 210,
      kind: 'spark',
    });
    spawnFloatingText(world, enemy.x + enemy.w * 0.5, enemy.y - 8, 'ЩИТ!', '#e6b84c', 17);
    return false;
  }

  const finalDmg = enemy.isMiniBoss && enemy.state === 'stagger' ? Math.round(dmg * 1.2) : dmg;
  enemy.hp -= finalDmg;
  enemy.flashTimer = 0.14;
  const knockDir = fromX < enemy.x + enemy.w * 0.5 ? 1 : -1;

  if (enemy.isMiniBoss) {
    // Heavy brass mini-boss resists knockback unless staggered
    enemy.vx = knockDir * (isHeavy ? 135 : 65);
    if (enemy.state === 'stagger') {
      enemy.vy = Math.min(enemy.vy, -80);
    }
  } else if (enemy.kind === 'moth') {
    enemy.vx = knockDir * (isHeavy ? 250 : 165);
    enemy.vy = -85;
  } else {
    enemy.vx = knockDir * (isHeavy ? 280 : 170);
    enemy.vy = Math.min(enemy.vy, -130);
  }

  gainPlayerInk(world, isHeavy ? 15 : 10);
  addComboHit(world, 1);
  world.hitstopTimer = Math.max(world.hitstopTimer, isHeavy ? 0.065 : 0.04);
  addShake(world, isHeavy ? 7 : 4, 0.12);
  audio.playHit(isHeavy);

  spawnParticles(world, enemy.x + enemy.w * 0.5, enemy.y + enemy.h * 0.4, isHeavy ? 12 : 7, {
    color: '#1b1410',
    outline: '#f8ecd1',
    size: 6,
    speedMin: 100,
    speedMax: 290,
  });
  spawnFloatingText(
    world,
    enemy.x + enemy.w * 0.5,
    enemy.y - 12,
    `${finalDmg}`,
    isHeavy ? '#f6d573' : '#f8ecd1',
    isHeavy ? 22 : 18
  );

  if (enemy.hp <= 0) {
    enemy.dead = true;
    world.stats.enemiesDefeated += 1;

    if (enemy.kind === 'baron_trombone') {
      world.stats.miniBossDefeated = true;
      world.player.coins += 5;
      world.stats.coinsCollected += 5;
      audio.playBossFanfare();
      audio.playCoin();
      addShake(world, 12, 0.42);

      // Ensure Crimson Counter charm pickup is accessible/spawned!
      let crimsonPickup = world.pickups.find((pk) => pk.charmId === 'crimson_counter');
      if (!crimsonPickup) {
        crimsonPickup = {
          id: 'charm-crimson-counter',
          kind: 'charm',
          charmId: 'crimson_counter',
          x: 3560,
          y: FLOOR_Y - 56,
          collected: false,
          bobPhase: 0.4,
        };
        world.pickups.push(crimsonPickup);
      }
      if (!crimsonPickup.collected) {
        spawnParticles(world, crimsonPickup.x, crimsonPickup.y, 20, {
          kind: 'star',
          color: '#c9382b',
          outline: '#f6d573',
          size: 10,
          speedMin: 80,
          speedMax: 240,
          gravity: 80,
        });
      }

      spawnParticles(world, enemy.x + enemy.w * 0.5, enemy.y + enemy.h * 0.5, 28, {
        kind: 'star',
        color: '#f6d573',
        outline: '#1b1410',
        size: 11,
        speedMin: 110,
        speedMax: 360,
      });
      spawnFloatingText(world, enemy.x + enemy.w * 0.5, enemy.y - 30, '+5 МОНЕТ!', '#f6d573', 26);

      world.banner = {
        title: 'БАРОН ТРОМБОН ПОВЕРЖЕН!',
        subtitle: '+5 Монет • Забери амулет «Алый Контрапункт» впереди!',
        timer: 3.3,
        maxTimer: 3.3,
        accent: '#c9382b',
      };
    } else {
      spawnParticles(world, enemy.x + enemy.w * 0.5, enemy.y + enemy.h * 0.5, 18, {
        kind: 'star',
        color: '#f6d573',
        outline: '#1b1410',
        size: 9,
        speedMin: 90,
        speedMax: 310,
      });
      spawnFloatingText(world, enemy.x + enemy.w * 0.5, enemy.y - 24, 'БРАВО!', '#f6d573', 22);
    }
  }
  return true;
}

export function updateEnemies(world: WorldState, audio: CartoonAudio, dt: number): void {
  const p = world.player;
  const pCx = p.x + p.w * 0.5;
  const pCy = p.y + p.h * 0.5;
  const isExpert = world.difficulty === 'expert';
  const cadence = isExpert ? 0.76 : 1;

  for (const e of world.enemies) {
    if (e.dead) continue;
    e.animTime += dt;
    if (e.flashTimer > 0) e.flashTimer -= dt;
    e.stateTimer -= dt;

    const eCx = e.x + e.w * 0.5;
    const eCy = e.y + e.h * 0.5;
    const dx = pCx - eCx;
    const dy = pCy - eCy;
    const dist = Math.hypot(dx, dy);

    if (e.kind === 'moth') {
      // --- FLYING CELLULOID MOTH: Figure-8 hover, gentle swoop, pink flash_bulb! ---
      const figX = e.homeX + Math.sin(e.animTime * 1.45) * 110;
      const figY = e.homeY + Math.sin(e.animTime * 2.9) * 44;

      let targetX = figX;
      let targetY = figY;
      if (dist < 560 && e.state === 'idle') {
        // Gently swoop toward player while staying airborne
        const clampedPlayerX = Math.max(e.homeX - 240, Math.min(e.homeX + 240, pCx));
        const desiredHoverY = Math.max(115, Math.min(FLOOR_Y - 150, pCy - 115));
        targetX = figX * 0.55 + clampedPlayerX * 0.45;
        targetY = figY * 0.55 + desiredHoverY * 0.45;
      }

      const steerRate = e.state === 'windup' ? 1.5 : 3.4;
      e.x += ((targetX - e.w * 0.5) - e.x) * Math.min(1, dt * steerRate) + e.vx * dt;
      e.y += ((targetY - e.h * 0.5) - e.y) * Math.min(1, dt * steerRate) + e.vy * dt;
      e.vx *= Math.pow(0.06, dt);
      e.vy *= Math.pow(0.06, dt);
      e.y = Math.max(80, Math.min(FLOOR_Y - e.h - 24, e.y));

      if (dist < 620) {
        e.facing = dx >= 0 ? 1 : -1;
      }

      if (e.state === 'idle') {
        e.attackParryable = false;
        if (dist < 560 && e.stateTimer <= 0) {
          e.state = 'windup';
          e.stateTimer = 0.56 * cadence;
          e.attackParryable = true;
        }
      } else if (e.state === 'windup') {
        e.attackParryable = true;
        if (Math.random() < 0.35) {
          spawnParticles(world, eCx, eCy, 1, {
            kind: 'spark',
            color: '#ff4fa3',
            size: 5,
            speedMin: 30,
            speedMax: 110,
            gravity: 0,
            maxLife: 0.25,
          });
        }
        if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.stateTimer = 0.34;
          e.attackParryable = false;
          const baseAim = Math.atan2(pCy - eCy, pCx - eCx);
          const angles = isExpert ? [baseAim - 0.14, baseAim + 0.14] : [baseAim];
          const spd = isExpert ? 350 : 305;
          angles.forEach((ang, idx) => {
            world.projectiles.push({
              id: `flash-${enemyProjId++}`,
              x: eCx + Math.cos(ang) * 20,
              y: eCy + Math.sin(ang) * 20,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              radius: 16,
              owner: 'enemy',
              parryable: idx === 0,
              parried: false,
              kind: 'flash_bulb',
              dmg: 1,
              angle: ang,
              spin: 6,
              life: 3.1,
              maxLife: 3.1,
            });
          });
          // Small recoil upward
          e.vx = -Math.cos(baseAim) * 95;
          e.vy = -85;
          audio.playSlash(1);
        }
      } else if (e.state === 'attack') {
        if (e.stateTimer <= 0) {
          e.state = 'idle';
          e.stateTimer = 1.65 * cadence;
        }
      }

      if (rectsOverlap(p, e)) {
        damagePlayer(world, audio, 1, eCx);
      }
      continue;
    }

    // Grounded enemies: Gravity & floor
    e.vy += 1450 * dt;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.y + e.h >= FLOOR_Y) {
      e.y = FLOOR_Y - e.h;
      e.vy = 0;
      e.vx *= Math.pow(0.05, dt);
    }

    // Keep near home patrol range
    const patrolRange = e.isMiniBoss ? 340 : 290;
    if (Math.abs(e.x - e.homeX) > patrolRange) {
      e.x = e.homeX + Math.sign(e.x - e.homeX) * patrolRange;
      e.vx = Math.sign(e.homeX - e.x) * 100;
    }

    if (e.kind === 'hopper') {
      // Ink Blob Hopper: bounces & spits pink parryable bubbles!
      if (dist < 560) {
        e.facing = dx >= 0 ? 1 : -1;
      }
      if (e.state === 'idle' && e.stateTimer <= 0 && dist < 560) {
        e.state = 'windup';
        e.stateTimer = 0.42 * cadence;
      } else if (e.state === 'windup' && e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.72 * cadence;
        // Hop & spit pink bubble (+1 extra bubble on Expert)
        e.vy = -490;
        e.vx = e.facing * (isExpert ? 205 : 175);
        const volleys = isExpert ? [0, 1] : [0];
        volleys.forEach((idx) => {
          world.projectiles.push({
            id: `bubble-${enemyProjId++}`,
            x: eCx + e.facing * 20,
            y: e.y + 14,
            vx: e.facing * (idx === 0 ? 270 : 350),
            vy: idx === 0 ? -220 : -310,
            radius: 17,
            owner: 'enemy',
            parryable: idx === 0,
            parried: false,
            kind: 'bubble',
            dmg: 1,
            angle: 0,
            spin: 4,
            life: 3.4,
            maxLife: 3.4,
            gravity: 540,
            bounceFloor: FLOOR_Y - 17,
          });
        });
      } else if (e.state === 'attack' && e.stateTimer <= 0) {
        e.state = 'idle';
        e.stateTimer = 1.25 * cadence;
      }
    } else if (e.kind === 'metronome') {
      // Brass Metronome Knight: shields front, telegraphs pink-parryable halberd swing!
      if (e.state === 'stagger') {
        e.shieldFront = false;
        e.attackParryable = false;
        if (e.stateTimer <= 0) {
          e.state = 'idle';
          e.stateTimer = 0.9 * cadence;
          e.shieldFront = true;
        }
      } else if (e.state === 'idle') {
        e.shieldFront = true;
        e.attackParryable = false;
        if (dist < 430) {
          e.facing = dx >= 0 ? 1 : -1;
          if (Math.abs(dx) > 95) {
            e.vx = e.facing * (isExpert ? 138 : 115);
          } else if (e.stateTimer <= 0) {
            e.state = 'windup';
            e.stateTimer = 0.52 * cadence;
            e.vx = 0;
            e.attackParryable = true;
          }
        }
      } else if (e.state === 'windup') {
        e.attackParryable = true;
        e.shieldFront = false;
        // Player can parry the telegraphed pink swing!
        if (p.parryActiveTimer > 0 && dist < 125) {
          e.state = 'stagger';
          e.stateTimer = 1.85;
          e.attackParryable = false;
          e.shieldFront = false;
          e.vx = -e.facing * 220;
          triggerParrySuccess(world, audio, eCx + e.facing * 26, eCy - 8, 'КОНТР-ПАРИР!');
          damageEnemy(world, audio, e, 24, pCx, true, true);
          continue;
        }
        if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.stateTimer = 0.24;
          e.vx = e.facing * (isExpert ? 360 : 310);
          e.attackParryable = true;
          audio.playSlash(2);
        }
      } else if (e.state === 'attack') {
        const swingBox = {
          x: e.facing === 1 ? e.x + e.w - 6 : e.x - 58,
          y: e.y + 8,
          w: 64,
          h: 56,
        };
        if (p.parryActiveTimer > 0 && rectsOverlap(p, swingBox)) {
          e.state = 'stagger';
          e.stateTimer = 1.85;
          e.attackParryable = false;
          e.shieldFront = false;
          triggerParrySuccess(world, audio, eCx + e.facing * 30, eCy, 'КОНТР-ПАРИР!');
          damageEnemy(world, audio, e, 26, pCx, true, true);
          continue;
        } else if (rectsOverlap(p, swingBox)) {
          damagePlayer(world, audio, 1, eCx);
        }
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = 0.55 * cadence;
          e.attackParryable = false;
        }
      } else if (e.state === 'recover') {
        e.shieldFront = false;
        if (e.stateTimer <= 0) {
          e.state = 'idle';
          e.stateTimer = 0.85 * cadence;
          e.shieldFront = true;
        }
      }
    } else if (e.kind === 'baron_trombone') {
      // --- MINI-BOSS: BARON TROMBONE ---
      const pattern = baronAttackPattern.get(e) ?? 'lunge';

      if (e.state === 'stagger') {
        e.attackParryable = false;
        if (Math.random() < 0.22) {
          spawnParticles(world, eCx, e.y + 10, 1, {
            kind: 'star',
            color: '#ff7ec0',
            outline: '#1b1410',
            size: 8,
            speedMin: 40,
            speedMax: 120,
            gravity: 40,
            maxLife: 0.4,
          });
        }
        if (e.stateTimer <= 0) {
          e.state = 'idle';
          e.stateTimer = 0.85 * cadence;
        }
      } else if (e.state === 'idle') {
        e.attackParryable = false;
        if (dist < 680) {
          e.facing = dx >= 0 ? 1 : -1;
          // Stride pompously toward player if far
          if (Math.abs(dx) > 195) {
            e.vx = e.facing * (isExpert ? 145 : 118);
          }
          if (e.stateTimer <= 0) {
            // Alternate between Telescoping Slide Lunge and Jazz Trombone Blast
            const nextPat: 'lunge' | 'blast' =
              pattern === 'lunge' ? 'blast' : 'lunge';
            baronAttackPattern.set(e, nextPat);
            e.state = 'windup';
            e.vx = 0;
            if (nextPat === 'lunge') {
              e.stateTimer = 0.58 * cadence;
              e.attackParryable = true;
            } else {
              e.stateTimer = 0.56 * cadence;
              e.attackParryable = false;
            }
          }
        }
      } else if (e.state === 'windup') {
        if (pattern === 'lunge') {
          e.attackParryable = true;
          // Player can parry the pink-telegraphed slide lunge to stagger Baron!
          if (p.parryActiveTimer > 0 && dist < 155) {
            e.state = 'stagger';
            e.stateTimer = 1.95;
            e.attackParryable = false;
            e.parryCount = (e.parryCount ?? 0) + 1;
            e.vx = -e.facing * 240;
            triggerParrySuccess(world, audio, eCx + e.facing * 40, eCy - 10, 'СБИТ ТРОМБОН!');
            audio.playBossStagger();
            damageEnemy(world, audio, e, 28, pCx, true, true);
            continue;
          }
          if (e.stateTimer <= 0) {
            e.state = 'attack';
            e.stateTimer = 0.36;
            e.vx = e.facing * (isExpert ? 560 : 475);
            e.attackParryable = true;
            audio.playDash();
            spawnParticles(world, eCx - e.facing * 24, FLOOR_Y - 10, 8, {
              kind: 'dust',
              color: '#f2dfba',
              size: 7,
              speedMin: 60,
              speedMax: 180,
              gravity: 100,
            });
          }
        } else {
          // Jazz Trombone Blast windup — golden brass sparks gather at bell
          e.attackParryable = false;
          if (Math.random() < 0.35) {
            spawnParticles(world, eCx + e.facing * 42, eCy - 8, 1, {
              kind: 'spark',
              color: '#e0a938',
              size: 6,
              speedMin: 40,
              speedMax: 130,
              gravity: 20,
              maxLife: 0.25,
            });
          }
          if (e.stateTimer <= 0) {
            e.state = 'attack';
            e.stateTimer = 0.42;
            audio.playTromboneBlast();
            addShake(world, 7, 0.2);

            const baseAim = Math.atan2(pCy - (eCy - 8), pCx - (eCx + e.facing * 42));
            const spread = isExpert ? [-0.3, -0.1, 0.1, 0.3] : [-0.24, 0, 0.24];
            const pinkIdx = 1; // Middle wave is pink parryable!
            const spd = isExpert ? 405 : 355;

            spread.forEach((offset, idx) => {
              const ang = baseAim + offset;
              const isPink = idx === pinkIdx;
              world.projectiles.push({
                id: `trombone-${enemyProjId++}`,
                x: eCx + e.facing * 44,
                y: eCy - 8,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                radius: isPink ? 22 : 18,
                owner: 'enemy',
                parryable: isPink,
                parried: false,
                kind: 'trombone_blast',
                dmg: 1,
                angle: ang,
                spin: 0,
                life: 2.9,
                maxLife: 2.9,
              });
            });

            // Recoil slide back
            e.vx = -e.facing * 140;
          }
        }
      } else if (e.state === 'attack') {
        if (pattern === 'lunge') {
          const lungeBox = {
            x: e.facing === 1 ? e.x + e.w - 8 : e.x - 82,
            y: e.y + 16,
            w: 88,
            h: 64,
          };
          if (p.parryActiveTimer > 0 && rectsOverlap(p, lungeBox)) {
            e.state = 'stagger';
            e.stateTimer = 1.95;
            e.attackParryable = false;
            e.parryCount = (e.parryCount ?? 0) + 1;
            e.vx = -e.facing * 240;
            triggerParrySuccess(world, audio, eCx + e.facing * 44, eCy - 8, 'СБИТ ТРОМБОН!');
            audio.playBossStagger();
            damageEnemy(world, audio, e, 30, pCx, true, true);
            continue;
          } else if (rectsOverlap(p, lungeBox)) {
            damagePlayer(world, audio, 1, eCx);
          }
        }
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = (pattern === 'lunge' ? 0.68 : 0.74) * cadence;
          e.attackParryable = false;
        }
      } else if (e.state === 'recover') {
        e.attackParryable = false;
        if (e.stateTimer <= 0) {
          e.state = 'idle';
          e.stateTimer = 0.82 * cadence;
        }
      }
    }

    // Contact damage (disabled when staggered so player can combo safely)
    if (rectsOverlap(p, e) && e.state !== 'stagger') {
      damagePlayer(world, audio, 1, eCx);
    }
  }
}
