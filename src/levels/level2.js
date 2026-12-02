/**
 * Level 2 Configuration — Challenge: Moonlit Pavilion
 */

export const LEVEL_2 = {
  id: 2,
  name: "Moonlit Pavilion",
  subtitle: "Level 2 — Challenge",
  badge: "Challenge",
  theme: "moonlit",
  cols: 9,
  rows: 7,
  targetArea: 15,
  parTime: 45,
  startCursor: { col: 1, row: 3 },
  maxHits: 3,
  hasSpotlight: true,
  spotlight: {
    originCol: 4,
    originRow: 3,
    angularSpeed: 0.62,
    fov: Math.PI * 0.44,
    rangeCells: 6.4,
  },
  counterweights: [
    {
      path: [
        { col: 2, row: 1 },
        { col: 6, row: 1 },
        { col: 6, row: 2 },
        { col: 2, row: 2 },
      ],
      speed: 1.35,
      radiusRatio: 0.27,
      phase: 0,
    },
    {
      path: [
        { col: 6, row: 5 },
        { col: 2, row: 5 },
        { col: 2, row: 4 },
        { col: 6, row: 4 },
      ],
      speed: 1.45,
      radiusRatio: 0.27,
      phase: 1.8,
    },
    {
      path: [
        { col: 4, row: 0.5 },
        { col: 4, row: 5.5 },
      ],
      speed: 1.25,
      radiusRatio: 0.25,
      phase: 0.9,
    },
  ],
  introHint:
    "Enclose 15 sq units beneath the rotating lantern cone while dodging cracking stone counterweights.",
};
