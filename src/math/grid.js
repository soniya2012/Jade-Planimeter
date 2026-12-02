/**
 * Coordinate Grid System
 * Computes responsive grid layout inside the canvas and converts between
 * integer grid coordinates (col, row) and screen pixel positions (x, y).
 */

export class TerraceGrid {
  constructor(cols = 8, rows = 6) {
    this.cols = cols;
    this.rows = rows;
    this.cellSize = 64;
    this.originX = 0;
    this.originY = 0;
    this.width = 0;
    this.height = 0;
  }

  configure(cols, rows) {
    this.cols = cols;
    this.rows = rows;
  }

  updateLayout(canvasWidth, canvasHeight) {
    const hudTopReserve = Math.min(120, Math.max(88, canvasHeight * 0.14));
    const hintBottomReserve = Math.min(82, Math.max(62, canvasHeight * 0.1));
    const sidePadding = Math.min(110, Math.max(48, canvasWidth * 0.1));

    const availW = Math.max(220, canvasWidth - sidePadding * 2);
    const availH = Math.max(180, canvasHeight - hudTopReserve - hintBottomReserve);

    const rawCell = Math.min(
      availW / Math.max(1, this.cols - 1),
      availH / Math.max(1, this.rows - 1)
    );

    this.cellSize = Math.max(32, Math.min(84, Math.floor(rawCell)));
    this.width = (this.cols - 1) * this.cellSize;
    this.height = (this.rows - 1) * this.cellSize;

    // Slight right bias leaves room for the mechanical anchor pivot on the left
    const extraX = Math.max(0, canvasWidth - this.width);
    this.originX = Math.round(extraX * 0.54);
    this.originY = Math.round(
      hudTopReserve + (availH - this.height) * 0.5
    );
  }

  isInside(col, row) {
    return col >= 0 && col < this.cols && row >= 0 && row < this.rows;
  }

  gridToScreen(col, row) {
    return {
      x: this.originX + col * this.cellSize,
      y: this.originY + row * this.cellSize,
    };
  }

  screenToNearestGrid(screenX, screenY, maxDistance = this.cellSize * 0.44) {
    const col = Math.round((screenX - this.originX) / this.cellSize);
    const row = Math.round((screenY - this.originY) / this.cellSize);

    if (!this.isInside(col, row)) {
      return null;
    }

    const pt = this.gridToScreen(col, row);
    const dist = Math.hypot(screenX - pt.x, screenY - pt.y);
    return dist <= maxDistance ? { col, row } : null;
  }
}
