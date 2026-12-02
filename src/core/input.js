/**
 * Unified Input Handler
 * Supports mouse hover/click on canvas plus keyboard controls
 * (Arrow keys, WASD, Space, Enter, Backspace, R, Escape).
 */

export class InputManager {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.pointer = { x: -1, y: -1, inside: false };

    this.#bindEvents();
  }

  #getCanvasCoords(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  #bindEvents() {
    this.canvas.addEventListener("mousemove", (event) => {
      const pos = this.#getCanvasCoords(event);
      this.pointer.x = pos.x;
      this.pointer.y = pos.y;
      this.pointer.inside = true;
      this.callbacks.onPointerMove?.(pos.x, pos.y);
    });

    this.canvas.addEventListener("mouseleave", () => {
      this.pointer.inside = false;
      this.callbacks.onPointerLeave?.();
    });

    this.canvas.addEventListener("click", (event) => {
      const pos = this.#getCanvasCoords(event);
      this.callbacks.onPointerClick?.(pos.x, pos.y);
    });

    window.addEventListener("keydown", (event) => {
      const key = event.key;

      // Prevent arrow/space/enter page scroll or focused-button re-trigger during active gameplay
      if (
        [
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          " ",
          "Enter",
        ].includes(key)
      ) {
        if (this.callbacks.shouldCaptureKeys?.()) {
          event.preventDefault();
        }
      }

      if (key === "ArrowUp" || key === "w" || key === "W") {
        this.callbacks.onMoveCursor?.(0, -1);
      } else if (key === "ArrowDown" || key === "s" || key === "S") {
        this.callbacks.onMoveCursor?.(0, 1);
      } else if (key === "ArrowLeft" || key === "a" || key === "A") {
        this.callbacks.onMoveCursor?.(-1, 0);
      } else if (key === "ArrowRight" || key === "d" || key === "D") {
        this.callbacks.onMoveCursor?.(1, 0);
      } else if (key === " ") {
        this.callbacks.onPlaceVertex?.();
      } else if (key === "Enter") {
        this.callbacks.onConfirmOrClose?.();
      } else if (key === "Backspace") {
        this.callbacks.onUndo?.();
      } else if (key === "r" || key === "R") {
        this.callbacks.onRestart?.();
      } else if (key === "Escape") {
        this.callbacks.onPauseToggle?.();
      }
    });
  }
}
