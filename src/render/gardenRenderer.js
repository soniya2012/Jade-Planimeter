/**
 * Imperial Garden Environment Renderer
 * Draws ancient Chinese terrace gardens tailored to each of the 5 levels:
 * terrace (L1), moonlit (L2), bamboo (L3), bridge (L4), and sanctum (L5).
 */

const THEME_PALETTES = {
  terrace: {
    inner: "#183329",
    mid: "#10221c",
    outer: "#091410",
    stoneTop: "#1b362c",
    stoneBottom: "#12261f",
    path: "rgba(30, 58, 47, 0.72)",
    tile: "rgba(218, 178, 92, 0.05)",
    border: "rgba(207, 162, 72, 0.68)",
  },
  moonlit: {
    inner: "#122521",
    mid: "#0b1815",
    outer: "#060d0b",
    stoneTop: "#152a24",
    stoneBottom: "#0e1d19",
    path: "rgba(25, 48, 40, 0.65)",
    tile: "rgba(130, 185, 165, 0.045)",
    border: "rgba(207, 162, 72, 0.68)",
  },
  bamboo: {
    inner: "#153024",
    mid: "#0d2018",
    outer: "#07120d",
    stoneTop: "#173226",
    stoneBottom: "#10221a",
    path: "rgba(26, 62, 46, 0.68)",
    tile: "rgba(110, 210, 165, 0.05)",
    border: "rgba(207, 162, 72, 0.72)",
  },
  bridge: {
    inner: "#1a2b25",
    mid: "#111c19",
    outer: "#080f0d",
    stoneTop: "#1b2e28",
    stoneBottom: "#111f1b",
    path: "rgba(42, 46, 38, 0.68)",
    tile: "rgba(232, 166, 86, 0.05)",
    border: "rgba(232, 180, 88, 0.75)",
  },
  sanctum: {
    inner: "#182c26",
    mid: "#0e1b18",
    outer: "#060b0a",
    stoneTop: "#193029",
    stoneBottom: "#0d1b17",
    path: "rgba(36, 56, 48, 0.72)",
    tile: "rgba(243, 216, 140, 0.055)",
    border: "rgba(243, 216, 140, 0.85)",
  },
};

export function renderGardenBackdrop(ctx, width, height, grid, level, time) {
  const palette = THEME_PALETTES[level.theme] || THEME_PALETTES.terrace;
  ctx.save();

  // 1. Courtyard stone gradient base
  const bgGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.48,
    40,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.75
  );
  bgGrad.addColorStop(0, palette.inner);
  bgGrad.addColorStop(0.58, palette.mid);
  bgGrad.addColorStop(1, palette.outer);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Flagstone courtyard tiling
  ctx.strokeStyle = palette.tile;
  ctx.lineWidth = 1;
  const tile = 56;
  for (let x = 0; x < width; x += tile) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += tile) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // 3. Raised stone terrace platform beneath the grid
  const pad = Math.max(26, grid.cellSize * 0.58);
  const terraceX = grid.originX - pad;
  const terraceY = grid.originY - pad;
  const terraceW = grid.width + pad * 2;
  const terraceH = grid.height + pad * 2;

  // Stone garden pathways leading into the terrace
  ctx.fillStyle = palette.path;
  const pathWidth = Math.min(82, grid.cellSize * 1.12);
  ctx.fillRect(
    grid.originX + grid.width * 0.5 - pathWidth * 0.5,
    0,
    pathWidth,
    height
  );
  ctx.fillRect(
    0,
    grid.originY + grid.height * 0.5 - pathWidth * 0.5,
    width,
    pathWidth
  );

  // Outer terrace shadow & slate surface
  ctx.fillStyle = "rgba(0, 0, 0, 0.44)";
  drawRoundedRect(ctx, terraceX + 6, terraceY + 8, terraceW, terraceH, 16);
  ctx.fill();

  const stoneGrad = ctx.createLinearGradient(
    terraceX,
    terraceY,
    terraceX + terraceW,
    terraceY + terraceH
  );
  stoneGrad.addColorStop(0, palette.stoneTop);
  stoneGrad.addColorStop(1, palette.stoneBottom);
  ctx.fillStyle = stoneGrad;
  drawRoundedRect(ctx, terraceX, terraceY, terraceW, terraceH, 16);
  ctx.fill();

  // Golden & jade double imperial border around the terrace
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, terraceX, terraceY, terraceW, terraceH, 16);
  ctx.stroke();

  ctx.strokeStyle = "rgba(75, 201, 161, 0.25)";
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, terraceX + 7, terraceY + 7, terraceW - 14, terraceH - 14, 11);
  ctx.stroke();

  drawCornerFretwork(ctx, terraceX, terraceY, 1, 1);
  drawCornerFretwork(ctx, terraceX + terraceW, terraceY, -1, 1);
  drawCornerFretwork(ctx, terraceX, terraceY + terraceH, 1, -1);
  drawCornerFretwork(ctx, terraceX + terraceW, terraceY + terraceH, -1, -1);

  // 4. Theme-specific architectural details outside the terrace
  if (level.theme === "terrace") {
    drawLotusAccents(ctx, width, terraceX, terraceY, terraceW, terraceH, time);
  } else if (level.theme === "bamboo") {
    drawBambooStalks(ctx, width, terraceX, terraceY, terraceW, terraceH, time);
  } else if (level.theme === "bridge") {
    drawImperialLanterns(ctx, terraceX, terraceY, terraceW, terraceH, time, "#e8633f");
  } else if (level.theme === "sanctum") {
    drawImperialLanterns(ctx, terraceX, terraceY, terraceW, terraceH, time, "#f3d88c");
    drawSanctumMedallions(ctx, width, terraceX, terraceY, terraceW, terraceH, time);
  } else {
    drawImperialLanterns(ctx, terraceX, terraceY, terraceW, terraceH, time, "#d9923b");
  }

  ctx.restore();
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCornerFretwork(ctx, x, y, dirX, dirY) {
  ctx.save();
  ctx.strokeStyle = "#f3d88c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + dirX * 14, y + dirY * 28);
  ctx.lineTo(x + dirX * 14, y + dirY * 14);
  ctx.lineTo(x + dirX * 28, y + dirY * 14);
  ctx.stroke();
  ctx.restore();
}

function drawLotusAccents(ctx, viewW, tx, ty, tw, th, time) {
  const spots = [
    { x: tx - 28, y: ty + 32 },
    { x: tx + tw + 28, y: ty + 32 },
    { x: tx - 28, y: ty + th - 32 },
    { x: tx + tw + 28, y: ty + th - 32 },
  ];

  for (let i = 0; i < spots.length; i++) {
    const s = spots[i];
    if (s.x < 16 || s.x > viewW - 16) continue;
    const pulse = 1 + Math.sin(time * 1.4 + i) * 0.08;

    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(pulse, pulse);

    ctx.fillStyle = "rgba(42, 134, 104, 0.35)";
    ctx.strokeStyle = "rgba(123, 224, 190, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0.25, Math.PI * 2 - 0.15);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(243, 216, 140, 0.7)";
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBambooStalks(ctx, viewW, tx, ty, tw, th, time) {
  const groups = [
    { x: tx - 26, y: ty + 20 },
    { x: tx + tw + 26, y: ty + 20 },
    { x: tx - 26, y: ty + th - 20 },
    { x: tx + tw + 26, y: ty + th - 20 },
  ];

  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    if (g.x < 16 || g.x > viewW - 16) continue;
    const sway = Math.sin(time * 1.5 + i) * 2.5;

    ctx.save();
    ctx.strokeStyle = "rgba(75, 201, 161, 0.42)";
    ctx.lineWidth = 3;
    for (let s = -1; s <= 1; s += 2) {
      ctx.beginPath();
      ctx.moveTo(g.x + s * 6, g.y + 24);
      ctx.lineTo(g.x + s * 6 + sway, g.y - 24);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawImperialLanterns(ctx, tx, ty, tw, th, time, coreColor) {
  const corners = [
    { x: tx + 14, y: ty - 14 },
    { x: tx + tw - 14, y: ty - 14 },
    { x: tx + 14, y: ty + th + 14 },
    { x: tx + tw - 14, y: ty + th + 14 },
  ];

  for (let i = 0; i < corners.length; i++) {
    const c = corners[i];
    const flicker = 0.85 + Math.sin(time * 3.1 + i * 1.7) * 0.15;

    ctx.save();
    const glow = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, 34);
    glow.addColorStop(0, `rgba(245, 188, 86, ${0.42 * flicker})`);
    glow.addColorStop(1, "rgba(245, 188, 86, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = coreColor;
    ctx.strokeStyle = "#f3d88c";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawSanctumMedallions(ctx, viewW, tx, ty, tw, th, time) {
  const leftX = tx - 28;
  const rightX = tx + tw + 28;
  const midY = ty + th * 0.5;
  for (const x of [leftX, rightX]) {
    if (x < 18 || x > viewW - 18) continue;
    ctx.save();
    ctx.translate(x, midY);
    ctx.rotate(time * 0.25);
    ctx.strokeStyle = "rgba(243, 216, 140, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(-7, -7, 14, 14);
    ctx.restore();
  }
}
