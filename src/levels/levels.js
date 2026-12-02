/**
 * Complete 5-Level Imperial Progression Registry
 * Exports Levels 1 through 5 with escalating grid size, target areas,
 * counterweight patrols, spotlight sweep speeds, and par times.
 */

import { LEVEL_1 } from "./level1.js";
import { LEVEL_2 } from "./level2.js";

export const LEVEL_3 = {
  id: 3,
  name: "Bamboo Courtyard",
  subtitle: "Level 3 — Precision",
  badge: "Precision",
  theme: "bamboo",
  cols: 10,
  rows: 7,
  targetArea: 18,
  parTime: 50,
  startCursor: { col: 1, row: 3 },
  maxHits: 3,
  hasSpotlight: true,
  spotlight: {
    originCol: 4.5,
    originRow: 3,
    angularSpeed: 0.72,
    fov: Math.PI * 0.4,
    rangeCells: 6.8,
  },
  counterweights: [
    {
      path: [
        { col: 2, row: 1 },
        { col: 7, row: 1 },
        { col: 7, row: 2 },
        { col: 2, row: 2 },
      ],
      speed: 1.55,
      radiusRatio: 0.27,
      phase: 0,
    },
    {
      path: [
        { col: 7, row: 5 },
        { col: 2, row: 5 },
        { col: 2, row: 4 },
        { col: 7, row: 4 },
      ],
      speed: 1.55,
      radiusRatio: 0.27,
      phase: 2.1,
    },
    {
      path: [
        { col: 5, row: 0.5 },
        { col: 5, row: 5.5 },
      ],
      speed: 1.45,
      radiusRatio: 0.26,
      phase: 0.8,
    },
  ],
  introHint:
    "Survey 18 sq units inside the Bamboo Courtyard. Keep an eye on the sweeping beam and faster stone patrols.",
};

export const LEVEL_4 = {
  id: 4,
  name: "Crimson Lantern Bridge",
  subtitle: "Level 4 — Mastery",
  badge: "Mastery",
  theme: "bridge",
  cols: 10,
  rows: 8,
  targetArea: 22,
  parTime: 60,
  startCursor: { col: 1, row: 3 },
  maxHits: 3,
  hasSpotlight: true,
  spotlight: {
    originCol: 4.5,
    originRow: 3.5,
    angularSpeed: 0.82,
    fov: Math.PI * 0.38,
    rangeCells: 7.2,
  },
  counterweights: [
    {
      path: [
        { col: 2, row: 1 },
        { col: 7, row: 1 },
        { col: 7, row: 2.5 },
        { col: 2, row: 2.5 },
      ],
      speed: 1.65,
      radiusRatio: 0.27,
      phase: 0,
    },
    {
      path: [
        { col: 7, row: 6 },
        { col: 2, row: 6 },
        { col: 2, row: 4.5 },
        { col: 7, row: 4.5 },
      ],
      speed: 1.65,
      radiusRatio: 0.27,
      phase: 1.9,
    },
    {
      path: [
        { col: 3.5, row: 0.5 },
        { col: 3.5, row: 6.5 },
      ],
      speed: 1.5,
      radiusRatio: 0.25,
      phase: 0.6,
    },
    {
      path: [
        { col: 6.5, row: 6.5 },
        { col: 6.5, row: 0.5 },
      ],
      speed: 1.55,
      radiusRatio: 0.25,
      phase: 1.4,
    },
  ],
  introHint:
    "Trace 22 sq units across the Crimson Lantern Bridge. Four counterweights guard the upper and lower spans.",
};

export const LEVEL_5 = {
  id: 5,
  name: "Imperial Dragon Sanctum",
  subtitle: "Level 5 — Grand Finale",
  badge: "Grand Finale",
  theme: "sanctum",
  cols: 11,
  rows: 8,
  targetArea: 27,
  parTime: 70,
  startCursor: { col: 1, row: 3 },
  maxHits: 3,
  hasSpotlight: true,
  spotlight: {
    originCol: 5,
    originRow: 3.5,
    angularSpeed: 0.92,
    fov: Math.PI * 0.36,
    rangeCells: 7.5,
  },
  counterweights: [
    {
      path: [
        { col: 2, row: 1 },
        { col: 8, row: 1 },
        { col: 8, row: 2 },
        { col: 2, row: 2 },
      ],
      speed: 1.78,
      radiusRatio: 0.27,
      phase: 0,
    },
    {
      path: [
        { col: 8, row: 6 },
        { col: 2, row: 6 },
        { col: 2, row: 5 },
        { col: 8, row: 5 },
      ],
      speed: 1.78,
      radiusRatio: 0.27,
      phase: 2.2,
    },
    {
      path: [
        { col: 4, row: 0.5 },
        { col: 4, row: 6.5 },
      ],
      speed: 1.6,
      radiusRatio: 0.25,
      phase: 0.7,
    },
    {
      path: [
        { col: 6, row: 6.5 },
        { col: 6, row: 0.5 },
      ],
      speed: 1.65,
      radiusRatio: 0.25,
      phase: 1.5,
    },
    {
      path: [
        { col: 2.5, row: 3.5 },
        { col: 7.5, row: 3.5 },
      ],
      speed: 1.55,
      radiusRatio: 0.25,
      phase: 1.2,
    },
  ],
  introHint:
    "Final Trial: Enclose exactly 27 sq units inside the Imperial Dragon Sanctum (try asymmetric polygons or 3×9 spans!).",
};

export const LEVELS = [LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4, LEVEL_5];

export function getLevelById(id) {
  return LEVELS.find((lvl) => lvl.id === id) || LEVEL_1;
}

export function getNextLevel(currentId) {
  const idx = LEVELS.findIndex((lvl) => lvl.id === currentId);
  return idx >= 0 && idx + 1 < LEVELS.length ? LEVELS[idx + 1] : null;
}
