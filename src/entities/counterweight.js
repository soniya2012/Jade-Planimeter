/**
 * Cracking Stone Counterweight Entity (Level 2)
 * Moves smoothly along predefined grid-space patrol waypoints.
 */

export class StoneCounterweight {
  constructor({ path, speed = 1.6, radiusRatio = 0.28, phase = 0 }) {
    this.path = path;
    this.speed = speed; // grid units per second
    this.radiusRatio = radiusRatio;
    this.segmentIndex = 0;
    this.progress = 0;
    this.rotation = phase;
    this.col = path[0].col;
    this.row = path[0].row;

    if (phase > 0) {
      this.update(phase);
    }
  }

  reset() {
    this.segmentIndex = 0;
    this.progress = 0;
    this.col = this.path[0].col;
    this.row = this.path[0].row;
  }

  update(dt) {
    if (!this.path || this.path.length < 2) return;

    this.rotation += dt * 1.4;
    let remainingMove = this.speed * dt;

    while (remainingMove > 0) {
      const a = this.path[this.segmentIndex];
      const b = this.path[(this.segmentIndex + 1) % this.path.length];
      const segLen = Math.hypot(b.col - a.col, b.row - a.row) || 1;
      const distLeftOnSeg = (1 - this.progress) * segLen;

      if (remainingMove < distLeftOnSeg) {
        this.progress += remainingMove / segLen;
        remainingMove = 0;
      } else {
        remainingMove -= distLeftOnSeg;
        this.progress = 0;
        this.segmentIndex = (this.segmentIndex + 1) % this.path.length;
      }
    }

    const start = this.path[this.segmentIndex];
    const end = this.path[(this.segmentIndex + 1) % this.path.length];
    this.col = start.col + (end.col - start.col) * this.progress;
    this.row = start.row + (end.row - start.row) * this.progress;
  }

  getScreenPosition(grid) {
    const pos = grid.gridToScreen(this.col, this.row);
    return {
      x: pos.x,
      y: pos.y,
      radius: grid.cellSize * this.radiusRatio,
    };
  }
}
