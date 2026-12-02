/**
 * Player Progress & Settings Persistence (localStorage)
 * Safely stores per-level completion, best score, stars, accuracy, time, and audio mute preference.
 */

const STORAGE_KEY = "jade_planimeter_progress_v1";

function getStorage() {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return null;
}

function createDefaultData() {
  return {
    muted: false,
    levels: {},
  };
}

export function loadProgress() {
  const store = getStorage();
  if (!store) return createDefaultData();

  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return createDefaultData();
    const parsed = JSON.parse(raw);
    return {
      muted: Boolean(parsed?.muted),
      levels: parsed?.levels && typeof parsed.levels === "object" ? parsed.levels : {},
    };
  } catch {
    return createDefaultData();
  }
}

export function saveProgress(data) {
  const store = getStorage();
  if (!store) return false;

  try {
    store.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function saveLevelResult(levelId, result) {
  const data = loadProgress();
  const key = String(levelId);
  const prev = data.levels[key] || {
    completed: false,
    stars: 0,
    bestScore: 0,
    bestTime: null,
    bestAccuracy: 0,
  };

  const isNewBestScore = result.score > prev.bestScore;
  const next = {
    completed: true,
    stars: Math.max(prev.stars, result.stars),
    bestScore: Math.max(prev.bestScore, result.score),
    bestTime:
      prev.bestTime === null
        ? result.timeSec
        : Math.min(prev.bestTime, result.timeSec),
    bestAccuracy: Math.max(prev.bestAccuracy, result.accuracyPct),
  };

  data.levels[key] = next;
  saveProgress(data);
  return { record: next, isNewBestScore, data };
}

export function setMutedPreference(muted) {
  const data = loadProgress();
  data.muted = Boolean(muted);
  saveProgress(data);
  return data;
}

export function resetAllProgress() {
  const data = createDefaultData();
  saveProgress(data);
  return data;
}

export function summarizeCampaign(levels) {
  const data = loadProgress();
  let totalStars = 0;
  let totalScore = 0;
  let completedCount = 0;
  let accuracySum = 0;
  let totalBestTime = 0;

  for (const level of levels) {
    const rec = data.levels[String(level.id)];
    if (rec?.completed) {
      completedCount++;
      totalStars += rec.stars || 0;
      totalScore += rec.bestScore || 0;
      accuracySum += rec.bestAccuracy || 0;
      totalBestTime += rec.bestTime || 0;
    }
  }

  return {
    completedCount,
    totalLevels: levels.length,
    totalStars,
    maxStars: levels.length * 3,
    totalScore,
    avgAccuracy: completedCount > 0 ? Math.round(accuracySum / completedCount) : 0,
    totalBestTime,
    levels: data.levels,
  };
}
