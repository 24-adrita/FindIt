const ItemReport = require("../models/ItemReport");

const DEFAULT_FALLBACK_WEIGHTS = {
  visual: 0.2,
  textual: 0.3,
  location: 0.15,
  time: 0.15,
  attribute: 0.2,
};

let activeFallbackWeights = { ...DEFAULT_FALLBACK_WEIGHTS };

// Shared short-term in-memory cache for AI match responses (TTL: 30 seconds)
const matchCache = new Map();
const MATCH_CACHE_TTL_MS = 30 * 1000;

function getCachedMatches(key) {
  const cached = matchCache.get(key);
  if (!cached) return null;
  if (Date.now() - cached.timestamp > MATCH_CACHE_TTL_MS) {
    matchCache.delete(key);
    return null;
  }
  return cached.data;
}

function setCachedMatches(key, data) {
  if (matchCache.size > 500) {
    const oldestKey = matchCache.keys().next().value;
    matchCache.delete(oldestKey);
  }
  matchCache.set(key, { timestamp: Date.now(), data });
}

function clearMatchCache() {
  matchCache.clear();
}

function getMatchCacheStats() {
  return {
    shortTermMatchCacheSize: matchCache.size,
    ttlSeconds: MATCH_CACHE_TTL_MS / 1000,
    type: "In-Memory LRU/TTL Map",
  };
}

function getActiveFallbackWeights() {
  return { ...activeFallbackWeights };
}

function tuneFallbackWeights(weights) {
  const required = ["visual", "textual", "location", "time", "attribute"];
  if (!weights || typeof weights !== "object") {
    return { ok: false, message: "Weights payload is required." };
  }
  for (const key of required) {
    if (typeof weights[key] !== "number" || Number.isNaN(weights[key]) || weights[key] < 0) {
      return { ok: false, message: `Invalid or missing numeric weight for "${key}".` };
    }
  }
  const sum = required.reduce((acc, k) => acc + weights[k], 0);
  if (sum < 0.95 || sum > 1.05) {
    return {
      ok: false,
      message: `Weights must sum to 1.00 (got ${Number(sum.toFixed(3))}).`,
    };
  }
  const normalized = {};
  for (const k of required) {
    normalized[k] = Number((weights[k] / sum).toFixed(4));
  }
  activeFallbackWeights = normalized;
  clearMatchCache();
  return { ok: true, activeWeights: getActiveFallbackWeights() };
}

function resetFallbackWeights() {
  activeFallbackWeights = { ...DEFAULT_FALLBACK_WEIGHTS };
  clearMatchCache();
  return getActiveFallbackWeights();
}

function cosineSimilarityVec(vecA, vecB) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecA.length !== vecB.length) {
    return null;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return Math.max(0, Math.min(1, dot / (Math.sqrt(normA) * Math.sqrt(normB))));
}

function tokenizeText(str) {
  const stop = new Set([
    "the", "and", "for", "with", "from", "this", "that", "have", "has", "was",
    "near", "lost", "found", "item", "report", "very", "some",
  ]);
  const words = (str || "").toLowerCase().match(/[a-z0-9]{3,}/g) || [];
  return new Set(words.filter((w) => !stop.has(w)));
}

/**
 * Scores one lost/found pair using cached OpenCLIP/S-BERT vectors and item metadata.
 */
function scoreItemPair(lostItem, cand, customWeights = null) {
  const weights = { ...activeFallbackWeights, ...(customWeights || {}) };

  const lostTokens = tokenizeText(
    `${lostItem.title || ""} ${lostItem.description || ""} ${lostItem.brand || ""} ${lostItem.uniqueMarks || ""}`
  );
  const lostZone = (lostItem.location?.campusZone || lostItem.campusLocation || "").trim().toLowerCase();
  const lostSpec = tokenizeText(lostItem.location?.specificLocation || lostItem.specificLocation || "");
  const lostTime = lostItem.dateTime ? new Date(lostItem.dateTime).getTime() : null;

  const visual = cosineSimilarityVec(lostItem.imageEmbedding, cand.imageEmbedding);

  const candTokens = tokenizeText(
    `${cand.title || ""} ${cand.description || ""} ${cand.brand || ""} ${cand.uniqueMarks || ""}`
  );
  const sharedKeywords = [...lostTokens].filter((t) => candTokens.has(t)).sort();
  let textual = cosineSimilarityVec(lostItem.textEmbedding, cand.textEmbedding);
  if (textual === null) {
    const unionSize = new Set([...lostTokens, ...candTokens]).size;
    textual = unionSize > 0 ? Math.min(1, (sharedKeywords.length / unionSize) * 1.6) : 0;
  }

  const candZone = (cand.location?.campusZone || cand.campusLocation || "").trim().toLowerCase();
  const candSpec = tokenizeText(cand.location?.specificLocation || cand.specificLocation || "");
  let location = null;
  if (lostZone || candZone || lostSpec.size > 0 || candSpec.size > 0) {
    let locScore = 0;
    if (lostZone && candZone) {
      locScore += lostZone === candZone ? 0.7 : 0.15;
    } else if (lostZone || candZone) {
      locScore += 0.3;
    }
    if (lostSpec.size > 0 && candSpec.size > 0) {
      const specOverlap = [...lostSpec].filter((w) => candSpec.has(w)).length;
      const specUnion = new Set([...lostSpec, ...candSpec]).size;
      locScore += specUnion > 0 ? Math.min(0.3, (specOverlap / specUnion) * 0.4) : 0;
    }
    location = Math.min(1, locScore);
  }

  let time = null;
  const candTime = cand.dateTime ? new Date(cand.dateTime).getTime() : null;
  if (lostTime && candTime && !Number.isNaN(lostTime) && !Number.isNaN(candTime)) {
    const deltaDays = Math.abs(candTime - lostTime) / (1000 * 60 * 60 * 24);
    time = Math.max(0, Math.min(1, Math.exp(-0.1 * deltaDays)));
  }

  let attrScore = 0;
  const catA = (lostItem.category || "").toLowerCase();
  const catB = (cand.category || "").toLowerCase();
  if (catA && catB) {
    attrScore += catA === catB ? 0.5 : catA === "other" || catB === "other" ? 0.2 : 0;
  } else {
    attrScore += 0.25;
  }
  const brandA = (lostItem.brand || "").trim().toLowerCase();
  const brandB = (cand.brand || "").trim().toLowerCase();
  if (brandA && brandB && brandA !== "none" && brandB !== "none") {
    attrScore += brandA === brandB ? 0.25 : 0;
  } else if (!brandA && !brandB) {
    attrScore += 0.15;
  } else {
    attrScore += 0.1;
  }
  const colA = (lostItem.primaryColor || "").trim().toLowerCase();
  const colB = (cand.primaryColor || "").trim().toLowerCase();
  if (colA && colB && colA === colB) {
    attrScore += 0.25;
  }
  const attribute = Math.min(1, attrScore);

  const scores = { visual, textual, location, time, attribute };
  const available = Object.keys(scores).filter((k) => scores[k] !== null);
  const unavailable = Object.keys(scores).filter((k) => scores[k] === null);
  const weightSum = available.reduce((sum, k) => sum + (weights[k] || 0), 0) || 1;

  const effectiveWeights = {};
  let total = 0;
  for (const k of available) {
    const normW = (weights[k] || 0) / weightSum;
    effectiveWeights[k] = Number(normW.toFixed(4));
    total += normW * scores[k];
  }
  const matchScore = Number((Math.max(0, Math.min(1, total)) * 100).toFixed(1));

  const reasons = [];
  if (visual !== null && visual >= 0.7) reasons.push(`photo similarity (${Math.round(visual * 100)}%)`);
  if (textual !== null && textual >= 0.5) reasons.push(`similar description (${Math.round(textual * 100)}%)`);
  if (location !== null && location >= 0.7) reasons.push(`same area (${cand.location?.campusZone || "Sylhet"})`);
  if (attribute >= 0.7) reasons.push(`matching ${cand.category?.replace("_", " ") || "details"}`);
  if (reasons.length === 0) reasons.push("general category and report compatibility");

  const visualCues = [];
  if (visual !== null) visualCues.push(`Visual vector cosine alignment: ${Math.round(visual * 100)}%`);
  if (catA && catA === catB) visualCues.push(`Same category: ${cand.category.replace("_", " ")}`);
  if (colA && colA === colB) visualCues.push(`Same color: ${cand.primaryColor}`);
  if (brandA && brandB && brandA === brandB && brandA !== "none") visualCues.push(`Brand: ${cand.brand}`);
  if (sharedKeywords.length > 0) visualCues.push(`Keywords: ${sharedKeywords.slice(0, 4).join(", ")}`);

  return {
    itemId: String(cand._id || ""),
    title: cand.title,
    category: cand.category || "other",
    brand: cand.brand || "",
    primaryColor: cand.primaryColor || "",
    campusZone: cand.location?.campusZone || "",
    specificLocation: cand.location?.specificLocation || "",
    dateTime: cand.dateTime ? new Date(cand.dateTime).toISOString() : "",
    imageUrls: cand.imageUrls || [],
    matchScore,
    matchScoreNormalized: Number((matchScore / 100).toFixed(4)),
    scoreBreakdown: {
      visual: visual !== null ? Number(visual.toFixed(4)) : null,
      textual: textual !== null ? Number(textual.toFixed(4)) : null,
      location: location !== null ? Number(location.toFixed(4)) : null,
      time: time !== null ? Number(time.toFixed(4)) : null,
      attribute: Number(attribute.toFixed(4)),
    },
    subScores: {
      visual: visual !== null ? Number((visual * 100).toFixed(1)) : null,
      textual: textual !== null ? Number((textual * 100).toFixed(1)) : null,
      location: location !== null ? Number((location * 100).toFixed(1)) : null,
      time: time !== null ? Number((time * 100).toFixed(1)) : null,
      attribute: Number((attribute * 100).toFixed(1)),
    },
    effectiveWeights,
    availableModalities: available,
    unavailableModalities: unavailable,
    explanation: `Match score ${matchScore}% based on: ${reasons.join(", ")}.`,
    visualCues,
    textualCues: sharedKeywords.length > 0 ? [`Shared words: ${sharedKeywords.slice(0, 5).join(", ")}`] : [],
    topKeywordsShared: sharedKeywords.slice(0, 8),
    humanVerificationGuidance:
      "AI similarity is advisory only. Cross-check the claimant's secret verification answer against the confidential item record before approving handover.",
    status: cand.status || "active",
    verificationNotice: "Ownership must be verified by staff before handover.",
  };
}

async function computeFallbackMatches(lostItem, topK = 5, customWeights = null) {
  const candidates = await ItemReport.find({
    _id: { $ne: lostItem._id },
    type: "found",
    status: { $in: ["active", "open"] },
  })
    .select("-secretVerificationDetail -submitterEmail -submitterPhone -submitterStudentId +imageEmbedding +textEmbedding")
    .lean();

  const scored = candidates.map((cand) => scoreItemPair(lostItem, cand, customWeights));
  scored.sort((a, b) => b.matchScore - a.matchScore);
  const safeTopK = Number.isFinite(topK) ? Math.max(1, Math.min(topK, 20)) : 5;
  const topMatches = scored.slice(0, safeTopK);

  return {
    success: true,
    sourceItemId: String(lostItem._id),
    sourceItemTitle: lostItem.title,
    totalCandidatesEvaluated: candidates.length,
    matchesReturned: topMatches.length,
    matches: topMatches,
    fallbackMode: true,
    message: "Matched using cached database vectors and item metadata.",
  };
}

module.exports = {
  DEFAULT_FALLBACK_WEIGHTS,
  getCachedMatches,
  setCachedMatches,
  clearMatchCache,
  getMatchCacheStats,
  getActiveFallbackWeights,
  tuneFallbackWeights,
  resetFallbackWeights,
  scoreItemPair,
  computeFallbackMatches,
};
