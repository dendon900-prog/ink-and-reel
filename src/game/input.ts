import { InputState } from './types';

export class InputManager {
  private keys = new Set<string>();
  private touch = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
  };
  private queued = {
    jumpPressed: false,
    jumpReleased: false,
    slashPressed: false,
    parryPressed: false,
    dashPressed: false,
    blastPressed: false,
    healPressed: false,
  };

  private prevJump = false;

  constructor() {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
  }

  public destroy(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      [
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Space',
        'KeyA',
        'KeyD',
        'KeyW',
        'KeyS',
        'KeyJ',
        'KeyK',
        'KeyL',
        'KeyZ',
        'KeyX',
        'KeyC',
        'KeyV',
        'KeyU',
        'KeyH',
        'ShiftLeft',
        'ShiftRight',
      ].includes(code)
    ) {
      e.preventDefault();
    }
    if (this.keys.has(code)) return;
    this.keys.add(code);

    if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') {
      this.queued.jumpPressed = true;
    }
    if (code === 'KeyJ' || code === 'KeyZ') {
      this.queued.slashPressed = true;
    }
    if (code === 'KeyK' || code === 'KeyX') {
      this.queued.parryPressed = true;
    }
    if (code === 'KeyL' || code === 'ShiftLeft' || code === 'ShiftRight') {
      this.queued.dashPressed = true;
    }
    if (code === 'KeyU' || code === 'KeyC') {
      this.queued.blastPressed = true;
    }
    if (code === 'KeyH' || code === 'KeyV') {
      this.queued.healPressed = true;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    const code = e.code;
    this.keys.delete(code);
    if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') {
      this.queued.jumpReleased = true;
    }
  };

  // Touch joystick API (normalized -1..1)
  public setStick(dx: number, dy: number): void {
    this.touch.left = dx < -0.25;
    this.touch.right = dx > 0.25;
    this.touch.up = dy < -0.45;
    this.touch.down = dy > 0.42;
  }

  public setTouchButton(btn: 'jump' | 'slash' | 'parry' | 'dash' | 'blast' | 'heal', down: boolean): void {
    if (btn === 'jump') {
      if (down && !this.touch.jump) this.queued.jumpPressed = true;
      if (!down && this.touch.jump) this.queued.jumpReleased = true;
      this.touch.jump = down;
    } else if (down) {
      if (btn === 'slash') this.queued.slashPressed = true;
      if (btn === 'parry') this.queued.parryPressed = true;
      if (btn === 'dash') this.queued.dashPressed = true;
      if (btn === 'blast') this.queued.blastPressed = true;
      if (btn === 'heal') this.queued.healPressed = true;
    }
  }

  public poll(): InputState {
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.touch.left;
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD') || this.touch.right;
    const up = this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.touch.up;
    const down = this.keys.has('ArrowDown') || this.keys.has('KeyS') || this.touch.down;
    const jump = this.keys.has('Space') || this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.touch.jump;

    const state: InputState = {
      left,
      right,
      up,
      down,
      jump,
      jumpPressed: this.queued.jumpPressed || (jump && !this.prevJump),
      jumpReleased: this.queued.jumpReleased || (!jump && this.prevJump),
      slashPressed: this.queued.slashPressed,
      parryPressed: this.queued.parryPressed,
      dashPressed: this.queued.dashPressed,
      blastPressed: this.queued.blastPressed,
      healPressed: this.queued.healPressed,
    };

    this.prevJump = jump;
    this.queued.jumpPressed = false;
    this.queued.jumpReleased = false;
    this.queued.slashPressed = false;
    this.queued.parryPressed = false;
    this.queued.dashPressed = false;
    this.queued.blastPressed = false;
    this.queued.healPressed = false;
    return state;
  }
}
