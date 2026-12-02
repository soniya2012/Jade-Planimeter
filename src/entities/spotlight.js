/**
 * Rotating Imperial Watchtower Spotlight (Level 2)
 * Sweeps a restricted visibility cone across the terrace garden.
 */

export class RotatingSpotlight {
  constructor({
    originCol = 4,
    originRow = 3,
    angularSpeed = 0.58,
    fov = Math.PI * 0.42,
    rangeCells = 6.5,
  } = {}) {
    this.originCol = originCol;
    this.originRow = originRow;
    this.angularSpeed = angularSpeed;
    this.fov = fov;
    this.rangeCells = rangeCells;
    this.angle = -Math.PI * 0.25;
  }

  reset() {
    this.angle = -Math.PI * 0.25;
  }

  update(dt) {
    this.angle = (this.angle + this.angularSpeed * dt) % (Math.PI * 2);
  }

  getGeometry(grid) {
    const origin = grid.gridToScreen(this.originCol, this.originRow);
    return {
      x: origin.x,
      y: origin.y,
      angle: this.angle,
      fov: this.fov,
      range: this.rangeCells * grid.cellSize,
    };
  }
}
