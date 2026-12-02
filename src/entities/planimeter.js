/**
 * Two-Node Jade Planimeter Entity
 * Tracks the cursor, traced polygon vertices, closed state, and
 * computes two-link inverse kinematics for the articulated planimeter arm.
 */

import {
  calculateShoelaceArea,
  pointsEqual,
  wouldSelfIntersect,
} from "../math/geometry.js";

export class JadePlanimeter {
  constructor() {
    this.cursor = { col: 1, row: 1 };
    this.hovered = null;
    this.vertices = [];
    this.isClosed = false;
    this.visualStylus = { x: 0, y: 0, initialized: false };
    this.lastFeedback = "";
  }

  reset(startCol = 1, startRow = 1, grid = null) {
    this.cursor = { col: startCol, row: startRow };
    this.hovered = null;
    this.vertices = [];
    this.isClosed = false;
    this.lastFeedback = "Select a starting grid stone to begin tracing.";

    if (grid) {
      const pt = grid.gridToScreen(startCol, startRow);
      this.visualStylus = { x: pt.x, y: pt.y, initialized: true };
    } else {
      this.visualStylus.initialized = false;
    }
  }

  moveCursor(dCol, dRow, grid) {
    const nextCol = Math.max(0, Math.min(grid.cols - 1, this.cursor.col + dCol));
    const nextRow = Math.max(0, Math.min(grid.rows - 1, this.cursor.row + dRow));
    this.cursor = { col: nextCol, row: nextRow };
  }

  setCursor(col, row, grid) {
    if (grid.isInside(col, row)) {
      this.cursor = { col, row };
    }
  }

  updateVisuals(dt, grid) {
    const target = grid.gridToScreen(this.cursor.col, this.cursor.row);
    if (!this.visualStylus.initialized) {
      this.visualStylus = { x: target.x, y: target.y, initialized: true };
      return;
    }

    const blend = 1 - Math.exp(-18 * dt);
    this.visualStylus.x += (target.x - this.visualStylus.x) * blend;
    this.visualStylus.y += (target.y - this.visualStylus.y) * blend;
  }

  getArea() {
    return calculateShoelaceArea(this.vertices);
  }

  getPreviewArea() {
    if (this.isClosed) return this.getArea();
    if (this.vertices.length < 2) return 0;

    const previewTarget = this.hovered ?? this.cursor;
    const alreadyExists = this.vertices.some((v) => pointsEqual(v, previewTarget));
    if (alreadyExists) {
      return this.vertices.length >= 3 ? this.getArea() : 0;
    }
    return calculateShoelaceArea([...this.vertices, previewTarget]);
  }

  /**
   * Attempts to add a vertex at (col, row), undo the last vertex if clicked again,
   * or close the polygon if clicking the start vertex with >= 3 points.
   */
  interactAt(col, row) {
    if (this.isClosed) {
      return {
        ok: false,
        action: "already_closed",
        message: "Boundary already sealed. Press R or Restart to trace anew.",
      };
    }

    const pt = { col, row };

    // Clicking start vertex closes the polygon when at least 3 vertices exist
    if (this.vertices.length >= 3 && pointsEqual(pt, this.vertices[0])) {
      return this.closeLoop();
    }

    // Clicking the latest vertex undoes it
    if (
      this.vertices.length > 0 &&
      pointsEqual(pt, this.vertices[this.vertices.length - 1])
    ) {
      return this.undoVertex();
    }

    // Disallow revisiting an interior vertex
    if (this.vertices.some((v) => pointsEqual(v, pt))) {
      return {
        ok: false,
        action: "duplicate",
        message: "That stone node is already part of your boundary.",
      };
    }

    if (wouldSelfIntersect(this.vertices, pt, false)) {
      return {
        ok: false,
        action: "intersect",
        message: "Path cannot cross itself. Choose another stone.",
      };
    }

    this.vertices.push(pt);
    const area = this.getArea();
    const message =
      this.vertices.length < 3
        ? `Placed node ${this.vertices.length}. Place at least 3 nodes to form a boundary.`
        : `Traced ${this.vertices.length} nodes (preview area: ${area}). Click start seal or press Enter to close.`;

    this.lastFeedback = message;
    return { ok: true, action: "added", message };
  }

  undoVertex() {
    if (this.isClosed) {
      this.isClosed = false;
      this.lastFeedback = "Seal opened. Continue tracing or adjust your boundary.";
      return { ok: true, action: "reopened", message: this.lastFeedback };
    }

    if (this.vertices.length === 0) {
      return { ok: false, action: "empty", message: "No nodes to undo yet." };
    }

    this.vertices.pop();
    this.lastFeedback =
      this.vertices.length === 0
        ? "Path cleared. Select a starting stone."
        : `Removed last node (${this.vertices.length} remaining).`;
    return { ok: true, action: "undone", message: this.lastFeedback };
  }

  closeLoop() {
    if (this.isClosed) {
      return { ok: true, action: "closed", message: "Boundary sealed." };
    }

    if (this.vertices.length < 3) {
      return {
        ok: false,
        action: "too_few",
        message: "Need at least 3 stone nodes before sealing a boundary.",
      };
    }

    if (wouldSelfIntersect(this.vertices, this.vertices[0], true)) {
      return {
        ok: false,
        action: "intersect_close",
        message: "Closing directly to the start node would cross your path. Undo or add a corner.",
      };
    }

    this.isClosed = true;
    const area = this.getArea();
    this.lastFeedback = `Boundary sealed! Enclosed area: ${area} sq units.`;
    return { ok: true, action: "closed", area, message: this.lastFeedback };
  }

  /**
   * Computes the mechanical two-node linkage positions:
   * Fixed Anchor Pivot -> Articulated Elbow Joint -> Moving Tracing Stylus.
   */
  solveTwoNodeArm(grid) {
    const anchorX = Math.max(26, grid.originX - grid.cellSize * 1.15);
    const anchorY = grid.originY + grid.height * 0.52;
    const stylusX = this.visualStylus.x;
    const stylusY = this.visualStylus.y;

    const maxSpan = Math.hypot(
      grid.originX + grid.width - anchorX,
      grid.height * 0.55
    );
    const link1 = Math.max(90, maxSpan * 0.58);
    const link2 = Math.max(90, maxSpan * 0.56);

    const dx = stylusX - anchorX;
    const dy = stylusY - anchorY;
    const rawDist = Math.hypot(dx, dy);
    const minDist = Math.abs(link1 - link2) + 8;
    const maxDist = link1 + link2 - 6;
    const dist = Math.max(minDist, Math.min(maxDist, rawDist));

    const baseAngle = Math.atan2(dy, dx);
    const cosA =
      (link1 * link1 + dist * dist - link2 * link2) / (2 * link1 * dist);
    const clampedCos = Math.max(-1, Math.min(1, cosA));
    const offsetAngle = Math.acos(clampedCos);

    // Bend upward for an authentic drafting planimeter silhouette
    const elbowAngle = baseAngle - offsetAngle;
    const elbowX = anchorX + Math.cos(elbowAngle) * link1;
    const elbowY = anchorY + Math.sin(elbowAngle) * link1;

    return {
      anchor: { x: anchorX, y: anchorY },
      elbow: { x: elbowX, y: elbowY },
      stylus: { x: stylusX, y: stylusY },
    };
  }
}
