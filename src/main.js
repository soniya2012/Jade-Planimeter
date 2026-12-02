/**
 * Jade Planimeter — Main Game Controller
 * Coordinates 5-level progression, scoring & star ratings, timer & accuracy,
 * localStorage persistence, Web Audio chimes, particle effects, and all screens.
 */

import { GAME_STATES, StateManager } from "./core/state.js";
import { InputManager } from "./core/input.js";
import { SoundEngine } from "./core/audio.js";
import {
  computeLiveAccuracy,
  evaluateLevelPerformance,
  formatTime,
  renderStarsText,
} from "./core/scoring.js";
import {
  loadProgress,
  resetAllProgress,
  saveLevelResult,
  setMutedPreference,
  summarizeCampaign,
} from "./core/storage.js";
import { TerraceGrid } from "./math/grid.js";
import { JadePlanimeter } from "./entities/planimeter.js";
import { StoneCounterweight } from "./entities/counterweight.js";
import { RotatingSpotlight } from "./entities/spotlight.js";
import { LEVELS, getNextLevel } from "./levels/levels.js";
import { renderGardenBackdrop } from "./render/gardenRenderer.js";
import { renderGameplay } from "./render/gameRenderer.js";
import { LightingRenderer } from "./render/lightingRenderer.js";
import { EffectsManager } from "./render/effects.js";

function bootGame() {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const initialProgress = loadProgress();
  const sound = new SoundEngine(initialProgress.muted);
  const effects = new EffectsManager();

  const dom = {
    screens: {
      menu: document.getElementById("menu-screen"),
      instructions: document.getElementById("instructions-screen"),
      levelSelect: document.getElementById("level-select-screen"),
      hud: document.getElementById("hud-layer"),
      pause: document.getElementById("pause-screen"),
      victory: document.getElementById("victory-screen"),
      finalVictory: document.getElementById("final-victory-screen"),
      gameOver: document.getElementById("gameover-screen"),
    },
    menuCampaignSummary: document.getElementById("menu-campaign-summary"),
    btnMenuMute: document.getElementById("btn-menu-mute"),
    levelCardsContainer: document.getElementById("level-cards-container"),
    lsCompleted: document.getElementById("ls-completed"),
    lsStars: document.getElementById("ls-stars"),
    lsScore: document.getElementById("ls-score"),
    hud: {
      levelSubtitle: document.getElementById("hud-level-subtitle"),
      levelName: document.getElementById("hud-level-name"),
      targetArea: document.getElementById("hud-target-area"),
      areaPill: document.getElementById("hud-area-pill"),
      currentArea: document.getElementById("hud-current-area"),
      timer: document.getElementById("hud-timer"),
      accuracy: document.getElementById("hud-accuracy"),
      integrityPill: document.getElementById("hud-integrity-pill"),
      integrity: document.getElementById("hud-integrity"),
      feedback: document.getElementById("hud-feedback"),
      btnMute: document.getElementById("btn-hud-mute"),
    },
    victory: {
      stars: document.getElementById("victory-stars"),
      bestBadge: document.getElementById("victory-best-badge"),
      summary: document.getElementById("victory-summary"),
      score: document.getElementById("victory-score"),
      time: document.getElementById("victory-time"),
      accuracy: document.getElementById("victory-accuracy"),
      btnNext: document.getElementById("btn-victory-next"),
    },
    finalVictory: {
      stars: document.getElementById("final-stars"),
      summary: document.getElementById("final-victory-summary"),
      totalScore: document.getElementById("final-total-score"),
      totalStars: document.getElementById("final-total-stars"),
      avgAccuracy: document.getElementById("final-avg-accuracy"),
      levelTime: document.getElementById("final-level-time"),
      breakdown: document.getElementById("final-level-breakdown"),
    },
    gameoverSummary: document.getElementById("gameover-summary"),
  };

  const state = new StateManager(dom.screens);
  const grid = new TerraceGrid(LEVELS[0].cols, LEVELS[0].rows);
  const planimeter = new JadePlanimeter();
  const lightingRenderer = new LightingRenderer();

  let currentLevel = LEVELS[0];
  let counterweights = [];
  let spotlight = null;
  let remainingIntegrity = 0;
  let invulnerableTimer = 0;
  let shakeTimer = 0;
  let elapsedTime = 0;

  // Per-attempt performance metrics
  let levelTimeSec = 0;
  let wrongSeals = 0;
  let undoCount = 0;
  let invalidMoves = 0;
  let hitsTaken = 0;

  let viewport = { width: window.innerWidth, height: window.innerHeight };

  function syncMuteButtons() {
    const label = sound.muted ? "Sound: Muted" : "Sound: On";
    if (dom.btnMenuMute) dom.btnMenuMute.textContent = label;
    if (dom.hud.btnMute) dom.hud.btnMute.textContent = label;
  }

  function handleToggleMute() {
    const nextMuted = sound.toggleMute();
    setMutedPreference(nextMuted);
    syncMuteButtons();
    if (!nextMuted) {
      sound.playUiClick();
    }
  }

  function refreshCampaignUI() {
    const summary = summarizeCampaign(LEVELS);

    if (dom.menuCampaignSummary) {
      dom.menuCampaignSummary.textContent = `Progress: ${summary.completedCount} / ${summary.totalLevels} Levels · ${summary.totalStars} / ${summary.maxStars} ★`;
    }
    if (dom.lsCompleted) {
      dom.lsCompleted.textContent = `${summary.completedCount} / ${summary.totalLevels}`;
    }
    if (dom.lsStars) {
      dom.lsStars.textContent = `${summary.totalStars} / ${summary.maxStars} ★`;
    }
    if (dom.lsScore) {
      dom.lsScore.textContent = summary.totalScore.toLocaleString();
    }

    if (!dom.levelCardsContainer) return;
    dom.levelCardsContainer.innerHTML = "";

    for (const lvl of LEVELS) {
      const rec = summary.levels[String(lvl.id)];
      const starsText = renderStarsText(rec?.stars || 0);
      const isFinal = lvl.id >= 4;

      const card = document.createElement("article");
      card.className = "level-option";

      const recordMarkup = rec?.completed
        ? `<div class="level-record"><span>Best: <strong>${rec.bestScore.toLocaleString()}</strong></span><span>${formatTime(rec.bestTime)}</span></div>`
        : `<div class="level-record"><span>Not surveyed yet</span><span>Par ${lvl.parTime}s</span></div>`;

      card.innerHTML = `
        <div class="level-top-row">
          <span class="level-badge ${isFinal ? "badge-gold" : ""}">Level ${lvl.id}</span>
          <span class="level-stars" aria-label="${rec?.stars || 0} of 3 stars">${starsText}</span>
        </div>
        <h3>${lvl.name}</h3>
        <p>Enclose <strong>${lvl.targetArea} sq units</strong> (${lvl.badge}).</p>
        <ul class="level-meta">
          <li>Grid: ${lvl.cols} × ${lvl.rows}</li>
          <li>Hazards: ${lvl.counterweights.length > 0 ? `${lvl.counterweights.length} Stones + Beam` : "None"}</li>
        </ul>
        ${recordMarkup}
      `;

      const playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.id = `btn-play-level${lvl.id}`;
      playBtn.className = `btn ${lvl.id === 1 ? "btn-primary" : "btn-secondary"}`;
      playBtn.textContent = rec?.completed ? `Replay Level ${lvl.id}` : `Enter Level ${lvl.id}`;
      playBtn.addEventListener("click", () => {
        playBtn.blur();
        sound.playUiClick();
        startLevel(lvl);
      });

      card.appendChild(playBtn);
      dom.levelCardsContainer.appendChild(card);
    }
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;

    viewport = { width, height };
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    grid.updateLayout(width, height);
    if (!planimeter.visualStylus.initialized) {
      const pt = grid.gridToScreen(planimeter.cursor.col, planimeter.cursor.row);
      planimeter.visualStylus = { x: pt.x, y: pt.y, initialized: true };
    }
  }

  function setFeedback(text, tone = "neutral") {
    const el = dom.hud.feedback;
    el.textContent = text;
    el.classList.remove("is-success", "is-warning");
    if (tone === "success") el.classList.add("is-success");
    if (tone === "warning") el.classList.add("is-warning");
  }

  function updateHudStats() {
    const area = planimeter.isClosed
      ? planimeter.getArea()
      : planimeter.getPreviewArea();

    const showArea =
      planimeter.vertices.length >= 3 ||
      (planimeter.vertices.length === 2 && !planimeter.isClosed);

    dom.hud.currentArea.textContent = showArea ? `${area}` : "0";
    dom.hud.areaPill.classList.toggle(
      "is-exact-match",
      showArea && Math.abs(area - currentLevel.targetArea) < 0.001
    );

    dom.hud.timer.textContent = formatTime(levelTimeSec);
    const acc = computeLiveAccuracy({
      wrongSeals,
      undoCount,
      invalidMoves,
      hitsTaken,
    });
    dom.hud.accuracy.textContent = `${acc}%`;

    if (currentLevel.maxHits !== null) {
      dom.hud.integrityPill.classList.remove("is-hidden");
      dom.hud.integrity.textContent = `${remainingIntegrity} / ${currentLevel.maxHits}`;
    } else {
      dom.hud.integrityPill.classList.add("is-hidden");
    }
  }

  function startLevel(level) {
    currentLevel = level;
    grid.configure(level.cols, level.rows);
    grid.updateLayout(viewport.width, viewport.height);

    planimeter.reset(level.startCursor.col, level.startCursor.row, grid);
    effects.clear();

    counterweights = level.counterweights.map(
      (cfg) => new StoneCounterweight(cfg)
    );
    spotlight = level.hasSpotlight
      ? new RotatingSpotlight(level.spotlight)
      : null;

    remainingIntegrity = level.maxHits ?? 0;
    invulnerableTimer = 0;
    shakeTimer = 0;

    levelTimeSec = 0;
    wrongSeals = 0;
    undoCount = 0;
    invalidMoves = 0;
    hitsTaken = 0;

    dom.hud.levelSubtitle.textContent = level.subtitle;
    dom.hud.levelName.textContent = level.name;
    dom.hud.targetArea.textContent = `${level.targetArea}`;
    setFeedback(level.introHint, "neutral");
    updateHudStats();

    state.setState(GAME_STATES.PLAYING);
  }

  function showVictoryScreen(perf, savedInfo) {
    const nextLevel = getNextLevel(currentLevel.id);

    if (nextLevel) {
      dom.victory.stars.textContent = renderStarsText(perf.stars);
      dom.victory.bestBadge.classList.toggle("is-hidden", !savedInfo.isNewBestScore);
      dom.victory.summary.textContent = `You enclosed ${currentLevel.targetArea} sq units on ${currentLevel.name}!`;
      dom.victory.score.textContent = perf.score.toLocaleString();
      dom.victory.time.textContent = formatTime(perf.timeSec);
      dom.victory.accuracy.textContent = `${perf.accuracyPct}%`;
      dom.victory.btnNext.textContent = `Continue to Level ${nextLevel.id}: ${nextLevel.name}`;
      dom.victory.btnNext.classList.remove("is-hidden");

      sound.playVictory(false);
      state.setState(GAME_STATES.VICTORY);
      return;
    }

    // Level 5 Final Victory Screen
    const campaign = summarizeCampaign(LEVELS);
    dom.finalVictory.stars.textContent = renderStarsText(perf.stars);
    dom.finalVictory.summary.textContent = `All 5 imperial terrace gardens verified! Level 5 Score: ${perf.score.toLocaleString()} (${perf.accuracyPct}% accuracy).`;
    dom.finalVictory.totalScore.textContent = campaign.totalScore.toLocaleString();
    dom.finalVictory.totalStars.textContent = `${campaign.totalStars} / ${campaign.maxStars} ★`;
    dom.finalVictory.avgAccuracy.textContent = `${campaign.avgAccuracy}%`;
    dom.finalVictory.levelTime.textContent = formatTime(perf.timeSec);

    dom.finalVictory.breakdown.innerHTML = "";
    for (const lvl of LEVELS) {
      const rec = campaign.levels[String(lvl.id)];
      const li = document.createElement("li");
      li.innerHTML = `
        <span><strong>Level ${lvl.id}:</strong> ${lvl.name}</span>
        <span>${renderStarsText(rec?.stars || 0)} · ${(rec?.bestScore || 0).toLocaleString()} pts</span>
      `;
      dom.finalVictory.breakdown.appendChild(li);
    }

    sound.playVictory(true);
    state.setState(GAME_STATES.FINAL_VICTORY);
  }

  function evaluateClosedBoundary() {
    const enclosed = planimeter.getArea();
    const target = currentLevel.targetArea;

    if (Math.abs(enclosed - target) < 0.001) {
      setFeedback(`Exact match! Enclosed ${enclosed} sq units.`, "success");
      const center = grid.gridToScreen(
        (grid.cols - 1) * 0.5,
        (grid.rows - 1) * 0.5
      );
      effects.spawnVictoryCelebration(center.x, center.y);

      const perf = evaluateLevelPerformance({
        level: currentLevel,
        timeSec: levelTimeSec,
        wrongSeals,
        undoCount,
        invalidMoves,
        hitsTaken,
        remainingIntegrity,
      });

      const savedInfo = saveLevelResult(currentLevel.id, perf);
      refreshCampaignUI();
      showVictoryScreen(perf, savedInfo);
      return;
    }

    wrongSeals++;
    sound.playWrongSeal();
    const comparison = enclosed < target ? "too small" : "too large";
    setFeedback(
      `Enclosed ${enclosed} sq units — ${comparison} (target is ${target}). Click Undo or press Backspace / R to adjust.`,
      "warning"
    );
    updateHudStats();
  }

  function handleInteractAt(col, row) {
    if (!state.is(GAME_STATES.PLAYING)) return;
    planimeter.setCursor(col, row, grid);

    const result = planimeter.interactAt(col, row);
    setFeedback(result.message, result.ok ? "neutral" : "warning");

    if (result.action === "added") {
      const pt = grid.gridToScreen(col, row);
      effects.spawnNodeRipple(pt.x, pt.y, "#7be0be");
      sound.playPlaceNode(planimeter.vertices.length - 1);
    } else if (result.action === "undone" || result.action === "reopened") {
      undoCount++;
      sound.playUndo();
    } else if (!result.ok) {
      if (result.action === "intersect" || result.action === "duplicate") {
        invalidMoves++;
      }
      sound.playInvalid();
    }

    updateHudStats();

    if (result.action === "closed") {
      evaluateClosedBoundary();
    }
  }

  function handleConfirmOrClose() {
    if (!state.is(GAME_STATES.PLAYING)) return;

    if (planimeter.vertices.length < 3) {
      handleInteractAt(planimeter.cursor.col, planimeter.cursor.row);
      return;
    }

    const result = planimeter.closeLoop();
    setFeedback(result.message, result.ok ? "neutral" : "warning");
    if (!result.ok) {
      invalidMoves++;
      sound.playInvalid();
    }
    updateHudStats();

    if (result.action === "closed") {
      evaluateClosedBoundary();
    }
  }

  function handleUndo() {
    if (!state.is(GAME_STATES.PLAYING)) return;
    const result = planimeter.undoVertex();
    setFeedback(result.message, result.ok ? "neutral" : "warning");
    if (result.ok) {
      undoCount++;
      sound.playUndo();
    } else {
      sound.playInvalid();
    }
    updateHudStats();
  }

  function checkCounterweightCollisions() {
    if (counterweights.length === 0 || invulnerableTimer > 0) return;

    const stylus = planimeter.visualStylus;
    const stylusRadius = 8.5;

    for (const cw of counterweights) {
      const pos = cw.getScreenPosition(grid);
      const dist = Math.hypot(stylus.x - pos.x, stylus.y - pos.y);

      if (dist < pos.radius + stylusRadius) {
        remainingIntegrity = Math.max(0, remainingIntegrity - 1);
        hitsTaken++;
        invulnerableTimer = 1.4;
        shakeTimer = 0.28;
        effects.spawnBurst(stylus.x, stylus.y, 16, "#f27d4b", 130);
        updateHudStats();

        if (remainingIntegrity <= 0) {
          sound.playGameOver();
          dom.gameoverSummary.textContent = `Your jade planimeter shattered after ${currentLevel.maxHits} counterweight impacts on ${currentLevel.name}.`;
          state.setState(GAME_STATES.GAME_OVER);
        } else {
          sound.playImpact();
          setFeedback(
            `Counterweight impact! Planimeter integrity: ${remainingIntegrity} / ${currentLevel.maxHits}`,
            "warning"
          );
        }
        break;
      }
    }
  }

  // Wire all static UI buttons
  function bindButtons() {
    const bind = (id, handler) => {
      const btn = document.getElementById(id);
      if (!btn) {
        console.error(`Missing button element: #${id}`);
        return;
      }
      btn.addEventListener("click", (event) => {
        btn.blur();
        sound.playUiClick();
        handler(event);
      });
    };

    // Main Menu
    bind("btn-start", () => startLevel(LEVELS[0]));
    bind("btn-levels", () => {
      refreshCampaignUI();
      state.setState(GAME_STATES.LEVEL_SELECT);
    });
    bind("btn-instructions", () => state.setState(GAME_STATES.INSTRUCTIONS));

    const muteMenuBtn = document.getElementById("btn-menu-mute");
    if (muteMenuBtn) {
      muteMenuBtn.addEventListener("click", () => {
        muteMenuBtn.blur();
        handleToggleMute();
      });
    }

    // Level Selection
    bind("btn-levels-back", () => {
      refreshCampaignUI();
      state.setState(GAME_STATES.MENU);
    });
    bind("btn-reset-progress", () => {
      resetAllProgress();
      refreshCampaignUI();
    });

    // Instructions
    bind("btn-instructions-start", () => startLevel(LEVELS[0]));
    bind("btn-instructions-back", () => state.setState(GAME_STATES.MENU));

    // Gameplay HUD
    bind("btn-hud-undo", handleUndo);
    bind("btn-hud-close", handleConfirmOrClose);
    bind("btn-hud-restart", () => startLevel(currentLevel));
    bind("btn-hud-pause", () => {
      if (state.is(GAME_STATES.PLAYING)) {
        state.setState(GAME_STATES.PAUSED);
      }
    });
    const muteHudBtn = document.getElementById("btn-hud-mute");
    if (muteHudBtn) {
      muteHudBtn.addEventListener("click", () => {
        muteHudBtn.blur();
        handleToggleMute();
      });
    }
    bind("btn-hud-menu", () => {
      refreshCampaignUI();
      state.setState(GAME_STATES.MENU);
    });

    // Pause Overlay
    bind("btn-pause-resume", () => state.setState(GAME_STATES.PLAYING));
    bind("btn-pause-restart", () => startLevel(currentLevel));
    bind("btn-pause-menu", () => {
      refreshCampaignUI();
      state.setState(GAME_STATES.MENU);
    });

    // Level Victory Overlay
    bind("btn-victory-next", () => {
      const next = getNextLevel(currentLevel.id);
      if (next) startLevel(next);
    });
    bind("btn-victory-replay", () => startLevel(currentLevel));
    bind("btn-victory-menu", () => {
      refreshCampaignUI();
      state.setState(GAME_STATES.MENU);
    });

    // Final Victory Overlay (after Level 5)
    bind("btn-final-levels", () => {
      refreshCampaignUI();
      state.setState(GAME_STATES.LEVEL_SELECT);
    });
    bind("btn-final-replay", () => startLevel(LEVELS[LEVELS.length - 1]));
    bind("btn-final-menu", () => {
      refreshCampaignUI();
      state.setState(GAME_STATES.MENU);
    });

    // Game Over Overlay
    bind("btn-gameover-retry", () => startLevel(currentLevel));
    bind("btn-gameover-menu", () => {
      refreshCampaignUI();
      state.setState(GAME_STATES.MENU);
    });
  }

  new InputManager(canvas, {
    shouldCaptureKeys: () => state.is(GAME_STATES.PLAYING),
    onPointerMove: (x, y) => {
      if (!state.is(GAME_STATES.PLAYING)) return;
      const hit = grid.screenToNearestGrid(x, y);
      planimeter.hovered = hit;
      if (hit) {
        planimeter.setCursor(hit.col, hit.row, grid);
      }
      updateHudStats();
    },
    onPointerLeave: () => {
      planimeter.hovered = null;
      updateHudStats();
    },
    onPointerClick: (x, y) => {
      if (!state.is(GAME_STATES.PLAYING)) return;
      const hit = grid.screenToNearestGrid(x, y);
      if (hit) {
        handleInteractAt(hit.col, hit.row);
      }
    },
    onMoveCursor: (dCol, dRow) => {
      if (!state.is(GAME_STATES.PLAYING)) return;
      planimeter.hovered = null;
      planimeter.moveCursor(dCol, dRow, grid);
      updateHudStats();
    },
    onPlaceVertex: () => {
      if (!state.is(GAME_STATES.PLAYING)) return;
      handleInteractAt(planimeter.cursor.col, planimeter.cursor.row);
    },
    onConfirmOrClose: handleConfirmOrClose,
    onUndo: handleUndo,
    onRestart: () => {
      if (
        state.is(GAME_STATES.PLAYING) ||
        state.is(GAME_STATES.PAUSED) ||
        state.is(GAME_STATES.VICTORY) ||
        state.is(GAME_STATES.FINAL_VICTORY) ||
        state.is(GAME_STATES.GAME_OVER)
      ) {
        startLevel(currentLevel);
      }
    },
    onPauseToggle: () => {
      if (state.is(GAME_STATES.PLAYING)) {
        state.setState(GAME_STATES.PAUSED);
      } else if (state.is(GAME_STATES.PAUSED)) {
        state.setState(GAME_STATES.PLAYING);
      }
    },
  });

  // Main animation loop
  let lastTimestamp = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
    lastTimestamp = now;
    elapsedTime += dt;
    effects.update(dt);

    if (state.is(GAME_STATES.PLAYING)) {
      if (!planimeter.isClosed) {
        levelTimeSec += dt;
      }
      planimeter.updateVisuals(dt, grid);

      if (invulnerableTimer > 0) {
        invulnerableTimer = Math.max(0, invulnerableTimer - dt);
      }
      if (shakeTimer > 0) {
        shakeTimer = Math.max(0, shakeTimer - dt);
      }

      for (const cw of counterweights) {
        cw.update(dt);
      }
      if (spotlight) {
        spotlight.update(dt);
      }

      checkCounterweightCollisions();
      dom.hud.timer.textContent = formatTime(levelTimeSec);
    }

    const shakeOffset =
      shakeTimer > 0
        ? {
            x: (Math.random() - 0.5) * 8,
            y: (Math.random() - 0.5) * 8,
          }
        : { x: 0, y: 0 };

    renderGardenBackdrop(
      ctx,
      viewport.width,
      viewport.height,
      grid,
      currentLevel,
      elapsedTime
    );
    effects.renderAmbient(ctx, viewport.width, viewport.height, elapsedTime);

    if (
      state.is(GAME_STATES.PLAYING) ||
      state.is(GAME_STATES.PAUSED) ||
      state.is(GAME_STATES.VICTORY) ||
      state.is(GAME_STATES.FINAL_VICTORY) ||
      state.is(GAME_STATES.GAME_OVER)
    ) {
      renderGameplay(ctx, grid, planimeter, currentLevel, counterweights, {
        time: elapsedTime,
        invulnerableTimer,
        shakeOffset,
        effects,
      });

      if (currentLevel.hasSpotlight && spotlight) {
        lightingRenderer.render(
          ctx,
          viewport.width,
          viewport.height,
          grid,
          spotlight,
          planimeter
        );
      }
    }

    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resizeCanvas);
  bindButtons();
  syncMuteButtons();
  refreshCampaignUI();
  resizeCanvas();
  state.setState(GAME_STATES.MENU);
  requestAnimationFrame(frame);
}

document.addEventListener("DOMContentLoaded", bootGame);
