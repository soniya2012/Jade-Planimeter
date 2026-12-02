/**
 * Gameplay Canvas Renderer
 * Renders the coordinate grid, traced jade polygon, preview segments,
 * two-node articulated planimeter instrument, and counterweight patrols.
 */

import { pointsEqual } from "../math/geometry.js";

export function renderGameplay(
  ctx,
  grid,
  planimeter,
  level,
  counterweights,
  { time, invulnerableTimer = 0, shakeOffset = { x: 0, y: 0 }, effects = null }
) {
  ctx.save();
  ctx.translate(shakeOffset.x, shakeOffset.y);

  // 1. Patrol path previews for counterweights
  if (counterweights.length > 0) {
    renderCounterweightPaths(ctx, grid, counterweights);
  }

  // 2. Grid lines
  renderGridLines(ctx, grid);

  // 3. Traced territory polygon fill & edges
  renderTracedPolygon(ctx, grid, planimeter, level, time);

  // 4. Grid stone intersection points
  renderGridIntersections(ctx, grid, planimeter, time);

  // 5. Moving cracking stone counterweights
  if (counterweights.length > 0) {
    renderCounterweights(ctx, grid, counterweights);
  }

  // 6. Two-node jade planimeter arm & stylus
  renderTwoNodePlanimeter(ctx, grid, planimeter, invulnerableTimer);

  // 7. Particle bursts & ripples
  if (effects) {
    effects.renderForeground(ctx);
  }

  ctx.restore();
}

function renderGridLines(ctx, grid) {
  ctx.save();
  ctx.strokeStyle = "rgba(181, 207, 195, 0.2)";
  ctx.lineWidth = 1.25;

  for (let c = 0; c < grid.cols; c++) {
    const start = grid.gridToScreen(c, 0);
    const end = grid.gridToScreen(c, grid.rows - 1);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  }

  for (let r = 0; r < grid.rows; r++) {
    const start = grid.gridToScreen(0, r);
    const end = grid.gridToScreen(grid.cols - 1, r);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  }
  ctx.restore();
}

function renderTracedPolygon(ctx, grid, planimeter, level, time) {
  const verts = planimeter.vertices;
  if (verts.length === 0) return;

  const previewArea = planimeter.isClosed
    ? planimeter.getArea()
    : planimeter.getPreviewArea();
  const isExactPreview =
    verts.length >= 2 && Math.abs(previewArea - level.targetArea) < 0.001;

  ctx.save();

  if (verts.length >= 3) {
    ctx.beginPath();
    verts.forEach((v, idx) => {
      const p = grid.gridToScreen(v.col, v.row);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();

    ctx.fillStyle = planimeter.isClosed
      ? "rgba(243, 216, 140, 0.28)"
      : isExactPreview
      ? "rgba(243, 216, 140, 0.2)"
      : "rgba(75, 201, 161, 0.16)";
    ctx.fill();
  }

  ctx.strokeStyle =
    planimeter.isClosed || isExactPreview ? "#f3d88c" : "#4bc9a1";
  ctx.lineWidth = planimeter.isClosed ? 3.5 : 3;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.shadowColor = isExactPreview
    ? "rgba(243, 216, 140, 0.65)"
    : "rgba(75, 201, 161, 0.5)";
  ctx.shadowBlur = 10;

  ctx.beginPath();
  verts.forEach((v, idx) => {
    const p = grid.gridToScreen(v.col, v.row);
    if (idx === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  if (planimeter.isClosed) {
    ctx.closePath();
  }
  ctx.stroke();

  if (!planimeter.isClosed) {
    const last = grid.gridToScreen(
      verts[verts.length - 1].col,
      verts[verts.length - 1].row
    );
    const targetNode = planimeter.hovered ?? planimeter.cursor;
    const target = grid.gridToScreen(targetNode.col, targetNode.row);

    ctx.shadowBlur = 0;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -time * 24;
    ctx.strokeStyle = "rgba(243, 216, 140, 0.78)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function renderGridIntersections(ctx, grid, planimeter, time) {
  const startNode = planimeter.vertices[0] ?? null;
  const activeTarget = planimeter.hovered ?? planimeter.cursor;

  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      const pt = grid.gridToScreen(c, r);
      const cellPt = { col: c, row: r };
      const isStart = pointsEqual(cellPt, startNode);
      const isVertex = planimeter.vertices.some((v) => pointsEqual(v, cellPt));
      const isCursor = pointsEqual(cellPt, activeTarget);

      ctx.save();

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isVertex ? 7 : 5, 0, Math.PI * 2);
      ctx.fillStyle = isStart
        ? "#f3d88c"
        : isVertex
        ? "#4bc9a1"
        : "#213f34";
      ctx.fill();

      ctx.lineWidth = 1.6;
      ctx.strokeStyle = isStart
        ? "#fff4cf"
        : isVertex
        ? "#b7f6df"
        : "rgba(207, 162, 72, 0.55)";
      ctx.stroke();

      if (isStart && !planimeter.isClosed && planimeter.vertices.length >= 3) {
        const pulse = 11 + Math.sin(time * 5) * 2.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pulse, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(243, 216, 140, 0.9)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (isCursor && !planimeter.isClosed) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 13, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(123, 224, 190, 0.85)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.restore();
    }
  }
}

function renderTwoNodePlanimeter(ctx, grid, planimeter, invulnerableTimer) {
  const arm = planimeter.solveTwoNodeArm(grid);
  const flashHidden =
    invulnerableTimer > 0 && Math.floor(invulnerableTimer * 14) % 2 === 1;

  ctx.save();
  if (flashHidden) {
    ctx.globalAlpha = 0.45;
  }

  ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(arm.anchor.x + 3, arm.anchor.y + 4);
  ctx.lineTo(arm.elbow.x + 3, arm.elbow.y + 4);
  ctx.lineTo(arm.stylus.x + 3, arm.stylus.y + 4);
  ctx.stroke();

  ctx.strokeStyle = "#cfa248";
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(arm.anchor.x, arm.anchor.y);
  ctx.lineTo(arm.elbow.x, arm.elbow.y);
  ctx.lineTo(arm.stylus.x, arm.stylus.y);
  ctx.stroke();

  ctx.strokeStyle = "#4bc9a1";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(arm.anchor.x, arm.anchor.y);
  ctx.lineTo(arm.elbow.x, arm.elbow.y);
  ctx.lineTo(arm.stylus.x, arm.stylus.y);
  ctx.stroke();

  ctx.fillStyle = "#143d30";
  ctx.strokeStyle = "#f3d88c";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(arm.anchor.x, arm.anchor.y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f3d88c";
  ctx.beginPath();
  ctx.arc(arm.anchor.x, arm.anchor.y, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1b4e3e";
  ctx.strokeStyle = "#f3d88c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(arm.elbow.x, arm.elbow.y, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.shadowColor = "rgba(75, 201, 161, 0.7)";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#7be0be";
  ctx.strokeStyle = "#f3d88c";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(arm.stylus.x, arm.stylus.y, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function renderCounterweightPaths(ctx, grid, counterweights) {
  ctx.save();
  ctx.setLineDash([5, 7]);
  ctx.strokeStyle = "rgba(229, 128, 72, 0.28)";
  ctx.lineWidth = 2;

  for (const cw of counterweights) {
    if (cw.path.length < 2) continue;
    ctx.beginPath();
    cw.path.forEach((pt, idx) => {
      const p = grid.gridToScreen(pt.col, pt.row);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    if (cw.path.length > 2) ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function renderCounterweights(ctx, grid, counterweights) {
  for (const cw of counterweights) {
    const { x, y, radius } = cw.getScreenPosition(grid);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(cw.rotation);

    const aura = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 1.45);
    aura.addColorStop(0, "rgba(235, 110, 64, 0.32)");
    aura.addColorStop(1, "rgba(235, 110, 64, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    const sides = 8;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const px = Math.cos(a) * radius;
      const py = Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = "#3a403d";
    ctx.strokeStyle = "#c99247";
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#f27d4b";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.55, -radius * 0.35);
    ctx.lineTo(-radius * 0.08, 0);
    ctx.lineTo(radius * 0.5, -radius * 0.25);
    ctx.moveTo(-radius * 0.08, 0);
    ctx.lineTo(radius * 0.22, radius * 0.55);
    ctx.stroke();

    ctx.restore();
  }
}
