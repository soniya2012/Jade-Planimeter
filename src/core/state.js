/**
 * Game State Machine
 * Manages screen visibility and transitions between menu, gameplay, and overlays.
 */

export const GAME_STATES = Object.freeze({
  MENU: "MENU",
  INSTRUCTIONS: "INSTRUCTIONS",
  LEVEL_SELECT: "LEVEL_SELECT",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  VICTORY: "VICTORY",
  FINAL_VICTORY: "FINAL_VICTORY",
  GAME_OVER: "GAME_OVER",
});

export class StateManager {
  constructor(screens) {
    this.screens = screens;
    this.current = GAME_STATES.MENU;
    this.listeners = new Set();
  }

  onChange(callback) {
    this.listeners.add(callback);
  }

  setState(nextState) {
    if (!Object.values(GAME_STATES).includes(nextState)) {
      throw new Error(`Invalid game state: ${nextState}`);
    }

    const prevState = this.current;
    this.current = nextState;
    this.#syncOverlays();

    for (const listener of this.listeners) {
      listener(nextState, prevState);
    }
  }

  is(state) {
    return this.current === state;
  }

  #syncOverlays() {
    const {
      menu,
      instructions,
      levelSelect,
      hud,
      pause,
      victory,
      finalVictory,
      gameOver,
    } = this.screens;

    const toggle = (el, active) => {
      if (el) {
        el.classList.toggle("is-active", Boolean(active));
      }
    };

    toggle(menu, this.current === GAME_STATES.MENU);
    toggle(instructions, this.current === GAME_STATES.INSTRUCTIONS);
    toggle(levelSelect, this.current === GAME_STATES.LEVEL_SELECT);
    toggle(
      hud,
      this.current === GAME_STATES.PLAYING ||
        this.current === GAME_STATES.PAUSED ||
        this.current === GAME_STATES.VICTORY ||
        this.current === GAME_STATES.FINAL_VICTORY ||
        this.current === GAME_STATES.GAME_OVER
    );
    toggle(pause, this.current === GAME_STATES.PAUSED);
    toggle(victory, this.current === GAME_STATES.VICTORY);
    toggle(finalVictory, this.current === GAME_STATES.FINAL_VICTORY);
    toggle(gameOver, this.current === GAME_STATES.GAME_OVER);
  }
}
