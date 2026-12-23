import catacombsBackdropUrl from '../assets/catacombs_backdrop.jpg';
import stageBackdropUrl from '../assets/stage_backdrop.jpg';
import workshopBackdropUrl from '../assets/workshop_backdrop.jpg';
import { CHARM_DEFS } from './storage';
import { BossState, CharmId, Enemy, Platform, Projectile, SlashHitbox, WorldState, ZoneId } from './types';

const VIEW_W = 1280;
const VIEW_H = 720;
const FLOOR_Y = 610;
const CATACOMBS_START_X = 2560;
const STAGE_START_X = 3840;

const INK = '#1b1410';
const CREAM = '#f7ebd2';
const GOLD = '#e0a938';
const GOLD_BRIGHT = '#f6d573';
const BRASS_DARK = '#8f5d1e';
const CRIMSON = '#c9382b';
const PINK = '#ff4fa3';

const CHARM_COLORS: Record<CharmId, string> = {
  rubber_boots: CHARM_DEFS.rubber_boots.color,
  golden_reel: CHARM_DEFS.golden_reel.color,
  crimson_counter: CHARM_DEFS.crimson_counter.color,
};

export class CartoonRenderer {
  private workshopImg = new Image();
  private catacombsImg = new Image();
  private stageImg = new Image();
  private workshopReady = false;
  private catacombsReady = false;
  private stageReady = false;

  // Pre-baked 128x128 celluloid grain tile & cached CanvasPattern
  private grainCanvas: HTMLCanvasElement | null = null;
  private grainPattern: CanvasPattern | null = null;
  private grainPatternCtx: CanvasRenderingContext2D | null = null;

  constructor() {
    this.workshopImg.onload = () => {
      this.workshopReady = true;
    };
    this.catacombsImg.onload = () => {
      this.catacombsReady = true;
    };
    this.stageImg.onload = () => {
      this.stageReady = true;
    };
    this.workshopImg.src = workshopBackdropUrl;
    this.catacombsImg.src = catacombsBackdropUrl;
    this.stageImg.src = stageBackdropUrl;

    this.initFilmGrain();
  }

  private initFilmGrain(): void {
    if (typeof document === 'undefined') return;
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const gctx = canvas.getContext('2d');
    if (!gctx) return;

    const img = gctx.createImageData(size, size);
    const data = img.data;
    // Deterministic warm-sepia monochrome celluloid grain
    let seed = 133791;
    for (let i = 0; i < data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const v = (seed >>> 24) & 0xff;
      data[i] = v;
      data[i + 1] = Math.round(v * 0.94);
      data[i + 2] = Math.round(v * 0.84);
      data[i + 3] = 255;
    }
    gctx.putImageData(img, 0, 0);
    this.grainCanvas = canvas;
  }

  // Organic 12fps 1930s hand-drawn line boil offset
  private boil(time: number, seed: number, amp = 1.4): number {
    const frame = Math.floor(time * 12);
    return Math.sin(frame * 12.9898 + seed * 78.233) * amp;
  }

  private smoothstep(t: number): number {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  }

  public render(ctx: CanvasRenderingContext2D, world: WorldState): void {
    ctx.save();

    // Screen shake transform
    let sx = 0;
    let sy = 0;
    if (world.shakeTimer > 0 && world.shakeIntensity > 0) {
      sx = (Math.random() - 0.5) * 2 * world.shakeIntensity;
      sy = (Math.random() - 0.5) * 2 * world.shakeIntensity;
    }

    // 1. Seamless 3-Biome Hand-Painted Watercolor/Gouache Backdrops with Parallax
    this.drawBackdrops(ctx, world);

    // 2. World-space rendering
    ctx.save();
    ctx.translate(-Math.round(world.cameraX) + sx, -Math.round(world.cameraY) + sy);

    // Diegetic chalk studio hints painted onto the wall
    this.drawChalkHints(ctx, world);

    // Platforms, ink vat, breakable secret wall, elevators, reel platforms, curtain gate
    for (const plat of world.platforms) {
      this.drawPlatform(ctx, world, plat);
    }

    // Floating pink parry rings
    this.drawParryRings(ctx, world);

    // Pickups, Coins, Charms & Animator's Bench
    this.drawPickups(ctx, world);

    // Boss spotlight & stage-level hazards behind/around entities
    if (world.boss.active) {
      this.drawBossStageEffects(ctx, world, world.boss);
    }

    // Enemies (Hopper, Metronome, Celluloid Moth, Mini-Boss Baron Trombone)
    for (const e of world.enemies) {
      if (!e.dead) this.drawEnemy(ctx, world, e);
    }

    // Boss Maestro Reelton
    if (world.boss.active) {
      this.drawBoss(ctx, world, world.boss);
    }

    // Player — Nib the Ink-Drop Adventurer!
    this.drawPlayer(ctx, world);

    // Brush-stroke Melee Slashes
    for (const slash of world.slashes) {
      this.drawSlash(ctx, slash);
    }

    // Projectiles
    for (const pr of world.projectiles) {
      this.drawProjectile(ctx, world, pr);
    }

    // Particles & floating comic text
    this.drawParticles(ctx, world);

    ctx.restore();

    // 3. Screen-Space 1930s Vintage HUD, Boss/Mini-Boss Health Bars & 4-Room Mini-Map
    if (world.screen === 'playing') {
      this.drawHUD(ctx, world);
      this.drawMiniMap(ctx, world);
    }

    // 4. Vintage Silent-Film Banner Card
    if (world.banner) {
      this.drawBannerCard(ctx, world);
    }

    // 5. Pre-Baked 12fps Celluloid Film Grain, Scratches, Parry Flash, Low-HP Vignette & Projector Frame
    this.drawVintageFilmOverlay(ctx, world);

    // 6. Classic Looney-Tunes / Cuphead Circle Iris Wipe
    if (world.irisRadius < 1420) {
      this.drawIrisMask(ctx, world);
    }

    ctx.restore();
  }

  private drawTiledBackdrop(ctx: CanvasRenderingContext2D, img: HTMLImageElement, scrollX: number): void {
    const offset = ((scrollX % VIEW_W) + VIEW_W) % VIEW_W;
    ctx.drawImage(img, offset - VIEW_W, 0, VIEW_W, VIEW_H);
    ctx.drawImage(img, offset, 0, VIEW_W, VIEW_H);
  }

  private drawBackdrops(ctx: CanvasRenderingContext2D, world: WorldState): void {
    // Seamless crossfade weights across all 3 hand-painted biomes:
    // Workshop & Catwalk (< 2560) -> Jazz Catacombs (2560..3840) -> Grand Velvet Stage (>= 3840)
    const catacombsT = this.smoothstep((world.cameraX - (CATACOMBS_START_X - 480)) / 520);
    const stageT = this.smoothstep((world.cameraX - (STAGE_START_X - 480)) / 520);
    const workshopAlpha = 1 - catacombsT;
    const catacombsAlpha = catacombsT * (1 - stageT);
    const stageAlpha = stageT;

    // Warm archival sepia base fill
    ctx.fillStyle = '#201611';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // 1. Workshop & Catwalk watercolor backdrop
    if (workshopAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = workshopAlpha;
      if (this.workshopReady) {
        this.drawTiledBackdrop(ctx, this.workshopImg, -world.cameraX * 0.28);
      } else {
        ctx.fillStyle = '#332419';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }
      // Warm sepia atmospheric dim so foreground silhouettes pop cleanly
      ctx.fillStyle = 'rgba(26, 18, 12, 0.25)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      // Diagonal drafting-lamp sunlight shafts
      const shaftDrift = Math.sin(world.time * 0.45) * 28;
      for (let i = 0; i < 3; i++) {
        const bx = 210 + i * 410 + shaftDrift - ((world.cameraX * 0.14) % 410);
        const beamGrad = ctx.createLinearGradient(bx, 0, bx + 120, VIEW_H * 0.85);
        beamGrad.addColorStop(0, 'rgba(255, 224, 148, 0.13)');
        beamGrad.addColorStop(1, 'rgba(255, 224, 148, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(bx - 42, 0);
        ctx.lineTo(bx + 54, 0);
        ctx.lineTo(bx + 210, VIEW_H);
        ctx.lineTo(bx + 70, VIEW_H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Jazz Catacombs gouache backdrop
    if (catacombsAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = catacombsAlpha;
      if (this.catacombsReady) {
        this.drawTiledBackdrop(ctx, this.catacombsImg, -(world.cameraX - CATACOMBS_START_X) * 0.24);
      } else {
        ctx.fillStyle = '#1b1d2b';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }
      // Moody subterranean indigo-brass jazz club wash
      ctx.fillStyle = 'rgba(18, 16, 28, 0.28)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      // Pulsing warm brass-amber & rose speakeasy lantern glows
      for (let i = 0; i < 3; i++) {
        const lx = ((260 + i * 390 - (world.cameraX - CATACOMBS_START_X) * 0.18) % (VIEW_W + 220) + (VIEW_W + 220)) % (VIEW_W + 220) - 110;
        const pulse = 0.85 + Math.sin(world.time * 2.2 + i * 1.9) * 0.15;
        const glow = ctx.createRadialGradient(lx, 175, 10, lx, 220, 220);
        glow.addColorStop(0, i === 1 ? `rgba(255, 118, 176, ${0.14 * pulse})` : `rgba(240, 178, 72, ${0.16 * pulse})`);
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lx, 220, 220, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Grand Velvet Stage backdrop
    if (stageAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = stageAlpha;
      if (this.stageReady) {
        const stageOffset = Math.max(-28, Math.min(28, (STAGE_START_X - world.cameraX) * 0.12));
        ctx.drawImage(this.stageImg, stageOffset - 32, 0, VIEW_W + 64, VIEW_H);
      } else {
        ctx.fillStyle = '#311417';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }

      // Crossing vintage theater stage spotlights
      const swayL = Math.sin(world.time * 0.9) * 140;
      const swayR = Math.cos(world.time * 0.8) * 140;
      const drawStageBeam = (topX: number, botX: number, tint: string) => {
        const g = ctx.createLinearGradient(topX, 0, botX, FLOOR_Y);
        g.addColorStop(0, tint);
        g.addColorStop(1, 'rgba(255, 225, 150, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(topX - 24, 0);
        ctx.lineTo(topX + 24, 0);
        ctx.lineTo(botX + 125, FLOOR_Y);
        ctx.lineTo(botX - 125, FLOOR_Y);
        ctx.closePath();
        ctx.fill();
      };
      drawStageBeam(180, 440 + swayL, 'rgba(255, 232, 168, 0.12)');
      drawStageBeam(VIEW_W - 180, VIEW_W - 440 + swayR, 'rgba(255, 200, 160, 0.11)');

      // Phase 2/3 dramatic crimson theater wash!
      if (world.boss.engaged && world.boss.phase >= 2) {
        ctx.fillStyle =
          world.boss.phase === 3
            ? `rgba(145, 22, 34, ${0.24 + Math.sin(world.time * 7) * 0.06})`
            : 'rgba(130, 32, 24, 0.17)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      } else {
        ctx.fillStyle = 'rgba(22, 14, 10, 0.19)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }
      ctx.restore();
    }

    // 4. Animated floating golden dust motes & musical dust motes across studio light shafts
    ctx.save();
    for (let i = 0; i < 20; i++) {
      const mx = ((i * 173 + world.time * (13 + (i % 5) * 4) - world.cameraX * 0.45) % VIEW_W + VIEW_W) % VIEW_W;
      const my =
        ((i * 97 - world.time * (5 + (i % 3) * 3) + Math.sin(world.time * 1.3 + i) * 24) % (VIEW_H - 110) +
          (VIEW_H - 110)) %
        (VIEW_H - 110);
      const twinkle = 0.24 + 0.22 * Math.sin(world.time * 2.5 + i * 1.7);
      const r = 1.4 + (i % 3) * 0.9;
      ctx.fillStyle =
        catacombsAlpha > 0.5 && i % 3 === 0
          ? `rgba(255, 164, 210, ${twinkle})`
          : `rgba(255, 236, 186, ${twinkle})`;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle drifting musical notes in the background air
    ctx.font = '700 15px "Georgia", serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < 6; i++) {
      const nx =
        ((i * 239 + world.time * (16 + (i % 3) * 5) - world.cameraX * 0.35) % (VIEW_W + 40) + (VIEW_W + 40)) %
          (VIEW_W + 40) -
        20;
      const ny =
        ((i * 131 - world.time * (11 + (i % 2) * 4)) % (VIEW_H - 160) + (VIEW_H - 160)) % (VIEW_H - 160) + 40;
      const driftY = Math.sin(world.time * 1.8 + i * 2.1) * 14;
      const alpha = 0.13 + 0.08 * Math.sin(world.time * 2.2 + i);
      ctx.fillStyle =
        stageAlpha > 0.5
          ? `rgba(255, 214, 150, ${alpha})`
          : catacombsAlpha > 0.5
            ? `rgba(255, 152, 204, ${alpha + 0.05})`
            : `rgba(247, 235, 210, ${alpha})`;
      ctx.fillText(i % 2 === 0 ? '♪' : '♫', nx, ny + driftY);
    }
    ctx.restore();
  }

  private drawChalkHints(ctx: CanvasRenderingContext2D, world: WorldState): void {
    ctx.save();
    ctx.textAlign = 'center';
    for (const h of world.hints) {
      if (h.x < world.cameraX - 240 || h.x > world.cameraX + VIEW_W + 240) continue;
      ctx.font = '600 12px system-ui, sans-serif';
      const subW = ctx.measureText(h.sub).width;
      const bw = Math.max(300, Math.ceil(subW) + 36);
      const bh = 60;
      ctx.fillStyle = 'rgba(27, 20, 16, 0.8)';
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2.5;
      this.roundRect(ctx, h.x - bw * 0.5, h.y - 26, bw, bh, 12);
      ctx.fill();
      ctx.stroke();

      ctx.font = '900 16px "Georgia", serif';
      ctx.fillStyle = GOLD;
      ctx.fillText(h.title, h.x, h.y - 3);

      ctx.font = '600 12px system-ui, sans-serif';
      ctx.fillStyle = CREAM;
      ctx.fillText(h.sub, h.x, h.y + 19);
    }
    ctx.restore();
  }

  private drawPlatform(ctx: CanvasRenderingContext2D, world: WorldState, plat: Platform): void {
    if (plat.x + plat.w < world.cameraX - 80 || plat.x > world.cameraX + VIEW_W + 80) return;
    if (plat.kind === 'boss_reel' && !plat.active) return;
    if (plat.kind === 'curtain_gate' && !plat.active) return;
    if (plat.kind === 'breakable' && (plat.hp ?? 0) <= 0) return;
    if (plat.id.startsWith('bound-') || plat.id === 'ceiling') return;

    ctx.save();
    const b = this.boil(world.time, plat.x * 0.01, 0.8);

    if (plat.kind === 'solid') {
      // Warm hand-inked studio stage / wooden floorboard
      const grad = ctx.createLinearGradient(0, plat.y, 0, plat.y + plat.h);
      grad.addColorStop(0, '#8a5d3b');
      grad.addColorStop(0.2, '#5e3c24');
      grad.addColorStop(1, '#26170f');
      ctx.fillStyle = grad;
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

      // Top highlight plank rim
      ctx.fillStyle = '#c2925d';
      ctx.fillRect(plat.x, plat.y, plat.w, 8);

      // Plank seams
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.strokeRect(plat.x, plat.y + b * 0.3, plat.w, plat.h);
      ctx.lineWidth = 2;
      for (let px = plat.x + 64; px < plat.x + plat.w; px += 64) {
        ctx.beginPath();
        ctx.moveTo(px, plat.y);
        ctx.lineTo(px, plat.y + 38);
        ctx.stroke();
      }
    } else if (plat.kind === 'oneway') {
      // Vintage animator's wooden drafting ledge with brass brackets
      ctx.fillStyle = '#b47d47';
      this.roundRect(ctx, plat.x, plat.y + b * 0.4, plat.w, plat.h, 7);
      ctx.fill();
      ctx.fillStyle = '#e2b678';
      ctx.fillRect(plat.x + 5, plat.y + 3, plat.w - 10, 5);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      this.roundRect(ctx, plat.x, plat.y + b * 0.4, plat.w, plat.h, 7);
      ctx.stroke();

      // Brass rivets
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(plat.x + 14, plat.y + plat.h * 0.5, 3.5, 0, Math.PI * 2);
      ctx.arc(plat.x + plat.w - 14, plat.y + plat.h * 0.5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (plat.kind === 'elevator') {
      // Antique brass & 35mm filmstrip lift carriage with hanging guide chains!
      const leftChainX = plat.x + 14;
      const rightChainX = plat.x + plat.w - 14;

      // Hanging guide chains extending to ceiling
      [leftChainX, rightChainX].forEach((cx) => {
        // Dark chain shadow line
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx, 0);
        ctx.lineTo(cx, plat.y - 4);
        ctx.stroke();

        // Interlocking antique brass links
        for (let cy = plat.y - 10; cy >= -8; cy -= 12) {
          ctx.fillStyle = (Math.floor(cy / 12) & 1) === 0 ? GOLD : '#b37b2c';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 4, 6.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Brass pulley bracket atop lift carriage
        ctx.fillStyle = BRASS_DARK;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        this.roundRect(ctx, cx - 9, plat.y - 13, 18, 13, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = GOLD_BRIGHT;
        ctx.beginPath();
        ctx.arc(cx, plat.y - 7, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Lift carriage deck (antique brass molding + 35mm filmstrip core)
      const liftGrad = ctx.createLinearGradient(0, plat.y, 0, plat.y + plat.h);
      liftGrad.addColorStop(0, GOLD_BRIGHT);
      liftGrad.addColorStop(0.26, GOLD);
      liftGrad.addColorStop(0.75, '#7a4f1b');
      liftGrad.addColorStop(1, '#422912');
      ctx.fillStyle = liftGrad;
      this.roundRect(ctx, plat.x, plat.y + b * 0.25, plat.w, plat.h, 6);
      ctx.fill();

      // Dark 35mm filmstrip center band with glowing sprocket holes
      const bandY = plat.y + 5;
      const bandH = Math.max(8, plat.h - 10);
      ctx.fillStyle = '#251a14';
      ctx.fillRect(plat.x + 8, bandY, plat.w - 16, bandH);

      ctx.fillStyle = CREAM;
      for (let sx = plat.x + 16; sx < plat.x + plat.w - 22; sx += 22) {
        ctx.fillRect(sx, bandY + 2, 10, Math.max(4, bandH - 4));
      }

      // Bold outer ink frame & brass corner rivets
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      this.roundRect(ctx, plat.x, plat.y + b * 0.25, plat.w, plat.h, 6);
      ctx.stroke();

      // Decorative Art-Deco bottom brass arch
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.moveTo(plat.x + 18, plat.y + plat.h);
      ctx.lineTo(plat.x + plat.w - 18, plat.y + plat.h);
      ctx.lineTo(plat.x + plat.w - 30, plat.y + plat.h + 8);
      ctx.lineTo(plat.x + 30, plat.y + plat.h + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (plat.kind === 'wall') {
      // Vertical 35mm filmstrip / wooden proscenium pillar (wall-jumpable!)
      ctx.fillStyle = '#3c2a1e';
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
      // Sprocket holes along wall to visually signal wall-jumpability!
      ctx.fillStyle = '#e5c687';
      for (let sy = plat.y + 14; sy < plat.y + plat.h - 14; sy += 26) {
        ctx.fillRect(plat.x + 6, sy, plat.w - 12, 10);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(plat.x + 6, sy, plat.w - 12, 10);
      }
    } else if (plat.kind === 'breakable') {
      // Cracked parchment/sketch secret wall
      ctx.fillStyle = '#d6be92';
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
      // Bold cartoon crack lines
      ctx.beginPath();
      ctx.moveTo(plat.x + 4, plat.y + 20);
      ctx.lineTo(plat.x + plat.w - 5, plat.y + 42);
      ctx.lineTo(plat.x + 6, plat.y + 72);
      ctx.lineTo(plat.x + plat.w - 4, plat.y + 95);
      ctx.stroke();
    } else if (plat.kind === 'hazard') {
      // Bubbling black ink vat!
      ctx.fillStyle = '#120d0b';
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
      ctx.strokeStyle = '#6c4d3c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let ix = plat.x; ix <= plat.x + plat.w; ix += 18) {
        const wy = plat.y + Math.sin(world.time * 5 + ix * 0.04) * 5;
        if (ix === plat.x) ctx.moveTo(ix, wy);
        else ctx.lineTo(ix, wy);
      }
      ctx.stroke();
    } else if (plat.kind === 'boss_reel') {
      // Floating golden brass film-reel platform!
      ctx.fillStyle = GOLD;
      this.roundRect(ctx, plat.x, plat.y, plat.w, plat.h, 10);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      this.roundRect(ctx, plat.x, plat.y, plat.w, plat.h, 10);
      ctx.stroke();

      // Spinning mini film reels underneath each edge
      [plat.x + 24, plat.x + plat.w - 24].forEach((rx) => {
        ctx.save();
        ctx.translate(rx, plat.y + plat.h + 8);
        ctx.rotate(world.time * 4);
        ctx.fillStyle = '#b47c2c';
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    } else if (plat.kind === 'curtain_gate') {
      // Crimson velvet stage curtain barrier
      ctx.fillStyle = '#8e1c1a';
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
      ctx.fillStyle = GOLD;
      ctx.fillRect(plat.x, plat.y + plat.h - 24, plat.w, 12);
    }

    ctx.restore();
  }

  private drawParryRings(ctx: CanvasRenderingContext2D, world: WorldState): void {
    for (const r of world.parryRings) {
      const ry = r.y + Math.sin(world.time * 3 + r.bobPhase) * 6;
      const ready = r.cooldown <= 0;
      ctx.save();
      ctx.translate(r.x, ry);
      ctx.rotate(world.time * (ready ? 2.4 : 0.4));

      if (ready) {
        // Pink glow aura
        const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, r.radius + 16);
        grad.addColorStop(0, 'rgba(255, 79, 163, 0.55)');
        grad.addColorStop(1, 'rgba(255, 79, 163, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r.radius + 16, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = INK;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(0, 0, r.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = ready ? PINK : '#75665d';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, r.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Inner star glint
      if (ready) {
        this.drawStar(ctx, 0, 0, 4, 11, 4, '#fff2fa', INK);
      }
      ctx.restore();
    }
  }

  private drawPickups(ctx: CanvasRenderingContext2D, world: WorldState): void {
    const pCx = world.player.x + world.player.w * 0.5;
    for (const item of world.pickups) {
      if (item.collected) continue;
      if (item.x < world.cameraX - 160 || item.x > world.cameraX + VIEW_W + 160) continue;
      ctx.save();

      if (item.kind === 'bench') {
        // Cozy vintage Animator's Bench + warm glowing desk lamp (Hollow Knight checkpoint!)
        const bx = item.x;
        const by = item.y;
        const lampFlicker = 0.92 + Math.sin(world.time * 7.5 + item.bobPhase) * 0.08;
        // Warm glow cone
        const glow = ctx.createRadialGradient(bx + 36, by - 78, 6, bx + 20, by - 36, 118);
        glow.addColorStop(0, `rgba(255, 224, 128, ${0.48 * lampFlicker})`);
        glow.addColorStop(1, 'rgba(255, 220, 120, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx + 20, by - 40, 118, 0, Math.PI * 2);
        ctx.fill();

        // Lamp post
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(bx + 42, by);
        ctx.lineTo(bx + 42, by - 82);
        ctx.lineTo(bx + 24, by - 88);
        ctx.stroke();
        ctx.fillStyle = GOLD;
        ctx.beginPath();
        ctx.arc(bx + 20, by - 84, 12, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
        // Warm glowing bulb underside
        ctx.fillStyle = '#fff5cc';
        ctx.beginPath();
        ctx.arc(bx + 20, by - 82, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Wooden bench
        ctx.fillStyle = '#995f32';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        this.roundRect(ctx, bx - 38, by - 26, 76, 12, 4);
        ctx.fill();
        ctx.stroke();
        this.roundRect(ctx, bx - 36, by - 46, 72, 14, 4);
        ctx.fill();
        ctx.stroke();
        // Legs
        ctx.fillStyle = INK;
        ctx.fillRect(bx - 32, by - 14, 7, 14);
        ctx.fillRect(bx + 25, by - 14, 7, 14);

        // Floating golden speech/chalk badge "АМУЛЕТЫ / ОТДЫХ" when player is near bench!
        if (world.player.nearBench && Math.abs(pCx - bx) < 180) {
          const badgeY = by - 118 + Math.sin(world.time * 4.5) * 4;
          const bw = 196;
          const bh = 32;
          ctx.save();
          // Speech bubble shadow glow
          ctx.fillStyle = 'rgba(246, 213, 115, 0.24)';
          this.roundRect(ctx, bx - bw * 0.5 - 4, badgeY - bh * 0.5 - 4, bw + 8, bh + 8, 13);
          ctx.fill();

          // Vintage dark chalkboard pill with ornate golden frame
          ctx.fillStyle = 'rgba(27, 20, 16, 0.94)';
          ctx.strokeStyle = GOLD_BRIGHT;
          ctx.lineWidth = 2.8;
          this.roundRect(ctx, bx - bw * 0.5, badgeY - bh * 0.5, bw, bh, 10);
          ctx.fill();
          ctx.stroke();

          // Speech bubble pointer triangle
          ctx.beginPath();
          ctx.moveTo(bx - 8, badgeY + bh * 0.5 - 1);
          ctx.lineTo(bx, badgeY + bh * 0.5 + 9);
          ctx.lineTo(bx + 8, badgeY + bh * 0.5 - 1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Crisp golden chalk label
          ctx.font = '900 12px "Georgia", serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = GOLD_BRIGHT;
          ctx.fillText('✦ АМУЛЕТЫ / ОТДЫХ ✦', bx, badgeY + 4.5);
          ctx.restore();
        }
      } else if (item.kind === 'coin') {
        // Spinning gleaming 1930s golden film-reel token with star glint!
        const bobY = item.y + Math.sin(world.time * 4.4 + item.bobPhase) * 6;
        const spin = Math.cos(world.time * 4.8 + item.bobPhase);
        const scaleX = Math.max(0.22, Math.abs(spin));
        ctx.translate(item.x, bobY);

        // Soft golden radiance
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 26);
        grad.addColorStop(0, 'rgba(246, 213, 115, 0.52)');
        grad.addColorStop(1, 'rgba(246, 213, 115, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fill();

        // 3D coin thickness rim
        ctx.save();
        ctx.scale(scaleX, 1);
        ctx.fillStyle = BRASS_DARK;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(spin >= 0 ? -2.5 : 2.5, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Gleaming golden face
        const faceGrad = ctx.createLinearGradient(-12, -14, 12, 14);
        faceGrad.addColorStop(0, '#fff2b2');
        faceGrad.addColorStop(0.5, GOLD);
        faceGrad.addColorStop(1, '#b5771e');
        ctx.fillStyle = faceGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Film-reel cutout holes & hub
        ctx.fillStyle = '#3b2410';
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + world.time * 1.2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 6.5, Math.sin(a) * 6.5, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = CREAM;
        ctx.beginPath();
        ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Star glint twinkling on upper-right rim
        const glint = 0.55 + 0.45 * Math.sin(world.time * 8 + item.bobPhase);
        if (glint > 0.35) {
          this.drawStar(ctx, 10, -10, 4, 7 * glint, 2.4 * glint, '#fffbe6', INK);
        }
      } else if (item.kind === 'charm') {
        // Floating ornate Art-Deco vintage medallion glowing in charm color with ribbon aura!
        const bobY = item.y + Math.sin(world.time * 3.8 + item.bobPhase) * 8;
        const charmId: CharmId = item.charmId ?? 'golden_reel';
        const charmColor = CHARM_COLORS[charmId] ?? GOLD;
        ctx.translate(item.x, bobY);

        // Pulsing colored radial aura
        const pulse = 1 + Math.sin(world.time * 5 + item.bobPhase) * 0.14;
        const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, 46 * pulse);
        grad.addColorStop(0, charmColor);
        grad.addColorStop(0.45, `${charmColor}55`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 46 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Flowing vintage silk ribbon aura behind medallion
        [-1, 1].forEach((side) => {
          const wave = Math.sin(world.time * 4.8 + item.bobPhase + side) * 6;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 7.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(side * 12, 8);
          ctx.quadraticCurveTo(side * 26, 16 + wave, side * 34, 6 - wave * 0.7);
          ctx.stroke();

          ctx.strokeStyle = charmColor;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(side * 12, 8);
          ctx.quadraticCurveTo(side * 26, 16 + wave, side * 34, 6 - wave * 0.7);
          ctx.stroke();
        });

        // Art-Deco octagonal golden bezel
        ctx.fillStyle = GOLD;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
          const r = k % 2 === 0 ? 22 : 19;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing jewel center in charm color
        ctx.fillStyle = charmColor;
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner Art-Deco emblem & specular shine
        this.drawStar(ctx, 0, 0, 4, 8, 3.2, CREAM, INK);
        // Top medallion ring loop
        ctx.strokeStyle = GOLD_BRIGHT;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, -23, 4.5, 0, Math.PI * 2);
        ctx.stroke();

        // Orbiting sparkle star
        const sa = world.time * 3.2 + item.bobPhase;
        this.drawStar(ctx, Math.cos(sa) * 28, Math.sin(sa) * 18, 4, 6, 2.2, '#fff8de', INK);
      } else {
        const bobY = item.y + Math.sin(world.time * 4 + item.bobPhase) * 8;
        ctx.translate(item.x, bobY);
        const auraColor = item.kind === 'double_jump' ? 'rgba(224,169,56,0.45)' : 'rgba(255,79,163,0.45)';
        const grad = ctx.createRadialGradient(0, 0, 5, 0, 0, 42);
        grad.addColorStop(0, auraColor);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 42, 0, Math.PI * 2);
        ctx.fill();

        if (item.kind === 'double_jump') {
          // Golden Winged Fountain-Pen Nib Relic!
          ctx.fillStyle = CREAM;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3;
          [-1, 1].forEach((s) => {
            ctx.beginPath();
            ctx.ellipse(s * 20, -2, 16, 9, s * -0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
          ctx.fillStyle = GOLD;
          ctx.beginPath();
          ctx.moveTo(0, -24);
          ctx.lineTo(13, 4);
          ctx.lineTo(6, 20);
          ctx.lineTo(-6, 20);
          ctx.lineTo(-13, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // Secret Heart Ink Vessel
          ctx.fillStyle = CRIMSON;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(0, 16);
          ctx.bezierCurveTo(-24, 2, -22, -18, 0, -6);
          ctx.bezierCurveTo(22, -18, 24, 2, 0, 16);
          ctx.fill();
          ctx.stroke();
          this.drawStar(ctx, -6, -6, 4, 6, 2.5, CREAM, INK);
        }
      }
      ctx.restore();
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, world: WorldState): void {
    const p = world.player;

    // 1. Dash ink afterimages
    for (const img of p.afterimages) {
      ctx.save();
      ctx.globalAlpha = img.alpha * 0.6;
      ctx.translate(img.x + p.w * 0.5, img.y + p.h);
      ctx.scale(img.facing * img.squashX, img.squashY);
      ctx.fillStyle = '#1b1410';
      ctx.beginPath();
      ctx.moveTo(0, -56);
      ctx.quadraticCurveTo(20, -34, 16, -12);
      ctx.quadraticCurveTo(0, -4, -16, -12);
      ctx.quadraticCurveTo(-20, -34, 0, -56);
      ctx.fill();
      ctx.restore();
    }

    // 2. Flowing crimson Verlet scarf behind body
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.beginPath();
    p.scarf.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();

    ctx.strokeStyle = CRIMSON;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    p.scarf.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();
    ctx.restore();

    // Blink during iFrames
    if (p.iFrames > 0 && Math.floor(world.time * 24) % 2 === 0 && p.dashTimer <= 0) {
      return;
    }

    ctx.save();
    const cx = p.x + p.w * 0.5;
    const footY = p.y + p.h;
    const isRunning = Math.abs(p.vx) > 35 && p.grounded;
    // Classic 1930s Cuphead 120 BPM idle bounce!
    const idleBounce = p.grounded && !isRunning ? Math.abs(Math.sin(p.animTime * 6.5)) * 4 : 0;
    const lean = Math.max(-0.18, Math.min(0.18, p.vx / 2200));

    ctx.translate(cx, footY - idleBounce);
    ctx.rotate(lean);
    ctx.scale(p.facing * p.squashX, p.squashY);

    const b = this.boil(world.time, 3, 0.9);

    // Golden swirling ink aura when ink >= 66 (supercharged Inkwell!)
    if (p.ink >= 66) {
      ctx.save();
      const auraPulse = 0.85 + Math.sin(world.time * 6) * 0.15;
      const auraGrad = ctx.createRadialGradient(0, -32, 8, 0, -32, 46 * auraPulse);
      auraGrad.addColorStop(0, 'rgba(246, 213, 115, 0.34)');
      auraGrad.addColorStop(0.65, 'rgba(224, 169, 56, 0.16)');
      auraGrad.addColorStop(1, 'rgba(224, 169, 56, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, -32, 46 * auraPulse, 0, Math.PI * 2);
      ctx.fill();

      // Swirling golden calligraphic ink rings
      ctx.strokeStyle = 'rgba(246, 213, 115, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      for (let ring = 0; ring < 2; ring++) {
        const a0 = world.time * (ring === 0 ? 4.2 : -3.4) + ring * Math.PI;
        ctx.beginPath();
        ctx.ellipse(0, -32, 29 + ring * 5, 13 + ring * 3, ring === 0 ? -0.35 : 0.35, a0, a0 + 2.2);
        ctx.stroke();
      }

      // Orbiting golden ink droplets
      for (let d = 0; d < 3; d++) {
        const da = world.time * 4.8 + (d * Math.PI * 2) / 3;
        const dx = Math.cos(da) * 30;
        const dy = -32 + Math.sin(da) * 20;
        ctx.fillStyle = GOLD_BRIGHT;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Parry active pink-glow aura!
    if (p.parryActiveTimer > 0) {
      ctx.save();
      ctx.strokeStyle = PINK;
      ctx.lineWidth = 5;
      ctx.fillStyle = 'rgba(255, 79, 163, 0.24)';
      ctx.beginPath();
      ctx.arc(0, -30, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Heal golden glow aura
    if (p.healFlashTimer > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(246, 213, 115, ${p.healFlashTimer})`;
      ctx.beginPath();
      ctx.arc(0, -30, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Back rubber-hose arm + crisp 3-stripe white cartoon glove
    const backArmSwing = isRunning ? -Math.sin(p.animTime * 16) * 0.48 : Math.sin(p.animTime * 6) * 0.14;
    ctx.save();
    ctx.translate(-11, -24);
    ctx.rotate(backArmSwing);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-7, 5, -9, 10);
    ctx.stroke();
    this.drawCartoonGlove(ctx, -10, 11, 6.2, -0.35);
    ctx.restore();

    // Articulated rubber-hose legs & oversized cartoon boots!
    const runPhase = p.animTime * 16;
    const legSwing = isRunning ? Math.sin(runPhase) * 13 : p.grounded ? 0 : p.vy < 0 ? 8 : 5;
    const kneeLiftA = isRunning ? Math.max(0, -Math.cos(runPhase)) * 6 : !p.grounded && p.vy < 0 ? 5 : 0;
    const kneeLiftB = isRunning ? Math.max(0, Math.cos(runPhase)) * 6 : !p.grounded && p.vy < 0 ? 3 : 0;

    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    // Back articulated leg
    ctx.beginPath();
    ctx.moveTo(-6, -15);
    ctx.quadraticCurveTo(-10 - legSwing * 0.45, -9 - kneeLiftA * 0.6, -7 - legSwing, -3 - kneeLiftA);
    ctx.stroke();
    // Front articulated leg
    ctx.beginPath();
    ctx.moveTo(6, -15);
    ctx.quadraticCurveTo(10 + legSwing * 0.45, -9 - kneeLiftB * 0.6, 7 + legSwing, -3 - kneeLiftB);
    ctx.stroke();

    // Oversized classic black & cream cartoon boots
    [
      { x: -7 - legSwing, y: -4 - kneeLiftA },
      { x: 7 + legSwing, y: -4 - kneeLiftB },
    ].forEach((shoe) => {
      ctx.fillStyle = '#241b16';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(shoe.x + 3, shoe.y, 9.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.ellipse(shoe.x + 5, shoe.y - 1.5, 3, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Teardrop Glossy Ink Body (matching App Icon!)
    ctx.fillStyle = '#18120f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0 + b * 0.5, -62);
    ctx.bezierCurveTo(18, -46, 22, -24, 15, -14);
    ctx.quadraticCurveTo(0, -8, -15, -14);
    ctx.bezierCurveTo(-22, -24, -18, -46, 0 + b * 0.5, -62);
    ctx.fill();
    ctx.stroke();

    // Glossy cream highlight curve on forehead
    ctx.strokeStyle = 'rgba(247, 235, 210, 0.48)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-4, -44, 7, Math.PI * 1.1, Math.PI * 1.65);
    ctx.stroke();

    // Classic 1930s Cream Mask Face
    ctx.fillStyle = CREAM;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-11, -33);
    ctx.quadraticCurveTo(-12, -45, -2, -43);
    ctx.quadraticCurveTo(3, -40, 6, -44);
    ctx.quadraticCurveTo(15, -45, 14, -32);
    ctx.quadraticCurveTo(13, -21, 2, -21);
    ctx.quadraticCurveTo(-11, -21, -11, -33);
    ctx.fill();
    ctx.stroke();

    // Iconic Animated Blinking Pie-Cut Cartoon Eyes!
    const isAttacking = p.attackCooldown > 0.03 || p.comboStep > 0;
    const blinkCycle = p.animTime % 3.6;
    const blinking = blinkCycle > 3.46 && !isAttacking && p.hurtTimer <= 0 && p.parryActiveTimer <= 0;
    [
      { ex: -1, ey: -34 },
      { ex: 8.5, ey: -34 },
    ].forEach(({ ex, ey }, idx) => {
      if (blinking) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(ex, ey + 1, 3.5, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else {
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 3.2, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Pie-cut triangular notch!
        ctx.fillStyle = CREAM;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex + 4, ey - 3.2);
        ctx.lineTo(ex + 4, ey + 1.2);
        ctx.closePath();
        ctx.fill();
      }

      // Expressive brows during attacks, dashing, hurt, or critical HP!
      if (isAttacking || p.dashTimer > 0) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        if (idx === 0) {
          ctx.moveTo(ex - 4.5, ey - 7.5);
          ctx.lineTo(ex + 3.5, ey - 4.8);
        } else {
          ctx.moveTo(ex - 3.5, ey - 4.8);
          ctx.lineTo(ex + 4.5, ey - 7.5);
        }
        ctx.stroke();
      } else if (p.hurtTimer > 0 || p.hp === 1) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        if (idx === 0) {
          ctx.moveTo(ex - 4, ey - 5.5);
          ctx.lineTo(ex + 3, ey - 7.8);
        } else {
          ctx.moveTo(ex - 3, ey - 7.8);
          ctx.lineTo(ex + 4, ey - 5.5);
        }
        ctx.stroke();
      }
    });

    // Comic animated sweat drop when HP === 1!
    if (p.hp === 1) {
      const dropSlide = (world.time * 1.8) % 1;
      const dropY = -50 + dropSlide * 11;
      const dropAlpha = dropSlide < 0.8 ? 1 : (1 - dropSlide) / 0.2;
      ctx.save();
      ctx.globalAlpha = dropAlpha;
      ctx.fillStyle = '#a9e6ff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-16, dropY - 7);
      ctx.quadraticCurveTo(-11, dropY, -16, dropY + 4);
      ctx.quadraticCurveTo(-21, dropY, -16, dropY - 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-17.3, dropY - 1, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Expressive cartoon smile (or determined grit when attacking)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (p.hurtTimer > 0) {
      ctx.arc(4, -24, 3.5, Math.PI, 0);
    } else if (isAttacking) {
      ctx.moveTo(-1, -25);
      ctx.lineTo(9, -26);
    } else {
      ctx.arc(4, -27, 4.5, 0.15, Math.PI - 0.15);
    }
    ctx.stroke();

    // Scarf collar knot
    ctx.fillStyle = CRIMSON;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, -20, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rubber-hose front arm + oversized crisp 3-stripe white cartoon glove + Golden Fountain-Pen Nib Sword!
    const armAngle = p.attackCooldown > 0.06 ? -0.95 : Math.sin(p.animTime * 7) * 0.14;
    ctx.save();
    ctx.translate(10, -22);
    ctx.rotate(armAngle);

    // Golden Fountain-Pen Nib Blade
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(8, -2);
    ctx.lineTo(28, -10);
    ctx.lineTo(42, -2);
    ctx.lineTo(28, 6);
    ctx.lineTo(8, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Fountain pen ink slit & breather hole
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(24, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(26, -2);
    ctx.lineTo(39, -2);
    ctx.stroke();

    // Crisp 3-stripe white cartoon glove
    this.drawCartoonGlove(ctx, 8, 0, 7.8, 0);
    ctx.restore();

    ctx.restore();
  }

  private drawCartoonGlove(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot = 0): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    // Cuff rim
    ctx.fillStyle = CREAM;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Crisp 3 classic 1930s black glove stripes
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    const d = r * 0.36;
    ctx.beginPath();
    ctx.moveTo(-d, -d * 0.85);
    ctx.lineTo(d, -d * 0.85);
    ctx.moveTo(-d * 1.05, 0);
    ctx.lineTo(d * 1.05, 0);
    ctx.moveTo(-d, d * 0.85);
    ctx.lineTo(d, d * 0.85);
    ctx.stroke();
    ctx.restore();
  }

  private drawSlash(ctx: CanvasRenderingContext2D, s: SlashHitbox): void {
    const progress = 1 - s.timer / s.maxTimer;
    const alpha = Math.max(0, 1 - progress * 0.85);
    ctx.save();
    ctx.globalAlpha = alpha;
    const cx = s.x + s.w * 0.5;
    const cy = s.y + s.h * 0.5;
    ctx.translate(cx, cy);

    if (s.dir === 'up') ctx.rotate(-Math.PI * 0.5);
    else if (s.dir === 'down') ctx.rotate(Math.PI * 0.5);
    else if (s.facing === -1) ctx.scale(-1, 1);

    if (s.comboStep === 2) ctx.scale(1, -1);

    const rx = s.w * 0.54;
    const ry = s.h * 0.52;

    // Outer black ink crescent brushstroke
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-8, 0, rx, -1.18, 1.18);
    ctx.arc(-22, 0, rx * 0.78, 1.08, -1.08, true);
    ctx.closePath();
    ctx.fill();

    // Inner bright cream / golden combo-3 core
    ctx.fillStyle = s.comboStep === 3 ? '#ffd86b' : CREAM;
    ctx.beginPath();
    ctx.arc(-9, 0, rx * 0.9, -1.05, 1.05);
    ctx.arc(-20, 0, rx * 0.75, 0.96, -0.96, true);
    ctx.closePath();
    ctx.fill();

    // Starburst tip on combo finisher!
    if (s.comboStep === 3) {
      this.drawStar(ctx, rx - 14, ry * 0.25, 5, 16, 6, '#fff4cf', INK);
    }

    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, world: WorldState, e: Enemy): void {
    if (e.x + e.w < world.cameraX - 180 || e.x > world.cameraX + VIEW_W + 180) return;

    ctx.save();
    const cx = e.x + e.w * 0.5;
    const bottom = e.y + e.h;
    ctx.translate(cx, bottom);
    const bounce = e.kind === 'moth' ? 0 : Math.sin(e.animTime * 8) * 0.06;
    ctx.scale(e.facing * (1 - bounce), 1 + bounce);

    const isFlash = e.flashTimer > 0;

    if (e.kind === 'hopper') {
      // Goofy elastic Ink Blob Hopper!
      ctx.fillStyle = isFlash ? CREAM : '#1e1612';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.bezierCurveTo(-26, -34, -10, -52, 0, -48);
      ctx.bezierCurveTo(16, -54, 28, -32, 22, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Big cartoon pie-cut eyes
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.ellipse(-4, -26, 7, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(9, -26, 7, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-2, -25, 3.2, 0, Math.PI * 2);
      ctx.arc(11, -25, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Pink bubble cheek glow during windup
      if (e.state === 'windup') {
        ctx.fillStyle = PINK;
        ctx.beginPath();
        ctx.arc(14, -14, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (e.kind === 'moth') {
      // Flying Celluloid Moth: flapping translucent sepia 35mm filmstrip wings, flashbulb body, pie-cut eyes & glowing pink antenna!
      const cy = -e.h * 0.5 + Math.sin(e.animTime * 5.2) * 5;
      const charging = e.state === 'windup' || e.attackParryable;
      const flap = Math.sin(e.animTime * (charging ? 30 : 20)) * 0.58;

      ctx.save();
      ctx.translate(0, cy);

      const drawFilmWing = (rot: number, scaleY: number, alpha: number) => {
        ctx.save();
        ctx.rotate(rot);
        ctx.scale(1, scaleY);
        // Translucent sepia 35mm filmstrip wing blade
        ctx.fillStyle = isFlash ? CREAM : `rgba(218, 172, 104, ${alpha})`;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-24, -28, -46, -16);
        ctx.quadraticCurveTo(-50, 2, -28, 12);
        ctx.quadraticCurveTo(-12, 14, 0, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Film frame lines & sprocket holes inside wing
        ctx.strokeStyle = 'rgba(27, 20, 16, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-18, -14);
        ctx.lineTo(-14, 10);
        ctx.moveTo(-33, -17);
        ctx.lineTo(-29, 9);
        ctx.stroke();

        ctx.fillStyle = 'rgba(247, 235, 210, 0.85)';
        for (let sx = -12; sx >= -38; sx -= 10) {
          ctx.fillRect(sx - 3, -15, 5, 3.2);
          ctx.fillRect(sx - 2, 5, 5, 3.2);
        }
        ctx.restore();
      };

      // Back wing & front wing flapping
      drawFilmWing(-0.25 + flap * 0.9, 0.88, 0.58);
      drawFilmWing(0.18 - flap, 1.0, 0.78);

      // Vintage brass flashbulb threaded socket base
      ctx.fillStyle = isFlash ? CREAM : '#9c6e2c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      this.roundRect(ctx, -9, 10, 18, 12, 4);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8, 14);
      ctx.lineTo(8, 14);
      ctx.moveTo(-8, 18);
      ctx.lineTo(8, 18);
      ctx.stroke();

      // Glass camera flashbulb body
      const bulbGrad = ctx.createRadialGradient(4, -5, 3, 0, 0, 20);
      bulbGrad.addColorStop(0, charging ? '#fff2fa' : '#fff8df');
      bulbGrad.addColorStop(0.65, charging ? '#ff9ed0' : '#ebd299');
      bulbGrad.addColorStop(1, charging ? '#d44588' : '#b88c4a');
      ctx.fillStyle = isFlash ? '#ffffff' : bulbGrad;
      ctx.beginPath();
      ctx.ellipse(0, -3, 17, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing inner flash filament
      ctx.strokeStyle = charging ? PINK : '#a86b24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, 9);
      ctx.lineTo(-2, -9);
      ctx.lineTo(2, -4);
      ctx.lineTo(5, -10);
      ctx.lineTo(4, 9);
      ctx.stroke();

      // Pie-cut cartoon eyes on moth face
      [
        { ex: 2, ey: -6 },
        { ex: 11, ey: -6 },
      ].forEach(({ ex, ey }) => {
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 3.6, 5.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = CREAM;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex + 4.5, ey - 3.2);
        ctx.lineTo(ex + 4.5, ey + 1.4);
        ctx.closePath();
        ctx.fill();
      });

      // Curled antennae + glowing pink antenna orb when charging a flash!
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-2, -20);
      ctx.quadraticCurveTo(-8, -33, -15, -30);
      ctx.moveTo(6, -20);
      ctx.quadraticCurveTo(14, -35, 22, -29);
      ctx.stroke();

      const tipX = 22;
      const tipY = -29;
      if (charging) {
        const pulse = 1 + Math.sin(world.time * 24) * 0.22;
        const glow = ctx.createRadialGradient(tipX, tipY, 2, tipX, tipY, 22 * pulse);
        glow.addColorStop(0, 'rgba(255, 79, 163, 0.92)');
        glow.addColorStop(0.5, 'rgba(255, 160, 212, 0.45)');
        glow.addColorStop(1, 'rgba(255, 79, 163, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 22 * pulse, 0, Math.PI * 2);
        ctx.fill();
        this.drawStar(ctx, tipX, tipY, 4, 8 * pulse, 3, '#fff0f8', PINK);
      } else {
        ctx.fillStyle = PINK;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = GOLD;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-15, -30, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    } else if (e.kind === 'baron_trombone') {
      // MINI-BOSS: BARON TROMBONE — Giant dapper 1930s brass gentleman!
      this.drawBaronTrombone(ctx, world, e, isFlash);
    } else {
      // Brass Metronome Knight!
      // Swinging metronome needle behind body
      ctx.save();
      ctx.translate(0, -24);
      const pendAngle = e.state === 'stagger' ? 0.8 : Math.sin(e.animTime * 7) * 0.55;
      ctx.rotate(pendAngle);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -64);
      ctx.stroke();
      ctx.fillStyle = e.attackParryable ? PINK : GOLD;
      ctx.beginPath();
      ctx.arc(0, -52, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Brass pyramid body
      ctx.fillStyle = isFlash ? CREAM : '#c78c36';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.lineTo(-14, -68);
      ctx.lineTo(14, -68);
      ctx.lineTo(24, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Angry cartoon eyes
      ctx.fillStyle = CREAM;
      ctx.fillRect(-10, -52, 22, 14);
      ctx.strokeRect(-10, -52, 22, 14);
      ctx.fillStyle = INK;
      ctx.fillRect(-4, -48, 5, 7);
      ctx.fillRect(6, -48, 5, 7);

      // Front shield
      if (e.shieldFront) {
        ctx.fillStyle = '#8b999c';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.5;
        this.roundRect(ctx, 16, -54, 14, 48, 5);
        ctx.fill();
        ctx.stroke();
      }

      // Pink-glow telegraphed halberd swing!
      if (e.state === 'windup' || e.state === 'attack') {
        ctx.save();
        ctx.translate(10, -34);
        ctx.rotate(e.state === 'windup' ? -1.1 : 0.45);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(52, 0);
        ctx.stroke();

        ctx.fillStyle = PINK;
        ctx.beginPath();
        ctx.arc(52, 0, 15, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Dizzy stars when staggered!
      if (e.state === 'stagger') {
        for (let s = 0; s < 3; s++) {
          const sa = world.time * 6 + s * 2.1;
          this.drawStar(ctx, Math.cos(sa) * 22, -78 + Math.sin(sa) * 6, 5, 7, 3, GOLD, INK);
        }
      }
    }

    // Mini health bar above regular injured enemies (Baron Trombone uses sleek bottom-center Mini-Boss HUD bar!)
    if (e.hp < e.maxHp && e.kind !== 'baron_trombone' && !e.isMiniBoss) {
      ctx.scale(e.facing, 1);
      ctx.fillStyle = INK;
      ctx.fillRect(-24, -e.h - 18, 48, 8);
      ctx.fillStyle = CRIMSON;
      ctx.fillRect(-22, -e.h - 16, 44 * (e.hp / e.maxHp), 4);
    }

    ctx.restore();
  }

  private drawBaronTrombone(ctx: CanvasRenderingContext2D, world: WorldState, e: Enemy, isFlash: boolean): void {
    const staggered = e.state === 'stagger';
    const winding = e.state === 'windup';
    const attacking = e.state === 'attack';
    const stepPhase = e.animTime * 9;
    const walkSwing = Math.abs(e.vx) > 20 ? Math.sin(stepPhase) * 14 : Math.sin(e.animTime * 4) * 3;
    const staggerTilt = staggered ? -0.18 + Math.sin(world.time * 12) * 0.05 : winding ? -0.1 : attacking ? 0.08 : 0;

    ctx.save();
    ctx.rotate(staggerTilt);

    // 1. Rubber-hose dapper legs & polished 1930s spats shoes
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -24);
    ctx.quadraticCurveTo(-18 - walkSwing * 0.4, -12, -16 - walkSwing, -6);
    ctx.moveTo(14, -24);
    ctx.quadraticCurveTo(18 + walkSwing * 0.4, -12, 16 + walkSwing, -6);
    ctx.stroke();

    [
      { x: -16 - walkSwing, y: -6 },
      { x: 16 + walkSwing, y: -6 },
    ].forEach((shoe) => {
      ctx.fillStyle = '#1d1512';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(shoe.x + 5, shoe.y, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // White spat button cover
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.ellipse(shoe.x, shoe.y - 2, 6, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // 2. Portly 1930s Brass Tuxedo & Crimson Tailcoat Torso
    const bodyGrad = ctx.createLinearGradient(-34, -84, 34, -20);
    bodyGrad.addColorStop(0, '#f4ca62');
    bodyGrad.addColorStop(0.55, '#c78a2b');
    bodyGrad.addColorStop(1, '#7c4c16');
    ctx.fillStyle = isFlash ? CREAM : bodyGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -52, 36, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dapper dark tuxedo vest lapel & cream shirt front
    ctx.fillStyle = isFlash ? '#ffffff' : '#251a18';
    ctx.beginPath();
    ctx.moveTo(-34, -56);
    ctx.quadraticCurveTo(-24, -18, 0, -18);
    ctx.quadraticCurveTo(26, -18, 34, -56);
    ctx.lineTo(14, -64);
    ctx.lineTo(0, -40);
    ctx.lineTo(-14, -64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cream shirt V-bib & crimson silk bowtie
    ctx.fillStyle = CREAM;
    ctx.beginPath();
    ctx.moveTo(-12, -64);
    ctx.lineTo(12, -64);
    ctx.lineTo(2, -40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = CRIMSON;
    ctx.beginPath();
    ctx.moveTo(2, -60);
    ctx.lineTo(-11, -67);
    ctx.lineTo(-11, -53);
    ctx.closePath();
    ctx.moveTo(2, -60);
    ctx.lineTo(15, -67);
    ctx.lineTo(15, -53);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Expressive Brass Gentleman Head, Pie-Cut Eyes, Gleaming Monocle & Handlebar Mustache
    ctx.fillStyle = isFlash ? '#ffffff' : GOLD_BRIGHT;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.ellipse(2, -84, 28, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Puffed cheeks when winding up a brass blast
    if (winding || attacking) {
      ctx.fillStyle = '#f2a65a';
      ctx.beginPath();
      ctx.arc(18, -74, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Pie-cut eyes (or dizzy swirls when staggered!)
    [
      { ex: -4, ey: -88 },
      { ex: 14, ey: -88 },
    ].forEach(({ ex, ey }, idx) => {
      ctx.fillStyle = CREAM;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 7.5, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (staggered) {
        // Spinning cartoon dizzy spiral pupils
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        const a0 = world.time * 10 + idx * 2;
        ctx.arc(ex, ey, 3.8, a0, a0 + Math.PI * 1.4);
        ctx.stroke();
      } else {
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(ex + 1.5, ey, 3.8, 5.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = CREAM;
        ctx.beginPath();
        ctx.moveTo(ex + 1.5, ey);
        ctx.lineTo(ex + 6, ey - 3.5);
        ctx.lineTo(ex + 6, ey + 1.5);
        ctx.closePath();
        ctx.fill();
      }
    });

    // Gleaming Monocle over front eye with dangling golden chain!
    ctx.save();
    ctx.fillStyle = 'rgba(215, 245, 255, 0.35)';
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(14, -88, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Specular lens glint
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(8, -94);
    ctx.lineTo(13, -89);
    ctx.stroke();
    // Dangling monocle chain
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, -86);
    ctx.quadraticCurveTo(32, -68, 22, -56);
    ctx.stroke();
    ctx.restore();

    // Curled black cartoon handlebar mustache
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(6, -74);
    ctx.quadraticCurveTo(-6, -80, -16, -71);
    ctx.quadraticCurveTo(-8, -68, 6, -71);
    ctx.quadraticCurveTo(18, -68, 28, -73);
    ctx.quadraticCurveTo(20, -80, 6, -74);
    ctx.fill();

    // 4. Tall Glossy Black Silk Top Hat (pops slightly when attacking/staggered!)
    const hatLift = staggered ? -12 : attacking ? -6 : Math.abs(Math.sin(e.animTime * 6)) * 2;
    ctx.save();
    ctx.translate(0, -104 + hatLift);
    ctx.rotate(staggered ? -0.22 : -0.07);
    // Hat brim
    ctx.fillStyle = '#181210';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Hat crown
    ctx.beginPath();
    ctx.moveTo(-22, -1);
    ctx.lineTo(-26, -42);
    ctx.quadraticCurveTo(0, -48, 26, -42);
    ctx.lineTo(22, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Crimson ribbon band & golden buckle
    ctx.fillStyle = CRIMSON;
    ctx.fillRect(-23, -12, 46, 10);
    ctx.strokeRect(-23, -12, 46, 10);
    ctx.fillStyle = GOLD_BRIGHT;
    ctx.fillRect(6, -13, 11, 12);
    ctx.strokeRect(6, -13, 11, 12);
    // Glossy silk highlight
    ctx.strokeStyle = 'rgba(247, 235, 210, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, -36);
    ctx.lineTo(-12, -16);
    ctx.stroke();
    ctx.restore();

    // 5. Oversized Telescoping Brass Trombone Horn & Slide + White Cartoon Gloves!
    const slideExtend = attacking ? 34 : winding ? -8 : 10 + Math.sin(e.animTime * 6.5) * 14;
    const hornRecoil = attacking ? -0.14 : winding ? 0.12 : Math.sin(e.animTime * 4) * 0.04;
    ctx.save();
    ctx.translate(14, -64);
    ctx.rotate(hornRecoil);

    // Trombone back tubing loop
    ctx.strokeStyle = INK;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-36, -6);
    ctx.lineTo(24, -6);
    ctx.stroke();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 6.5;
    ctx.stroke();

    // Telescoping brass U-slide extending far forward!
    const slideTipX = 52 + slideExtend;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(4, 6);
    ctx.lineTo(slideTipX, 6);
    ctx.arc(slideTipX, 13, 7, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.lineTo(4, 20);
    ctx.stroke();
    ctx.strokeStyle = GOLD_BRIGHT;
    ctx.lineWidth = 5;
    ctx.stroke();

    // Giant flared brass trombone bell!
    const bellScale = attacking ? 1.16 : winding ? 1.08 + Math.sin(world.time * 28) * 0.06 : 1;
    ctx.save();
    ctx.translate(22, -6);
    ctx.scale(bellScale, bellScale);
    const bellGrad = ctx.createLinearGradient(0, -24, 34, 24);
    bellGrad.addColorStop(0, '#fff0ad');
    bellGrad.addColorStop(0.5, GOLD);
    bellGrad.addColorStop(1, '#996018');
    ctx.fillStyle = isFlash ? CREAM : bellGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(20, -10, 34, -27);
    ctx.lineTo(34, 27);
    ctx.quadraticCurveTo(20, 10, 0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hollow bell throat (glows hot pink/gold during windup & attack!)
    ctx.fillStyle = winding || e.attackParryable ? PINK : attacking ? GOLD_BRIGHT : '#451d10';
    ctx.beginPath();
    ctx.ellipse(34, 0, 8, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Back white cartoon glove steadying trombone body
    this.drawCartoonGlove(ctx, 4, 2, 10, -0.2);
    // Front white cartoon glove gripping telescoping slide!
    this.drawCartoonGlove(ctx, slideTipX - 10, 14, 10.5, 0.25);

    ctx.restore();

    // 6. Dizzy cartoon stars when staggered!
    if (staggered) {
      for (let s = 0; s < 4; s++) {
        const sa = world.time * 6.5 + (s * Math.PI * 2) / 4;
        const sx = Math.cos(sa) * 38;
        const sy = -152 + Math.sin(sa) * 9;
        this.drawStar(ctx, sx, sy, 5, 9, 4, s % 2 === 0 ? GOLD_BRIGHT : PINK, INK);
      }
    }

    ctx.restore();
  }

  private drawBossStageEffects(ctx: CanvasRenderingContext2D, world: WorldState, b: BossState): void {
    // 1. Theater Spotlight Beam (Phase 1 Spotlight Dive telegraph)
    if (b.spotlightAlpha > 0) {
      ctx.save();
      const locked = b.state === 'spotlight_track' && b.stateTimer < 0.35;
      const grad = ctx.createLinearGradient(b.spotlightX, 0, b.spotlightX, FLOOR_Y);
      grad.addColorStop(0, locked ? 'rgba(255, 92, 74, 0.55)' : 'rgba(255, 224, 130, 0.42)');
      grad.addColorStop(1, locked ? 'rgba(255, 92, 74, 0.18)' : 'rgba(255, 224, 130, 0.08)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(b.spotlightX - 28, 0);
      ctx.lineTo(b.spotlightX + 28, 0);
      ctx.lineTo(b.spotlightX + 95, FLOOR_Y);
      ctx.lineTo(b.spotlightX - 95, FLOOR_Y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 2. Animated 35mm Celluloid Filmstrip Whip!
    if (b.filmstripActive) {
      ctx.save();
      const fx = b.filmstripX - 150;
      const fy = b.filmstripY - 26;
      ctx.fillStyle = '#211915';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.fillRect(fx, fy, 300, 48);
      ctx.strokeRect(fx, fy, 300, 48);

      // Golden illuminated film frames
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#f3dfa8' : '#e0a938';
        ctx.fillRect(fx + 10 + i * 48, fy + 10, 36, 28);
        ctx.strokeRect(fx + 10 + i * 48, fy + 10, 36, 28);
        // Sprocket holes
        ctx.fillStyle = CREAM;
        ctx.fillRect(fx + 14 + i * 48, fy + 3, 8, 4);
        ctx.fillRect(fx + 14 + i * 48, fy + 41, 8, 4);
      }
      ctx.restore();
    }

    // 3. Snapping Giant Movie Clapperboards (Phase 2)
    for (const c of b.clappers) {
      if (!c.active) continue;
      ctx.save();
      ctx.translate(c.x, c.y);
      if (c.side === 'right') ctx.scale(-1, 1);

      // Lower slate body
      ctx.fillStyle = '#241d19';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.fillRect(-52, -14, 104, 58);
      ctx.strokeRect(-52, -14, 104, 58);

      // Chalk lines on slate
      ctx.strokeStyle = CREAM;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-40, 6);
      ctx.lineTo(40, 6);
      ctx.moveTo(-40, 24);
      ctx.lineTo(25, 24);
      ctx.stroke();

      // Snapping striped clapper jaw!
      ctx.save();
      ctx.translate(-52, -14);
      ctx.rotate(-c.jawAngle);
      ctx.fillStyle = CREAM;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.fillRect(0, -18, 104, 18);
      ctx.fillStyle = INK;
      for (let sx = 8; sx < 96; sx += 24) {
        ctx.beginPath();
        ctx.moveTo(sx, -18);
        ctx.lineTo(sx + 12, -18);
        ctx.lineTo(sx + 4, 0);
        ctx.lineTo(sx - 8, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeRect(0, -18, 104, 18);
      ctx.restore();

      ctx.restore();
    }

    // 4. Phase 3 Giant White-Gloved Slamming Conductor Hands!
    for (const hand of b.hands) {
      if (!hand.active) continue;
      ctx.save();
      // Telegraph shadow on stage floor
      if (hand.state === 'telegraph' || hand.state === 'slam') {
        ctx.fillStyle = hand.state === 'telegraph' ? 'rgba(255, 79, 163, 0.35)' : 'rgba(27, 20, 16, 0.45)';
        ctx.beginPath();
        ctx.ellipse(hand.x, FLOOR_Y - 4, 52, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(hand.x, hand.y);
      const wobble = hand.state === 'telegraph' ? Math.sin(world.time * 40) * 4 : 0;
      ctx.translate(wobble, 0);
      ctx.fillStyle = hand.state === 'telegraph' ? '#ffe0ef' : CREAM;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;

      // Oversized cartoonish white fist!
      this.roundRect(ctx, -40, -34, 80, 68, 22);
      ctx.fill();
      ctx.stroke();

      // Knuckle lines & 3 classic cartoon glove stripes
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-20, -14);
      ctx.lineTo(-20, 8);
      ctx.moveTo(0, -16);
      ctx.lineTo(0, 10);
      ctx.moveTo(20, -14);
      ctx.lineTo(20, 8);
      ctx.stroke();

      // Cuff
      ctx.fillStyle = CRIMSON;
      ctx.fillRect(-30, -44, 60, 14);
      ctx.strokeRect(-30, -44, 60, 14);
      ctx.restore();
    }
  }

  private drawBoss(ctx: CanvasRenderingContext2D, world: WorldState, b: BossState): void {
    ctx.save();
    const cx = b.x + b.w * 0.5;
    const cy = b.y + b.h * 0.5;
    const isStaggered = b.state === 'stagger';
    const scalePulse = b.phase === 3 ? 1.12 + Math.sin(b.animTime * 8) * 0.03 : 1 + Math.sin(b.animTime * 5) * 0.025;
    const boilX = this.boil(world.time, 99, 1.3);

    ctx.translate(cx + boilX, cy + (isStaggered ? Math.sin(world.time * 16) * 3 : 0));
    if (isStaggered) {
      // Comical crooked stagger tilt!
      ctx.rotate(0.24 + Math.sin(world.time * 11) * 0.06);
    }
    ctx.scale(b.facing * scalePulse, scalePulse);

    const flash = b.flashTimer > 0;

    // 1. Two Spinning Giant 35mm Brass Film-Reel Ears!
    [
      { rx: -36, ry: -68, rad: 34 },
      { rx: 34, ry: -68, rad: 34 },
    ].forEach((reel, idx) => {
      ctx.save();
      ctx.translate(reel.rx, reel.ry);
      ctx.rotate((isStaggered ? world.time * 1.1 : b.reelAngle) * (idx === 0 ? 1 : -1));
      ctx.fillStyle = flash ? CREAM : GOLD;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, reel.rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cutout reel spokes
      ctx.fillStyle = '#3c2a1e';
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 18, Math.sin(a) * 18, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    });

    // 2. Vintage Art-Deco Projector Head / Chassis
    ctx.fillStyle = flash ? '#fff6dc' : b.phase === 3 ? '#3b1519' : '#2d2420';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    this.roundRect(ctx, -56, -54, 112, 108, 22);
    ctx.fill();
    ctx.stroke();

    // Decorative cream Art-Deco faceplate
    ctx.fillStyle = flash ? '#ffffff' : CREAM;
    this.roundRect(ctx, -44, -42, 88, 84, 14);
    ctx.fill();
    ctx.stroke();

    // 3. Expressive Pie-Cut Eyes & Mischievous Grin (or goofy dizzy eyes during stagger!)
    const angry = b.phase >= 2 || b.state === 'spotlight_dive' || b.state === 'brass_blast';
    [
      { ex: -16, ey: -14 },
      { ex: 18, ey: -14 },
    ].forEach(({ ex, ey }, idx) => {
      if (isStaggered) {
        // Spinning cartoon dizzy spirals
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2;
        const spin = world.time * 10 * (idx === 0 ? 1 : -1);
        ctx.beginPath();
        ctx.arc(ex, ey, 11, spin, spin + Math.PI * 1.45);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ex, ey, 5.5, spin + 1.2, spin + Math.PI * 2.5);
        ctx.stroke();
      } else {
        ctx.fillStyle = b.phase === 3 ? PINK : INK;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 9, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        // Pie-cut notch
        ctx.fillStyle = CREAM;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex + 10, ey - 7);
        ctx.lineTo(ex + 10, ey + 3);
        ctx.closePath();
        ctx.fill();

        // Dramatic cartoon eyebrows
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.beginPath();
        if (angry) {
          ctx.moveTo(ex - 12, ey - (ex < 0 ? 18 : 11));
          ctx.lineTo(ex + 12, ey - (ex < 0 ? 11 : 18));
        } else {
          ctx.moveTo(ex - 10, ey - 18);
          ctx.lineTo(ex + 10, ey - 18);
        }
        ctx.stroke();
      }
    });

    // Toothy 1930s piano-key grin (or crooked dazed wobble when staggered!)
    if (isStaggered) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-24, 16);
      ctx.quadraticCurveTo(-12, 8, 0, 18);
      ctx.quadraticCurveTo(12, 26, 24, 14);
      ctx.stroke();
    } else {
      const mouthOpen = b.state === 'phase_shift' || b.state === 'brass_blast' || b.state === 'intro' ? 22 : 14;
      ctx.fillStyle = b.phase === 3 ? '#a61c2e' : INK;
      ctx.beginPath();
      ctx.moveTo(-30, 8);
      ctx.quadraticCurveTo(0, 8 + mouthOpen * 1.9, 30, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Piano teeth
      ctx.fillStyle = CREAM;
      for (let tx = -20; tx <= 14; tx += 11) {
        ctx.fillRect(tx, 9, 9, 7);
      }
    }

    // 4. Camera Lens Nose / Phase 2 Blazing Brass Gramophone Horn (+ Cracked Lens & Steam when staggered!)
    if (b.phase >= 2) {
      ctx.fillStyle = GOLD;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(46, -12);
      ctx.lineTo(84, -34);
      ctx.lineTo(84, 24);
      ctx.lineTo(46, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = b.phase === 3 ? PINK : '#4c1b12';
      ctx.beginPath();
      ctx.ellipse(84, -5, 10, 29, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#524943';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.fillRect(48, -14, 22, 26);
      ctx.strokeRect(48, -14, 22, 26);
      ctx.fillStyle = isStaggered ? '#cfd4d8' : '#f8e6a2';
      ctx.beginPath();
      ctx.ellipse(70, -1, 6, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (isStaggered) {
      // Spiderweb cracks across the projector lens / horn mouth!
      const lx = b.phase >= 2 ? 82 : 70;
      const ly = b.phase >= 2 ? -5 : -1;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx - 4, ly - 9);
      ctx.lineTo(lx + 1, ly - 1);
      ctx.lineTo(lx - 3, ly + 8);
      ctx.moveTo(lx + 1, ly - 1);
      ctx.lineTo(lx + 6, ly + 3);
      ctx.moveTo(lx + 1, ly - 1);
      ctx.lineTo(lx + 5, ly - 8);
      ctx.stroke();

      // Rising cartoon steam puffs billowing from cracked lens!
      for (let i = 0; i < 3; i++) {
        const phase = (world.time * 1.9 + i * 0.33) % 1;
        const puffX = lx + 4 + Math.sin(phase * 6 + i) * 7;
        const puffY = ly - 10 - phase * 42;
        const puffR = 6 + phase * 10;
        ctx.save();
        ctx.globalAlpha = (1 - phase) * 0.85;
        ctx.fillStyle = CREAM;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(puffX, puffY, puffR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 5. Dapper Red Tuxedo Bowtie
    ctx.fillStyle = CRIMSON;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.lineTo(-24, 44);
    ctx.lineTo(-24, 68);
    ctx.closePath();
    ctx.moveTo(0, 56);
    ctx.lineTo(24, 44);
    ctx.lineTo(24, 68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 56, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 6. Floating Conductor Glove & Baton (Phases 1 & 2)
    if (b.phase < 3) {
      const batonWave = isStaggered ? 1.15 : Math.sin(b.animTime * 9) * 0.55;
      ctx.save();
      ctx.translate(46, 30);
      ctx.rotate(batonWave);
      ctx.strokeStyle = CREAM;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(42, -26);
      ctx.stroke();
      this.drawCartoonGlove(ctx, 0, 0, 14, 0);
      ctx.restore();
    }

    // 7. Spinning Cartoon Dizzy Stars above Maestro's head during stagger!
    if (isStaggered) {
      for (let s = 0; s < 4; s++) {
        const sa = world.time * 6.5 + (s * Math.PI * 2) / 4;
        const sx = Math.cos(sa) * 56;
        const sy = -114 + Math.sin(sa) * 14;
        this.drawStar(ctx, sx, sy, 5, 11, 4.8, s % 2 === 0 ? PINK : GOLD_BRIGHT, INK);
      }
    }

    ctx.restore();
  }

  private drawProjectile(ctx: CanvasRenderingContext2D, world: WorldState, pr: Projectile): void {
    ctx.save();
    ctx.translate(pr.x, pr.y);

    // Glowing pink halo on ALL parryable attacks so players can read them in 100ms!
    if (pr.parryable) {
      const pulse = 1 + Math.sin(world.time * 16) * 0.16;
      const grad = ctx.createRadialGradient(0, 0, pr.radius * 0.3, 0, 0, pr.radius * 1.9 * pulse);
      grad.addColorStop(0, 'rgba(255, 79, 163, 0.72)');
      grad.addColorStop(1, 'rgba(255, 79, 163, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius * 1.9 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(pr.angle);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;

    if (pr.kind === 'ink_blast') {
      // Roaring hand-drawn Ink Dragon / Wave!
      ctx.fillStyle = '#18120f';
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.bezierCurveTo(10, -28, -24, -22, -34, -4);
      ctx.lineTo(-18, 0);
      ctx.lineTo(-34, 6);
      ctx.bezierCurveTo(-24, 22, 10, 28, 30, 0);
      ctx.fill();
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3;
      ctx.stroke();
      // Glowing eye inside the ink wave
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.arc(10, -5, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.kind === 'homing_spark') {
      // Glowing pink-gold musical comet!
      ctx.rotate(-pr.angle);
      const velAngle = Math.atan2(pr.vy, pr.vx);
      ctx.rotate(velAngle);

      // Radiant pink-gold comet halo
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, pr.radius * 2.2);
      halo.addColorStop(0, 'rgba(255, 228, 138, 0.85)');
      halo.addColorStop(0.5, 'rgba(255, 79, 163, 0.45)');
      halo.addColorStop(1, 'rgba(255, 79, 163, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Sweeping tapered comet tail
      const tailGrad = ctx.createLinearGradient(4, 0, -pr.radius * 3.1, 0);
      tailGrad.addColorStop(0, GOLD_BRIGHT);
      tailGrad.addColorStop(0.5, PINK);
      tailGrad.addColorStop(1, 'rgba(255, 79, 163, 0)');
      ctx.fillStyle = tailGrad;
      ctx.beginPath();
      ctx.moveTo(4, -pr.radius * 0.65);
      ctx.quadraticCurveTo(-pr.radius * 1.4, -pr.radius * 0.25, -pr.radius * 3.1, 0);
      ctx.quadraticCurveTo(-pr.radius * 1.4, pr.radius * 0.25, 4, pr.radius * 0.65);
      ctx.closePath();
      ctx.fill();

      // Spinning golden-pink starburst core
      ctx.rotate(world.time * 12);
      this.drawStar(ctx, 0, 0, 4, pr.radius * 1.15, pr.radius * 0.48, GOLD_BRIGHT, INK);
      this.drawStar(ctx, 0, 0, 4, pr.radius * 0.58, pr.radius * 0.22, '#fff5fa', PINK);
    } else if (pr.kind === 'flash_bulb') {
      // Spinning pink starburst camera flash!
      const pulse = 1 + Math.sin(world.time * 22) * 0.14;
      const flashGlow = ctx.createRadialGradient(0, 0, 3, 0, 0, pr.radius * 2.1 * pulse);
      flashGlow.addColorStop(0, 'rgba(255, 245, 252, 0.92)');
      flashGlow.addColorStop(0.5, 'rgba(255, 79, 163, 0.52)');
      flashGlow.addColorStop(1, 'rgba(255, 79, 163, 0)');
      ctx.fillStyle = flashGlow;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius * 2.1 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Outer 8-point spinning pink starburst
      this.drawStar(ctx, 0, 0, 8, pr.radius * 1.18 * pulse, pr.radius * 0.52, pr.parried ? GOLD_BRIGHT : PINK, INK);
      // Counter-spinning inner white-cream camera flash core
      ctx.rotate(-pr.angle * 2.2);
      this.drawStar(ctx, 0, 0, 4, pr.radius * 0.72, pr.radius * 0.25, '#fff9fc', INK);
    } else if (pr.kind === 'trombone_blast') {
      // Expanding golden/pink brass sonic ring!
      ctx.rotate(-pr.angle);
      const dirAngle = Math.atan2(pr.vy, pr.vx);
      ctx.rotate(dirAngle);
      const ringColor = pr.parried ? GOLD_BRIGHT : pr.parryable ? PINK : GOLD;
      const pulse = 1 + Math.sin(world.time * 20) * 0.08;

      // Trailing secondary sonic arcs
      ctx.lineCap = 'round';
      for (let k = 2; k >= 1; k--) {
        const ox = -k * 10;
        const rr = pr.radius * (1 - k * 0.16) * pulse;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 7 - k * 1.2;
        ctx.beginPath();
        ctx.ellipse(ox, 0, rr * 0.42, rr, 0, -Math.PI * 0.72, Math.PI * 0.72);
        ctx.stroke();

        ctx.strokeStyle = k === 1 ? ringColor : CREAM;
        ctx.lineWidth = 3.5 - k * 0.5;
        ctx.beginPath();
        ctx.ellipse(ox, 0, rr * 0.42, rr, 0, -Math.PI * 0.72, Math.PI * 0.72);
        ctx.stroke();
      }

      // Leading thick brass sonic ring
      ctx.strokeStyle = INK;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.ellipse(4, 0, pr.radius * 0.48 * pulse, pr.radius * 1.08 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 4.8;
      ctx.beginPath();
      ctx.ellipse(4, 0, pr.radius * 0.48 * pulse, pr.radius * 1.08 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Inner bright cream highlight arc
      ctx.strokeStyle = '#fff8df';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(6, 0, pr.radius * 0.4 * pulse, pr.radius * 0.9 * pulse, 0, -0.9, 0.9);
      ctx.stroke();
    } else if (pr.kind === 'jazz_note') {
      // Musical Eighth Note!
      ctx.rotate(-pr.angle);
      ctx.fillStyle = pr.parried ? GOLD : pr.parryable ? PINK : '#1c1512';
      ctx.beginPath();
      ctx.ellipse(-4, 6, 11, 8, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(5, 4);
      ctx.lineTo(5, -22);
      ctx.quadraticCurveTo(20, -18, 17, -4);
      ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.arc(-7, 4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.kind === 'reel_boomerang') {
      // Spinning 35mm film reel boomerang
      ctx.fillStyle = pr.parried ? CREAM : pr.parryable ? PINK : GOLD;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 11, Math.sin(a) * 11, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pr.kind === 'star_orb') {
      this.drawStar(ctx, 0, 0, 5, pr.radius, pr.radius * 0.48, pr.parried ? GOLD : PINK, INK);
    } else if (pr.kind === 'brass_wave') {
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, -1.0, 1.0);
      ctx.arc(-8, 0, pr.radius * 0.75, 0.9, -0.9, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Bubble or ink drop
      ctx.fillStyle = pr.parried ? GOLD : pr.parryable ? PINK : '#201815';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(-pr.radius * 0.3, -pr.radius * 0.3, pr.radius * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, world: WorldState): void {
    for (const pt of world.particles) {
      ctx.save();
      ctx.globalAlpha = pt.alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation);

      if (pt.kind === 'text' && pt.text) {
        ctx.font = `900 ${pt.size}px "Georgia", serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = pt.outline ?? INK;
        ctx.strokeText(pt.text, 0, 0);
        ctx.fillStyle = pt.color;
        ctx.fillText(pt.text, 0, 0);
      } else if (pt.kind === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.kind === 'star') {
        this.drawStar(ctx, 0, 0, 5, pt.size, pt.size * 0.45, pt.color, pt.outline ?? INK);
      } else if (pt.kind === 'note') {
        ctx.fillStyle = pt.color;
        ctx.strokeStyle = pt.outline ?? INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(-2, 3, pt.size * 0.6, pt.size * 0.42, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(pt.size * 0.28, 2);
        ctx.lineTo(pt.size * 0.28, -pt.size * 1.1);
        ctx.lineTo(pt.size * 0.85, -pt.size * 0.65);
        ctx.stroke();
      } else if (pt.kind === 'slash_drop') {
        ctx.fillStyle = pt.color;
        ctx.strokeStyle = pt.outline ?? INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size * 1.4, pt.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.fill();
        if (pt.outline) {
          ctx.strokeStyle = pt.outline;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  private drawHUD(ctx: CanvasRenderingContext2D, world: WorldState): void {
    const p = world.player;
    ctx.save();

    // Top-left Vintage Inkwell Gauge + Heart Masks
    const vx = 42;
    const vy = 44;
    ctx.fillStyle = '#241a14';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(vx, vy, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Liquid ink fill level inside vial
    ctx.save();
    ctx.beginPath();
    ctx.arc(vx, vy, 23, 0, Math.PI * 2);
    ctx.clip();
    const fillRatio = p.ink / p.maxInk;
    const fillH = 46 * fillRatio;
    ctx.fillStyle = p.ink >= 66 ? GOLD_BRIGHT : p.ink >= 33 ? '#e8bd55' : '#4a3d38';
    ctx.fillRect(vx - 24, vy + 23 - fillH, 48, fillH);
    ctx.restore();

    ctx.strokeStyle = p.ink >= 66 ? '#fff2b2' : GOLD;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(vx, vy, 24, 0, Math.PI * 2);
    ctx.stroke();

    // Ink percentage label (always crisp against dark or gold fill)
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    ctx.strokeText(`${Math.floor(p.ink)}%`, vx, vy + 4);
    ctx.fillStyle = CREAM;
    ctx.fillText(`${Math.floor(p.ink)}%`, vx, vy + 4);

    // Heart Masks (Hollow Knight inspired cartoon ink-hearts!)
    for (let i = 0; i < p.maxHp; i++) {
      const hx = 94 + i * 34;
      const hy = 35;
      const filled = i < p.hp;
      const lowPulse = p.hp === 1 && i === 0 ? 1 + Math.sin(world.time * 9) * 0.12 : 1;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.scale(lowPulse, lowPulse);
      ctx.fillStyle = filled ? CRIMSON : '#362a24';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 11);
      ctx.bezierCurveTo(-15, 1, -14, -13, 0, -4);
      ctx.bezierCurveTo(14, -13, 15, 1, 0, 11);
      ctx.fill();
      ctx.stroke();
      if (filled) {
        ctx.fillStyle = CREAM;
        ctx.beginPath();
        ctx.arc(-4, -3, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Reel Coin counter + Equipped Charm color dots cleanly below the hearts!
    const subRowY = 61;
    // Mini gleaming Reel Coin icon
    ctx.save();
    ctx.translate(90, subRowY);
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3b2410';
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 3.4, Math.sin(a) * 3.4, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK;
    const coinLabel = `${p.coins}`;
    ctx.strokeText(coinLabel, 102, subRowY + 4.5);
    ctx.fillStyle = GOLD_BRIGHT;
    ctx.fillText(coinLabel, 102, subRowY + 4.5);

    // Equipped charm color dots right beside coin counter
    const charmStartX = 136;
    const charmSlotCount = Math.max(2, world.equippedCharms.length);
    for (let i = 0; i < charmSlotCount; i++) {
      const cx = charmStartX + i * 20;
      const charmId = world.equippedCharms[i];
      ctx.save();
      ctx.translate(cx, subRowY);
      ctx.fillStyle = charmId ? CHARM_COLORS[charmId] ?? GOLD : 'rgba(27, 20, 16, 0.72)';
      ctx.strokeStyle = charmId ? GOLD_BRIGHT : 'rgba(247, 235, 210, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (charmId) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.beginPath();
        ctx.arc(-2, -2, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Unlocked Relic Badge neatly below coin/charm row
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = INK;
    const relicTxt = p.doubleJumpUnlocked ? '✦ Двойной прыжок' : '○ Найди Крылатое перо';
    ctx.strokeText(relicTxt, 84, 83);
    ctx.fillStyle = p.doubleJumpUnlocked ? GOLD : 'rgba(247,235,210,0.58)';
    ctx.fillText(relicTxt, 84, 83);

    // Combo Counter Stamp (top-left below HUD)
    if (world.stats.currentCombo >= 2) {
      const scale = 1 + Math.min(0.25, world.stats.currentCombo * 0.02);
      ctx.save();
      ctx.translate(92, 122);
      ctx.rotate(-0.06);
      ctx.scale(scale, scale);
      ctx.font = '900 26px "Georgia", serif';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      const txt = `${world.stats.currentCombo}× КОМБО!`;
      ctx.strokeText(txt, 0, 0);
      ctx.fillStyle = world.stats.currentCombo >= 8 ? PINK : GOLD;
      ctx.fillText(txt, 0, 0);
      ctx.restore();
    }

    // Boss Cinema Health Bar (top center when engaged!) + 3 Pink-Gold Parry Stagger Pips!
    const b = world.boss;
    if (b.active && !b.defeated) {
      const bw = 460;
      const bh = 20;
      const bx = VIEW_W * 0.5 - bw * 0.5;
      const by = 40;

      ctx.textAlign = 'center';
      ctx.font = '900 17px "Georgia", serif';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      const title = `${b.name}  •  ФАЗА ${b.phase}/3`;
      ctx.strokeText(title, VIEW_W * 0.5, by - 10);
      ctx.fillStyle = CREAM;
      ctx.fillText(title, VIEW_W * 0.5, by - 10);

      // Bar frame
      ctx.fillStyle = '#241a14';
      this.roundRect(ctx, bx, by, bw, bh, 10);
      ctx.fill();

      // Fill
      const ratio = Math.max(0, b.hp / b.maxHp);
      const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      grad.addColorStop(0, '#c9382b');
      grad.addColorStop(0.6, '#e07b38');
      grad.addColorStop(1, '#f6d573');
      ctx.fillStyle = grad;
      if (ratio > 0) {
        this.roundRect(ctx, bx + 3, by + 3, Math.max(8, (bw - 6) * ratio), bh - 6, 7);
        ctx.fill();
      }

      // Phase notch dividers (33% and 66%)
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      this.roundRect(ctx, bx, by, bw, bh, 10);
      ctx.stroke();
      [0.33, 0.66].forEach((m) => {
        ctx.beginPath();
        ctx.moveTo(bx + bw * m, by);
        ctx.lineTo(bx + bw * m, by + bh);
        ctx.stroke();
      });

      // 3 Small Pink-Gold "Parry Stagger" Pips (boss.parryMeter / 3) directly below bar!
      const isStaggered = b.state === 'stagger';
      const pipRowY = by + bh + 15;
      const pillW = isStaggered ? 186 : 162;
      const pillH = 20;
      const pillX = VIEW_W * 0.5 - pillW * 0.5;

      ctx.fillStyle = 'rgba(24, 17, 13, 0.82)';
      ctx.strokeStyle = isStaggered ? GOLD_BRIGHT : 'rgba(255, 79, 163, 0.65)';
      ctx.lineWidth = 1.8;
      this.roundRect(ctx, pillX, pipRowY - pillH * 0.5, pillW, pillH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = isStaggered ? GOLD_BRIGHT : CREAM;
      ctx.fillText(isStaggered ? 'ОГЛУШЁН!' : 'ПАРИР:', pillX + 12, pipRowY + 3.5);

      const pipsStartX = isStaggered ? pillX + 94 : pillX + 74;
      for (let i = 0; i < 3; i++) {
        const px = pipsStartX + i * 26;
        const filled = isStaggered || i < b.parryMeter;
        ctx.save();
        ctx.translate(px, pipRowY);
        if (filled) {
          const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 11);
          glow.addColorStop(0, isStaggered ? 'rgba(246, 213, 115, 0.85)' : 'rgba(255, 79, 163, 0.8)');
          glow.addColorStop(1, 'rgba(255, 79, 163, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, 11, 0, Math.PI * 2);
          ctx.fill();
        }
        // Ornate diamond pip
        ctx.beginPath();
        ctx.moveTo(0, -6.5);
        ctx.lineTo(7, 0);
        ctx.lineTo(0, 6.5);
        ctx.lineTo(-7, 0);
        ctx.closePath();
        ctx.fillStyle = filled ? (isStaggered ? GOLD_BRIGHT : PINK) : '#332520';
        ctx.fill();
        ctx.strokeStyle = filled ? GOLD_BRIGHT : 'rgba(247, 235, 210, 0.42)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        if (filled) {
          ctx.fillStyle = '#fff5fa';
          ctx.beginPath();
          ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // Sleek Mini-Boss Health Bar at bottom-center when Baron Trombone is on screen and alive!
    const miniBoss = world.enemies.find(
      (e) =>
        !e.dead &&
        (e.kind === 'baron_trombone' || e.isMiniBoss) &&
        e.x + e.w > world.cameraX - 180 &&
        e.x < world.cameraX + VIEW_W + 180
    );
    if (miniBoss) {
      const mbW = 380;
      const mbH = 16;
      const mbX = VIEW_W * 0.5 - mbW * 0.5;
      const mbY = VIEW_H - 42;

      ctx.textAlign = 'center';
      ctx.font = '900 14px "Georgia", serif';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.8;
      const mbTitle =
        miniBoss.state === 'stagger'
          ? 'БАРОН ТРОМБОН  •  ОГЛУШЁН!'
          : 'БАРОН ТРОМБОН  •  ДУХОВОЙ МИНИ-БОСС';
      ctx.strokeText(mbTitle, VIEW_W * 0.5, mbY - 8);
      ctx.fillStyle = miniBoss.state === 'stagger' ? GOLD_BRIGHT : CREAM;
      ctx.fillText(mbTitle, VIEW_W * 0.5, mbY - 8);

      // Ornate brass-rimmed bar container
      ctx.fillStyle = 'rgba(24, 17, 13, 0.9)';
      this.roundRect(ctx, mbX, mbY, mbW, mbH, 8);
      ctx.fill();

      const ratio = Math.max(0, miniBoss.hp / miniBoss.maxHp);
      const mbGrad = ctx.createLinearGradient(mbX, 0, mbX + mbW, 0);
      mbGrad.addColorStop(0, '#a82c38');
      mbGrad.addColorStop(0.55, '#e08a38');
      mbGrad.addColorStop(1, GOLD_BRIGHT);
      ctx.fillStyle = mbGrad;
      if (ratio > 0) {
        this.roundRect(ctx, mbX + 2.5, mbY + 2.5, Math.max(6, (mbW - 5) * ratio), mbH - 5, 5.5);
        ctx.fill();
      }

      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2.4;
      this.roundRect(ctx, mbX, mbY, mbW, mbH, 8);
      ctx.stroke();

      // Brass end-cap studs
      ctx.fillStyle = GOLD_BRIGHT;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      [mbX - 3, mbX + mbW + 3].forEach((studX) => {
        ctx.beginPath();
        ctx.arc(studX, mbY + mbH * 0.5, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }

    ctx.restore();
  }

  private drawMiniMap(ctx: CanvasRenderingContext2D, world: WorldState): void {
    // Upgraded 4-Room Metroidvania Studio Mini-Map cleanly placed at VIEW_W - mw - 156!
    const mw = 224;
    const mh = 52;
    const mx = VIEW_W - mw - 156;
    const my = 12;
    const worldW = Math.max(1, world.width || 5120);

    ctx.save();
    ctx.fillStyle = 'rgba(24, 18, 14, 0.86)';
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2.2;
    this.roundRect(ctx, mx, my, mw, mh, 9);
    ctx.fill();
    ctx.stroke();

    const rooms: Array<{ id: ZoneId; x: number; w: number; color: string; label: string }> = [
      { id: 'workshop', x: mx + 8, w: 49, color: '#8f6c47', label: 'МАСТЕРСКАЯ' },
      { id: 'catwalk', x: mx + 61, w: 49, color: '#4c7b78', label: 'КИНОБУДКА' },
      { id: 'catacombs', x: mx + 114, w: 49, color: '#6b4880', label: 'КАТАКОМБЫ' },
      { id: 'stage', x: mx + 167, w: 49, color: '#a8322a', label: 'БОЛЬШАЯ СЦЕНА' },
    ];

    const cellY = my + 21;
    const cellH = 22;

    // Tiny brass doorway connectors between rooms
    ctx.fillStyle = 'rgba(224, 169, 56, 0.55)';
    for (let i = 0; i < rooms.length - 1; i++) {
      ctx.fillRect(rooms[i].x + rooms[i].w, cellY + 8, 4, 6);
    }

    // 4 Connected Room Cells
    for (const r of rooms) {
      const active = world.zone === r.id;
      const discovered = Boolean(world.discoveredZones?.[r.id] || active);

      ctx.save();
      if (active) {
        ctx.fillStyle = r.color;
        ctx.strokeStyle = CREAM;
        ctx.lineWidth = 1.8;
      } else if (discovered) {
        ctx.globalAlpha = 0.58;
        ctx.fillStyle = r.color;
        ctx.strokeStyle = 'rgba(247, 235, 210, 0.5)';
        ctx.lineWidth = 1.3;
      } else {
        ctx.fillStyle = 'rgba(247, 235, 210, 0.08)';
        ctx.strokeStyle = 'rgba(247, 235, 210, 0.22)';
        ctx.lineWidth = 1.1;
      }
      ctx.fillRect(r.x, cellY, r.w, cellH);
      ctx.strokeRect(r.x, cellY, r.w, cellH);
      ctx.restore();
    }

    const mapWorldX = (wx: number) => mx + 10 + Math.max(0, Math.min(1, wx / worldW)) * (mw - 20);

    // Tiny Bench icons
    for (const item of world.pickups) {
      if (item.kind !== 'bench') continue;
      const bx = mapWorldX(item.x);
      ctx.fillStyle = GOLD_BRIGHT;
      ctx.fillRect(bx - 2.5, cellY + cellH - 6, 5, 3.5);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 2.5, cellY + cellH - 6, 5, 3.5);
    }

    // Tiny Mini-Boss icon (Baron Trombone) when alive
    for (const e of world.enemies) {
      if (e.dead || (e.kind !== 'baron_trombone' && !e.isMiniBoss)) continue;
      const ex = mapWorldX(e.x + e.w * 0.5);
      ctx.fillStyle = PINK;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ex, cellY + 4);
      ctx.lineTo(ex + 3.5, cellY + 9);
      ctx.lineTo(ex - 3.5, cellY + 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Tiny Boss icon in Grand Velvet Stage cell while Maestro Reelton lives
    if (!world.boss.defeated) {
      const stageRoom = rooms[3];
      const bx = stageRoom.x + stageRoom.w - 10;
      const by = cellY + 11;
      ctx.fillStyle = CRIMSON;
      ctx.strokeStyle = GOLD_BRIGHT;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Live blinking Nib dot!
    const dotX = mapWorldX(world.player.x + world.player.w * 0.5);
    const dotY = cellY + cellH * 0.5;
    const blink = 0.65 + 0.35 * Math.sin(world.time * 8.5);
    ctx.save();
    ctx.fillStyle = `rgba(247, 235, 210, ${0.25 + blink * 0.3})`;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 6.2 + blink * 1.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = world.player.hp === 1 && Math.floor(world.time * 8) % 2 === 0 ? PINK : CREAM;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 4.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // Active Zone caption neatly centered above the 4 rooms
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.fillStyle = GOLD;
    ctx.textAlign = 'center';
    const activeRoom = rooms.find((r) => r.id === world.zone) ?? rooms[0];
    ctx.fillText(activeRoom.label, mx + mw * 0.5, my + 14);

    ctx.restore();
  }

  private drawBannerCard(ctx: CanvasRenderingContext2D, world: WorldState): void {
    const b = world.banner;
    if (!b) return;
    const t = b.timer / b.maxTimer;
    const alpha = t < 0.18 ? t / 0.18 : t > 0.86 ? (1 - t) / 0.14 : 1;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    const bw = 560;
    const bh = 96;
    const bx = VIEW_W * 0.5 - bw * 0.5;
    const by = 112;

    ctx.fillStyle = 'rgba(24, 17, 13, 0.92)';
    ctx.strokeStyle = b.accent;
    ctx.lineWidth = 4;
    this.roundRect(ctx, bx, by, bw, bh, 16);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, bx + 7, by + 7, bw - 14, bh - 14, 11);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '900 30px "Georgia", serif';
    ctx.fillStyle = b.accent;
    ctx.fillText(b.title, VIEW_W * 0.5, by + 44);

    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillStyle = CREAM;
    ctx.fillText(b.subtitle, VIEW_W * 0.5, by + 74);
    ctx.restore();
  }

  private drawVintageFilmOverlay(ctx: CanvasRenderingContext2D, world: WorldState): void {
    ctx.save();

    // 1. Crisp brief pink-cream flash overlay on Parry Freeze!
    if (world.parryFreezeTint > 0) {
      const strength = Math.min(1, world.parryFreezeTint * 4.2);
      const parryGrad = ctx.createRadialGradient(
        VIEW_W * 0.5,
        VIEW_H * 0.5,
        VIEW_H * 0.12,
        VIEW_W * 0.5,
        VIEW_H * 0.5,
        VIEW_W * 0.72
      );
      parryGrad.addColorStop(0, `rgba(255, 240, 248, ${0.26 * strength})`);
      parryGrad.addColorStop(0.65, `rgba(255, 168, 214, ${0.22 * strength})`);
      parryGrad.addColorStop(1, `rgba(255, 79, 163, ${0.38 * strength})`);
      ctx.fillStyle = parryGrad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // 2. Pulsing crimson low-HP danger vignette when player.hp === 1!
    if (world.screen === 'playing' && world.player.hp === 1) {
      const pulse = 0.5 + 0.5 * Math.sin(world.time * 7.2);
      const lowHpGrad = ctx.createRadialGradient(
        VIEW_W * 0.5,
        VIEW_H * 0.5,
        VIEW_H * 0.34,
        VIEW_W * 0.5,
        VIEW_H * 0.5,
        VIEW_W * 0.66
      );
      lowHpGrad.addColorStop(0, 'rgba(185, 20, 28, 0)');
      lowHpGrad.addColorStop(0.7, `rgba(175, 18, 26, ${0.12 + pulse * 0.12})`);
      lowHpGrad.addColorStop(1, `rgba(195, 22, 34, ${0.32 + pulse * 0.24})`);
      ctx.fillStyle = lowHpGrad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // 3. Pre-baked 128x128 12fps Celluloid Film Grain tiled at 0.045 opacity!
    const f = Math.floor(world.time * 12);
    if (this.grainCanvas) {
      if (!this.grainPattern || this.grainPatternCtx !== ctx) {
        this.grainPattern = ctx.createPattern(this.grainCanvas, 'repeat');
        this.grainPatternCtx = ctx;
      }
      if (this.grainPattern) {
        const ox = ((f * 53 + 17) % 128 + 128) % 128;
        const oy = ((f * 97 + 31) % 128 + 128) % 128;
        ctx.save();
        ctx.globalAlpha = 0.045;
        ctx.translate(-ox, -oy);
        ctx.fillStyle = this.grainPattern;
        ctx.fillRect(0, 0, VIEW_W + 128, VIEW_H + 128);
        ctx.restore();
      }
    }

    // 4. Warm sepia theater vignette
    const grad = ctx.createRadialGradient(
      VIEW_W * 0.5,
      VIEW_H * 0.5,
      VIEW_H * 0.42,
      VIEW_W * 0.5,
      VIEW_H * 0.5,
      VIEW_W * 0.68
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(18, 12, 8, 0.52)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // 5. Subtle 1930s vertical film scratches (updating at 12fps)
    ctx.strokeStyle = 'rgba(247, 235, 210, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const sx = (((f * 137 + i * 419) * 29) % VIEW_W + VIEW_W) % VIEW_W;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + (i - 1) * 4, VIEW_H);
      ctx.stroke();
    }

    // Tiny celluloid dust specks
    ctx.fillStyle = 'rgba(27, 20, 16, 0.2)';
    for (let i = 0; i < 6; i++) {
      const dx = (((f * 73 + i * 251) * 37) % VIEW_W + VIEW_W) % VIEW_W;
      const dy = (((f * 91 + i * 163) * 19) % VIEW_H + VIEW_H) % VIEW_H;
      ctx.fillRect(dx, dy, 2, 2);
    }

    // 6. Rounded 1930s Cinema Projector Frame Corners!
    ctx.fillStyle = '#0c0806';
    ctx.beginPath();
    ctx.rect(0, 0, VIEW_W, VIEW_H);
    this.roundRectPath(ctx, 2, 2, VIEW_W - 4, VIEW_H - 4, 28);
    ctx.fill('evenodd');

    // Subtle warm aperture rim highlight
    ctx.strokeStyle = 'rgba(247, 235, 210, 0.14)';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, 3, 3, VIEW_W - 6, VIEW_H - 6, 27);
    ctx.stroke();

    ctx.restore();
  }

  private drawIrisMask(ctx: CanvasRenderingContext2D, world: WorldState): void {
    ctx.save();
    ctx.fillStyle = '#0f0a08';
    ctx.beginPath();
    ctx.rect(0, 0, VIEW_W, VIEW_H);
    const r = Math.max(0, world.irisRadius);
    ctx.arc(VIEW_W * 0.5, VIEW_H * 0.5, r, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.restore();
  }

  private drawStar(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    spikes: number,
    outerR: number,
    innerR: number,
    fill: string,
    stroke: string
  ): void {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  private roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  private roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    ctx.beginPath();
    this.roundRectPath(ctx, x, y, w, h, r);
  }
}
