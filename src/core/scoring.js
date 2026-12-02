/**
 * Score, Accuracy & Star Rating Calculations
 * Evaluates performance based on accuracy, completion time vs par time,
 * and remaining planimeter integrity.
 */

export function formatTime(seconds) {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe * 10) % 10);
  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");
  return `${mm}:${ss}.${tenths}`;
}

export function computeLiveAccuracy({
  wrongSeals = 0,
  undoCount = 0,
  invalidMoves = 0,
  hitsTaken = 0,
}) {
  const penalty =
    wrongSeals * 15 +
    Math.max(0, undoCount - 1) * 4 +
    invalidMoves * 5 +
    hitsTaken * 10;

  return Math.max(25, Math.min(100, Math.round(100 - penalty)));
}

export function evaluateLevelPerformance({
  level,
  timeSec,
  wrongSeals,
  undoCount,
  invalidMoves,
  hitsTaken,
  remainingIntegrity,
}) {
  const accuracyPct = computeLiveAccuracy({
    wrongSeals,
    undoCount,
    invalidMoves,
    hitsTaken,
  });

  const baseScore = 1000 * level.id;
  const accuracyBonus = accuracyPct * 10;
  const timeBonus = Math.max(0, Math.round((level.parTime - timeSec) * 20));
  const integrityBonus =
    level.maxHits !== null
      ? remainingIntegrity === level.maxHits
        ? 300
        : remainingIntegrity * 100
      : 150;

  const score = baseScore + accuracyBonus + timeBonus + integrityBonus;

  let stars = 1;
  if (
    accuracyPct >= 90 &&
    timeSec <= level.parTime &&
    (level.maxHits === null || hitsTaken === 0)
  ) {
    stars = 3;
  } else if (accuracyPct >= 70 && timeSec <= level.parTime * 1.6) {
    stars = 2;
  }

  return {
    score,
    stars,
    accuracyPct,
    timeSec: Math.round(timeSec * 10) / 10,
  };
}

export function renderStarsText(stars, maxStars = 3) {
  return "★".repeat(stars) + "☆".repeat(Math.max(0, maxStars - stars));
}
