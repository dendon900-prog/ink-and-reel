import './style.css';
import appIconUrl from './assets/app_icon.png';
import { CartoonAudio } from './game/audio';
import { computeRank, stepWorld } from './game/engine';
import { InputManager } from './game/input';
import { CartoonRenderer } from './game/renderer';
import { ALL_CHARMS, CHARM_DEFS, loadSaveData, recordVictory, saveSaveData, setSavedDifficulty } from './game/storage';
import { CharmId, DifficultyMode, GameScreen, SaveData, WorldState } from './game/types';
import { createWorld } from './game/world';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

const titleEmblem = document.getElementById('title-emblem') as HTMLImageElement;
titleEmblem.src = appIconUrl;

const overlayTitle = document.getElementById('overlay-title')!;
const overlayPause = document.getElementById('overlay-pause')!;
const overlayVictory = document.getElementById('overlay-victory')!;
const overlayGameover = document.getElementById('overlay-gameover')!;
const overlayCharms = document.getElementById('overlay-charms')!;
const topActions = document.getElementById('top-actions')!;
const touchControls = document.getElementById('touch-controls')!;
const btnBenchCharms = document.getElementById('btn-bench-charms')!;

const btnMute = document.getElementById('btn-mute')!;
const btnTouchToggle = document.getElementById('btn-touch-toggle')!;
const tbtnBlast = document.getElementById('tbtn-blast')!;
const tbtnHeal = document.getElementById('tbtn-heal')!;
const tbtnDash = document.getElementById('tbtn-dash')!;
const tbtnParry = document.getElementById('tbtn-parry')!;

const btnDiffNormal = document.getElementById('btn-diff-normal')!;
const btnDiffExpert = document.getElementById('btn-diff-expert')!;
const titleCharmCount = document.getElementById('title-charm-count')!;
const titleRecords = document.getElementById('title-records')!;
const charmsListEl = document.getElementById('charms-list')!;

const audio = new CartoonAudio();
const input = new InputManager();
const renderer = new CartoonRenderer();

let saveData: SaveData = loadSaveData();
const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
let showTouchOverlay = isTouchDevice;

let world: WorldState = createWorld(false, saveData.difficulty, saveData.equippedCharms, saveData.unlockedCharms);
world.screen = 'title';
world.irisRadius = 1500;
let lastBossMode = false;
let prevScreen: GameScreen = world.screen;
let charmReturnScreen: GameScreen = 'title';
let victoryRecordedForRun = false;

function syncSaveUI(): void {
  btnDiffNormal.classList.toggle('active', saveData.difficulty === 'normal');
  btnDiffExpert.classList.toggle('active', saveData.difficulty === 'expert');
  titleCharmCount.textContent = `${saveData.equippedCharms.length}/2`;

  if (saveData.victories > 0 || saveData.totalParries > 0) {
    titleRecords.classList.remove('hidden');
    const bestTime =
      saveData.bestTimeBoss !== null
        ? `${Math.floor(saveData.bestTimeBoss / 60)}:${Math.floor(saveData.bestTimeBoss % 60)
            .toString()
            .padStart(2, '0')}`
        : '—';
    titleRecords.innerHTML = `
      <div>Сюжет: <strong>${saveData.bestRankStory ?? '—'}</strong> • Босс: <strong>${saveData.bestRankBoss ?? '—'}</strong></div>
      <div>Лучшее время: <strong>${bestTime}</strong> • Парир.: <strong>${saveData.totalParries}</strong></div>
    `;
  } else {
    titleRecords.classList.add('hidden');
  }
}

function renderCharmsModal(): void {
  // Merge any charms discovered during current live run into saveData
  const unlocked = new Set<CharmId>([...saveData.unlockedCharms, ...world.unlockedCharms]);
  saveData.unlockedCharms = Array.from(unlocked);
  saveSaveData(saveData);

  const hints: Record<CharmId, string> = {
    rubber_boots: 'Доступен с начала игры',
    golden_reel: 'Спрятан высоко в Кинобудке',
    crimson_counter: 'Награда за победу над Бароном Тромбоном',
  };

  charmsListEl.innerHTML = '';
  for (const id of ALL_CHARMS) {
    const def = CHARM_DEFS[id];
    const isUnlocked = unlocked.has(id);
    const isEquipped = saveData.equippedCharms.includes(id);

    const row = document.createElement('div');
    row.className = `charm-row${isEquipped ? ' equipped' : ''}${!isUnlocked ? ' locked' : ''}`;
    row.innerHTML = `
      <div class="charm-gem" style="background:${def.color}">${isUnlocked ? '✦' : '🔒'}</div>
      <div class="charm-info">
        <div class="charm-name">${def.name}</div>
        <div class="charm-desc">${isUnlocked ? def.shortDesc : hints[id]}</div>
      </div>
      <div class="charm-state">${isEquipped ? 'НАДЕТ' : isUnlocked ? 'НАДЕТЬ' : 'ЗАКРЫТ'}</div>
    `;
    if (isUnlocked) {
      row.addEventListener('click', () => {
        if (saveData.equippedCharms.includes(id)) {
          saveData.equippedCharms = saveData.equippedCharms.filter((c) => c !== id);
        } else {
          if (saveData.equippedCharms.length >= 2) {
            saveData.equippedCharms.shift();
          }
          saveData.equippedCharms.push(id);
        }
        world.equippedCharms = [...saveData.equippedCharms];
        saveSaveData(saveData);
        syncSaveUI();
        renderCharmsModal();
        audio.playCoin();
      });
    }
    charmsListEl.appendChild(row);
  }
}

function openCharmsModal(returnTo: GameScreen): void {
  charmReturnScreen = returnTo;
  if (world.screen === 'playing') {
    world.screen = 'paused';
  }
  overlayTitle.classList.add('hidden');
  overlayPause.classList.add('hidden');
  overlayCharms.classList.remove('hidden');
  renderCharmsModal();
}

function closeCharmsModal(): void {
  overlayCharms.classList.add('hidden');
  world.screen = charmReturnScreen;
  syncOverlays();
}

function syncOverlays(): void {
  const charmsOpen = !overlayCharms.classList.contains('hidden');
  overlayTitle.classList.toggle('hidden', charmsOpen || world.screen !== 'title');
  overlayPause.classList.toggle('hidden', charmsOpen || world.screen !== 'paused');
  overlayVictory.classList.toggle('hidden', world.screen !== 'victory');
  overlayGameover.classList.toggle('hidden', world.screen !== 'gameover');

  const inGame = world.screen === 'playing';
  topActions.classList.toggle('hidden', !inGame);
  touchControls.classList.toggle('hidden', !(inGame && showTouchOverlay));
  if (!inGame) btnBenchCharms.classList.add('hidden');

  if (world.screen === 'victory') {
    const rank = computeRank(world);
    if (!victoryRecordedForRun) {
      victoryRecordedForRun = true;
      saveData = recordVictory(
        saveData,
        world.bossMode,
        rank.grade,
        world.stats.elapsed,
        world.stats.parries,
        world.unlockedCharms
      );
      syncSaveUI();
    }
    document.getElementById('victory-stamp')!.textContent =
      world.difficulty === 'expert' ? 'СНЯТО! KNOCKOUT! • МАСТЕР 1934' : 'СНЯТО! KNOCKOUT!';
    document.getElementById('rank-badge')!.textContent = rank.grade;
    document.getElementById('rank-title')!.textContent = rank.title;
    const mins = Math.floor(world.stats.elapsed / 60);
    const secs = Math.floor(world.stats.elapsed % 60)
      .toString()
      .padStart(2, '0');
    document.getElementById('victory-stats')!.innerHTML = `
      <div class="stat-pill"><span>Время</span><strong>${mins}:${secs}</strong></div>
      <div class="stat-pill"><span>Парирований</span><strong>${world.stats.parries}</strong></div>
      <div class="stat-pill"><span>Макс. комбо</span><strong>${world.stats.maxCombo}×</strong></div>
      <div class="stat-pill"><span>Урона получено</span><strong>${world.stats.damageTaken}</strong></div>
      <div class="stat-pill"><span>Жетоны плёнки</span><strong>${world.stats.coinsCollected}</strong></div>
      <div class="stat-pill"><span>Барон / Тайник</span><strong>${world.stats.miniBossDefeated ? '✓' : '—'} / ${world.stats.secretFound ? '✓' : '—'}</strong></div>
    `;
  }
}

function startGame(bossMode: boolean): void {
  lastBossMode = bossMode;
  victoryRecordedForRun = false;
  world = createWorld(bossMode, saveData.difficulty, [...saveData.equippedCharms], [...saveData.unlockedCharms]);
  world.screen = 'playing';
  audio.unlock();
  audio.setIntensity(bossMode ? 'boss' : 'studio');
  audio.startMusic();
  syncOverlays();
}

function goToTitle(): void {
  audio.stopMusic();
  saveData.unlockedCharms = Array.from(new Set([...saveData.unlockedCharms, ...world.unlockedCharms]));
  saveSaveData(saveData);
  world = createWorld(false, saveData.difficulty, [...saveData.equippedCharms], [...saveData.unlockedCharms]);
  world.screen = 'title';
  world.irisRadius = 1500;
  syncSaveUI();
  syncOverlays();
}

function setDiff(d: DifficultyMode): void {
  saveData = setSavedDifficulty(saveData, d);
  syncSaveUI();
  audio.playCoin();
}

btnDiffNormal.addEventListener('click', () => setDiff('normal'));
btnDiffExpert.addEventListener('click', () => setDiff('expert'));
document.getElementById('btn-open-charms-title')!.addEventListener('click', () => openCharmsModal('title'));
document.getElementById('btn-open-charms-pause')!.addEventListener('click', () => openCharmsModal('paused'));
btnBenchCharms.addEventListener('click', () => openCharmsModal('playing'));
document.getElementById('btn-close-charms')!.addEventListener('click', closeCharmsModal);

// Menu buttons
document.getElementById('btn-play-story')!.addEventListener('click', () => startGame(false));
document.getElementById('btn-play-boss')!.addEventListener('click', () => startGame(true));
document.getElementById('btn-resume')!.addEventListener('click', () => {
  world.screen = 'playing';
  syncOverlays();
});
document.getElementById('btn-restart-pause')!.addEventListener('click', () => startGame(lastBossMode));
document.getElementById('btn-menu-pause')!.addEventListener('click', goToTitle);
document.getElementById('btn-rematch')!.addEventListener('click', () => startGame(true));
document.getElementById('btn-menu-win')!.addEventListener('click', goToTitle);
document.getElementById('btn-retry')!.addEventListener('click', () => startGame(lastBossMode));
document.getElementById('btn-menu-over')!.addEventListener('click', goToTitle);

document.getElementById('btn-pause')!.addEventListener('click', () => {
  if (world.screen === 'playing') {
    world.screen = 'paused';
    syncOverlays();
  }
});

btnMute.addEventListener('click', () => {
  const muted = audio.toggleMute();
  btnMute.textContent = muted ? '🔇' : '🔊';
});

btnTouchToggle.addEventListener('click', () => {
  showTouchOverlay = !showTouchOverlay;
  syncOverlays();
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    if (!overlayCharms.classList.contains('hidden')) {
      closeCharmsModal();
    } else if (world.screen === 'playing') {
      world.screen = 'paused';
      syncOverlays();
    } else if (world.screen === 'paused') {
      world.screen = 'playing';
      syncOverlays();
    }
  } else if (e.code === 'KeyE' && world.screen === 'playing' && world.player.nearBench) {
    openCharmsModal('playing');
  }
});

// --- FLOATING DYNAMIC MULTI-TOUCH VIRTUAL JOYSTICK ---
const joyZone = document.getElementById('joystick-zone')!;
const joyBase = document.getElementById('joystick-base')!;
const joyKnob = document.getElementById('joystick-knob')!;
let joyPointerId: number | null = null;
let joyCenterX = 0;
let joyCenterY = 0;

function updateJoystick(clientX: number, clientY: number): void {
  const maxR = joyBase.offsetWidth * 0.4;
  let dx = clientX - joyCenterX;
  let dy = clientY - joyCenterY;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  input.setStick(dx / maxR, dy / maxR);
}

joyZone.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  audio.unlock();
  joyPointerId = e.pointerId;
  joyZone.setPointerCapture(e.pointerId);

  // Reposition floating joystick smoothly right under the player's left thumb!
  const zoneRect = joyZone.getBoundingClientRect();
  const baseR = joyBase.offsetWidth * 0.5;
  const clampedX = Math.max(baseR + 8, Math.min(zoneRect.width - baseR - 8, e.clientX - zoneRect.left));
  const clampedY = Math.max(baseR + 8, Math.min(zoneRect.height - baseR - 8, e.clientY - zoneRect.top));

  joyBase.style.left = `${clampedX - baseR}px`;
  joyBase.style.top = `${clampedY - baseR}px`;
  joyBase.style.bottom = 'auto';
  joyBase.classList.add('active');

  joyCenterX = zoneRect.left + clampedX;
  joyCenterY = zoneRect.top + clampedY;
  updateJoystick(e.clientX, e.clientY);
});

joyZone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joyPointerId) return;
  e.preventDefault();
  updateJoystick(e.clientX, e.clientY);
});

const resetJoy = (e: PointerEvent) => {
  if (e.pointerId !== joyPointerId) return;
  joyPointerId = null;
  joyBase.classList.remove('active');
  joyBase.style.left = '';
  joyBase.style.top = '';
  joyBase.style.bottom = '';
  joyKnob.style.transform = 'translate(0px, 0px)';
  input.setStick(0, 0);
};
joyZone.addEventListener('pointerup', resetJoy);
joyZone.addEventListener('pointercancel', resetJoy);

// --- MULTI-TOUCH ACTION BUTTONS ---
document.querySelectorAll<HTMLButtonElement>('[data-btn]').forEach((btn) => {
  const action = btn.dataset.btn as 'jump' | 'slash' | 'parry' | 'dash' | 'blast' | 'heal';
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audio.unlock();
    btn.classList.add('pressed');
    btn.setPointerCapture(e.pointerId);
    input.setTouchButton(action, true);
  });
  const release = (e: PointerEvent) => {
    e.preventDefault();
    btn.classList.remove('pressed');
    input.setTouchButton(action, false);
  };
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
});

// Main 60 FPS Animation Loop
let lastTime = performance.now();
function loop(now: number): void {
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  const polled = input.poll();
  stepWorld(world, polled, audio, dt);
  renderer.render(ctx, world);

  if (world.screen !== prevScreen) {
    prevScreen = world.screen;
    syncOverlays();
  }

  // Persist newly discovered charms mid-run
  if (world.unlockedCharms.length > saveData.unlockedCharms.length) {
    saveData.unlockedCharms = Array.from(new Set([...saveData.unlockedCharms, ...world.unlockedCharms]));
    saveData.equippedCharms = [...world.equippedCharms];
    saveSaveData(saveData);
    syncSaveUI();
  }

  // Live contextual mobile UI cues
  if (world.screen === 'playing') {
    btnBenchCharms.classList.toggle('hidden', !world.player.nearBench);
    if (showTouchOverlay) {
      tbtnBlast.classList.toggle('ready', world.player.ink >= 33);
      tbtnHeal.classList.toggle('ready', world.player.ink >= 33 && world.player.hp < world.player.maxHp);
      tbtnDash.classList.toggle('cooling', world.player.dashCooldown > 0.04);
      tbtnParry.classList.toggle('threat-pulse', world.nearbyPinkThreat);
    }
  }

  requestAnimationFrame(loop);
}

syncSaveUI();
syncOverlays();
requestAnimationFrame(loop);
