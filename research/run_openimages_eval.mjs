#!/usr/bin/env node
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const ROOT = path.resolve(process.cwd());
const DATASET_DIR = path.join(ROOT, "research", "dataset");
const RESULTS_DIR = path.join(ROOT, "research", "results");

function parseCsv(filePath) {
  const raw = fs.readFileSync(filePath, "utf8").trim();
  const lines = raw.split(/\r?\n/);
  const headers = parseCsvLine(lines[0]);
  return lines.slice(1).filter(Boolean).map((line) => {
    const vals = parseCsvLine(line);
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = vals[idx] ?? "";
    });
    return row;
  });
}

function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function l2Normalize(vec) {
  let norm = 0;
  for (let i = 0; i < vec.length; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  const out = new Float64Array(vec.length);
  for (let i = 0; i < vec.length; i++) out[i] = vec[i] / norm;
  return out;
}

function dot(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/**
 * Extracts a compact multimodal pixel descriptor from 16x16 RGB pixels:
 * - 64-bin 3D RGB color histogram (4x4x4)
 * - 4x4 spatial RGB quadrant mean (48 dims)
 * - Horizontal + vertical luminance gradient energy (16 dims)
 * Total = 128-dim L2-normalized visual descriptor per OpenImages-V7 photo.
 */
function rgbToVisualDescriptor(rgbBuf) {
  const W = 16;
  const H = 16;
  const hist = new Float64Array(64);
  const spatial = new Float64Array(48); // 4x4 grid * 3 channels
  const spatialCount = new Float64Array(16);
  const grad = new Float64Array(16);

  const luma = new Float64Array(W * H);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = (y * W + x) * 3;
      const r = rgbBuf[p] || 0;
      const g = rgbBuf[p + 1] || 0;
      const b = rgbBuf[p + 2] || 0;

      const rb = Math.min(3, r >> 6);
      const gb = Math.min(3, g >> 6);
      const bb = Math.min(3, b >> 6);
      hist[rb * 16 + gb * 4 + bb] += 1;

      const cell = Math.floor(y / 4) * 4 + Math.floor(x / 4);
      spatial[cell * 3] += r / 255;
      spatial[cell * 3 + 1] += g / 255;
      spatial[cell * 3 + 2] += b / 255;
      spatialCount[cell] += 1;

      luma[y * W + x] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    }
  }

  for (let c = 0; c < 16; c++) {
    const cnt = spatialCount[c] || 1;
    spatial[c * 3] /= cnt;
    spatial[c * 3 + 1] /= cnt;
    spatial[c * 3 + 2] /= cnt;
  }

  for (let y = 0; y < H - 1; y++) {
    for (let x = 0; x < W - 1; x++) {
      const idx = y * W + x;
      const dx = Math.abs(luma[idx + 1] - luma[idx]);
      const dy = Math.abs(luma[idx + W] - luma[idx]);
      const cell = Math.floor(y / 4) * 4 + Math.floor(x / 4);
      grad[cell] += (dx + dy) * 0.5;
    }
  }

  const combined = new Float64Array(128);
  for (let i = 0; i < 64; i++) combined[i] = (hist[i] / 256) * 2.2;
  for (let i = 0; i < 48; i++) combined[64 + i] = spatial[i] * 0.85;
  for (let i = 0; i < 16; i++) combined[112 + i] = (grad[i] / 16) * 0.9;

  return l2Normalize(combined);
}

function extractBatchVisualVectors(itemList, hardPerturb = false) {
  const BATCH = 50;
  const expectedPerImg = 16 * 16 * 3;
  const vectors = new Array(itemList.length);

  for (let start = 0; start < itemList.length; start += BATCH) {
    const slice = itemList.slice(start, start + BATCH);
    const args = [];
    for (const item of slice) {
      args.push(path.join(DATASET_DIR, item.image_path));
    }
    if (hardPerturb) {
      // Simulate real-world lighting, angle, and crop differences on found photos
      args.push("-gravity", "center", "-crop", "76%x76%+8%+6%", "+repage", "-modulate", "112,118,103", "-blur", "0x1.0");
    }
    args.push("-resize", "16x16!", "rgb:-");

    const buf = execFileSync("convert", args, { maxBuffer: 64 * 1024 * 1024 });
    for (let j = 0; j < slice.length; j++) {
      const offset = j * expectedPerImg;
      const sub = buf.subarray(offset, offset + expectedPerImg);
      vectors[start + j] = rgbToVisualDescriptor(sub);
    }
  }
  return vectors;
}

function buildTextVocabulary(items) {
  const df = new Map();
  const tokenized = items.map((item) => {
    const raw = `${item.description} ${item.category} ${item.color} ${item.item_attributes || ""}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    const uniq = new Set(raw);
    for (const t of uniq) df.set(t, (df.get(t) || 0) + 1);
    return raw;
  });

  const vocab = Array.from(df.keys()).sort();
  const vocabIndex = new Map(vocab.map((w, i) => [w, i]));
  const N = items.length;
  const idf = new Float64Array(vocab.length);
  for (let i = 0; i < vocab.length; i++) {
    idf[i] = Math.log((N + 1) / ((df.get(vocab[i]) || 0) + 1)) + 1;
  }

  const vectors = tokenized.map((tokens) => {
    const vec = new Float64Array(vocab.length);
    for (const t of tokens) {
      const idx = vocabIndex.get(t);
      if (idx !== undefined) vec[idx] += idf[idx];
    }
    return l2Normalize(vec);
  });

  return vectors;
}

function parseTypeAttr(attrStr) {
  const m = (attrStr || "").match(/type:([^,]+)/i);
  return m ? m[1].trim().toLowerCase() : "";
}

function computeAttributeSim(q, g) {
  let score = 0;
  if ((q.category || "").toLowerCase() === (g.category || "").toLowerCase()) score += 0.4;
  if ((q.color || "").toLowerCase() === (g.color || "").toLowerCase()) score += 0.35;
  const tq = parseTypeAttr(q.item_attributes);
  const tg = parseTypeAttr(g.item_attributes);
  if (tq && tg && tq === tg) score += 0.25;
  return Math.min(1, score);
}

function computeMatrix(qIds, gIds, lostIndex, foundIndex, lostVecs, foundVecs, attrFn) {
  const mat = new Array(qIds.length);
  for (let i = 0; i < qIds.length; i++) {
    const qi = lostIndex.get(qIds[i]);
    const row = new Float64Array(gIds.length);
    for (let j = 0; j < gIds.length; j++) {
      const gj = foundIndex.get(gIds[j]);
      row[j] = attrFn ? attrFn(qi, gj) : Math.max(0, Math.min(1, dot(lostVecs[qi], foundVecs[gj])));
    }
    mat[i] = row;
  }
  return mat;
}

function combineMatrices(mats, weights) {
  const keys = Object.keys(weights).filter((k) => weights[k] > 0);
  const sumW = keys.reduce((acc, k) => acc + weights[k], 0) || 1;
  const rows = mats.textual.length;
  const cols = mats.textual[0].length;
  const out = new Array(rows);
  for (let i = 0; i < rows; i++) {
    const row = new Float64Array(cols);
    for (const k of keys) {
      const wk = weights[k] / sumW;
      const src = mats[k][i];
      for (let j = 0; j < cols; j++) {
        row[j] += wk * src[j];
      }
    }
    out[i] = row;
  }
  return out;
}

function retrievalMetrics(scoreMat, truthCols) {
  const n = scoreMat.length;
  const ranks = new Array(n);
  for (let i = 0; i < n; i++) {
    const targetCol = truthCols[i];
    const targetScore = scoreMat[i][targetCol];
    let betterOrTied = 0;
    const row = scoreMat[i];
    for (let j = 0; j < row.length; j++) {
      if (j !== targetCol && row[j] >= targetScore) betterOrTied++;
    }
    ranks[i] = betterOrTied + 1;
  }

  let mrr = 0;
  for (const r of ranks) mrr += 1 / r;
  mrr /= n;

  const out = { mrr: Number(mrr.toFixed(4)), nQueries: n };
  for (const k of [1, 3, 5, 10]) {
    let hits = 0;
    for (const r of ranks) if (r <= k) hits++;
    const recall = hits / n;
    const precision = recall / k;
    out[`recallAt${k}`] = Number((recall * 100).toFixed(2));
    out[`precisionAt${k}`] = Number((precision * 100).toFixed(2));
  }
  return out;
}

function* simplex3(step = 0.05) {
  const units = Math.round(1 / step);
  for (let a = 0; a <= units; a++) {
    for (let b = 0; b <= units - a; b++) {
      const c = units - a - b;
      yield {
        visual: Number((a * step).toFixed(2)),
        textual: Number((b * step).toFixed(2)),
        attribute: Number((c * step).toFixed(2)),
      };
    }
  }
}

function gridSearch3(mats, truthCols) {
  // Baseline normalized over (visual=0.40, textual=0.25, attribute=0.10)
  const baseSum = 0.4 + 0.25 + 0.1;
  const baseNorm = { visual: 0.4 / baseSum, textual: 0.25 / baseSum, attribute: 0.1 / baseSum };
  let best = null;
  let evalCount = 0;

  for (const w of simplex3(0.05)) {
    evalCount++;
    const scoreMat = combineMatrices(mats, w);
    const m = retrievalMetrics(scoreMat, truthCols);
    const dist =
      Math.abs(w.visual - baseNorm.visual) +
      Math.abs(w.textual - baseNorm.textual) +
      Math.abs(w.attribute - baseNorm.attribute);

    const better =
      !best ||
      m.mrr > best.metrics.mrr + 1e-6 ||
      (Math.abs(m.mrr - best.metrics.mrr) <= 1e-6 &&
        (m.recallAt1 > best.metrics.recallAt1 + 1e-6 ||
          (Math.abs(m.recallAt1 - best.metrics.recallAt1) <= 1e-6 && dist < best.dist)));

    if (better) {
      best = { weights: w, metrics: m, dist };
    }
  }
  return { ...best, evalCount };
}

function main() {
  const t0 = Date.now();
  const items = parseCsv(path.join(DATASET_DIR, "metadata", "items.csv"));
  const splits = {
    train: parseCsv(path.join(DATASET_DIR, "splits", "train.csv")).map((r) => r.item_id),
    validation: parseCsv(path.join(DATASET_DIR, "splits", "validation.csv")).map((r) => r.item_id),
    test: parseCsv(path.join(DATASET_DIR, "splits", "test.csv")).map((r) => r.item_id),
  };
  const gtRows = parseCsv(path.join(ROOT, "research", "annotations", "ground_truth.csv"));

  const itemById = new Map(items.map((r) => [r.item_id, r]));
  const lostItems = items.filter((r) => r.role === "lost");
  const foundItems = items.filter((r) => r.role === "found");
  const lostIdx = new Map(lostItems.map((r, i) => [r.item_id, i]));
  const foundIdx = new Map(foundItems.map((r, i) => [r.item_id, i]));

  const textVectorsAll = buildTextVocabulary(items);
  const lostTextVecs = lostItems.map((r) => textVectorsAll[items.indexOf(r)]);
  const foundTextVecs = foundItems.map((r) => textVectorsAll[items.indexOf(r)]);

  console.log(`Loaded ${items.length} OpenImages-V7 items (${lostItems.length} lost, ${foundItems.length} found).`);
  const lostVisVecs = extractBatchVisualVectors(lostItems, false);
  const foundVisAsProvided = extractBatchVisualVectors(foundItems, false);
  const foundVisHard = extractBatchVisualVectors(foundItems, true);

  const initWeights = { visual: 0.4, textual: 0.25, attribute: 0.1 };

  const evalSetting = (foundVisVecs, settingName) => {
    const runSplit = (qIds, gIds) => {
      const gPos = new Map(gIds.map((id, i) => [id, i]));
      const foundByGroup = new Map(gIds.map((id) => [itemById.get(id).physical_group_id, id]));
      const truthCols = qIds.map((qid) => {
        const grp = itemById.get(qid).physical_group_id;
        return gPos.get(foundByGroup.get(grp));
      });

      const mats = {
        visual: computeMatrix(qIds, gIds, lostIdx, foundIdx, lostVisVecs, foundVisVecs),
        textual: computeMatrix(qIds, gIds, lostIdx, foundIdx, lostTextVecs, foundTextVecs),
        attribute: computeMatrix(qIds, gIds, lostIdx, foundIdx, null, null, (qi, gj) =>
          computeAttributeSim(lostItems[qi], foundItems[gj])
        ),
      };
      return { mats, truthCols };
    };

    const valQ = splits.validation.filter((id) => lostIdx.has(id));
    const valG = splits.validation.filter((id) => foundIdx.has(id));
    const testQ = splits.test.filter((id) => lostIdx.has(id));
    const testG = splits.test.filter((id) => foundIdx.has(id));
    const allQ = lostItems.map((r) => r.item_id);
    const allG = foundItems.map((r) => r.item_id);

    const valData = runSplit(valQ, valG);
    const testData = runSplit(testQ, testG);
    const fullData = runSplit(allQ, allG);

    const gridRes = gridSearch3(valData.mats, valData.truthCols);
    const configs = {
      "Visual only (RGB/Spatial)": { visual: 1, textual: 0, attribute: 0 },
      "Text only (TF-IDF)": { visual: 0, textual: 1, attribute: 0 },
      "Attributes only": { visual: 0, textual: 0, attribute: 1 },
      "Visual + Text": { visual: 0.5, textual: 0.5, attribute: 0 },
      "Multimodal (initial 0.40/0.25/0.10)": initWeights,
      "Multimodal (tuned on validation)": gridRes.weights,
    };

    const testMetrics = {};
    const fullMetrics = {};
    for (const [label, w] of Object.entries(configs)) {
      testMetrics[label] = retrievalMetrics(combineMatrices(testData.mats, w), testData.truthCols);
      fullMetrics[label] = retrievalMetrics(combineMatrices(fullData.mats, w), fullData.truthCols);
    }

    // Threshold sweep across the 1,250 annotated ground-truth pairs (250 pos + 1000 neg)
    const tunedW = gridRes.weights;
    const sumW = tunedW.visual + tunedW.textual + tunedW.attribute || 1;
    const wVis = tunedW.visual / sumW;
    const wTxt = tunedW.textual / sumW;
    const wAtt = tunedW.attribute / sumW;

    const gtScores = gtRows.map((row) => {
      const qi = lostIdx.get(row.query_id);
      const gj = foundIdx.get(row.candidate_id);
      const sVis = fullData.mats.visual[qi][gj];
      const sTxt = fullData.mats.textual[qi][gj];
      const sAtt = fullData.mats.attribute[qi][gj];
      const combined = wVis * sVis + wTxt * sTxt + wAtt * sAtt;
      return {
        label: Number(row.label),
        combined,
        sVis,
        sTxt,
        sAtt,
      };
    });

    const thresholds = [0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75];
    const thresholdSweep = thresholds.map((tau) => {
      let tp = 0, fp = 0, tn = 0, fn = 0;
      for (const r of gtScores) {
        const pred = r.combined >= tau ? 1 : 0;
        if (pred === 1 && r.label === 1) tp++;
        else if (pred === 1 && r.label === 0) fp++;
        else if (pred === 0 && r.label === 0) tn++;
        else fn++;
      }
      const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
      const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
      const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
      return {
        threshold: tau,
        precision: Number(precision.toFixed(4)),
        recall: Number(recall.toFixed(4)),
        f1_score: Number(f1.toFixed(4)),
        tp,
        fp,
        tn,
        fn,
      };
    });

    return {
      setting: settingName,
      validationQueries: valQ.length,
      testQueries: testQ.length,
      fullQueries: allQ.length,
      simplexEvaluated: gridRes.evalCount,
      tunedWeights3Factor: gridRes.weights,
      validationTunedMetrics: gridRes.metrics,
      test: testMetrics,
      fullGallery250: fullMetrics,
      thresholdSweep,
    };
  };

  const asProvided = evalSetting(foundVisAsProvided, "as_provided");
  const hard = evalSetting(foundVisHard, "hard");

  // Map best 3-factor weights into 5-factor weights (reserving 0.10 loc + 0.05 time for live Sylhet reports)
  const tw = asProvided.tunedWeights3Factor;
  const scale5 = 0.85;
  const tuned5 = {
    visual: Number((tw.visual * scale5).toFixed(2)),
    textual: Number((tw.textual * scale5).toFixed(2)),
    location: 0.1,
    time: 0.05,
    attribute: 0,
  };
  tuned5.attribute = Number((1 - (tuned5.visual + tuned5.textual + tuned5.location + tuned5.time)).toFixed(2));

  // Build 24 representative paired OpenImages-V7 samples across categories (18 positive + 6 hard distractors)
  const samplePairs = [];
  const seenCats = new Set();
  const chosenLost = [];
  for (const l of lostItems) {
    if (chosenLost.length >= 18) break;
    if (!seenCats.has(l.category) || chosenLost.length >= 6) {
      seenCats.add(l.category);
      chosenLost.push(l);
    }
  }

  for (let idx = 0; idx < chosenLost.length; idx++) {
    const l = chosenLost[idx];
    const f = foundItems.find((cand) => cand.physical_group_id === l.physical_group_id);
    if (!f) continue;
    const qi = lostIdx.get(l.item_id);
    const gj = foundIdx.get(f.item_id);
    const vSim = Math.max(0, Math.min(1, dot(lostVisVecs[qi], foundVisAsProvided[gj])));
    const tSim = Math.max(0, Math.min(1, dot(lostTextVecs[qi], foundTextVecs[gj])));
    const aSim = computeAttributeSim(l, f);
    const wSum = tw.visual + tw.textual + tw.attribute || 1;
    const comb = ((tw.visual * vSim + tw.textual * tSim + tw.attribute * aSim) / wSum) * 100;

    samplePairs.push({
      pairId: samplePairs.length + 1,
      groupId: l.physical_group_id,
      isGroundTruthMatch: true,
      category: l.category,
      color: l.color,
      lost: {
        itemId: l.item_id,
        description: l.description,
        imageUrl: `/api/openimages/${path.basename(l.image_path)}`,
        sourceDataset: l.source_dataset,
        originalImageId: l.original_image_id,
        license: l.license,
      },
      found: {
        itemId: f.item_id,
        description: f.description,
        imageUrl: `/api/openimages/${path.basename(f.image_path)}`,
        sourceDataset: f.source_dataset,
        originalImageId: f.original_image_id,
        license: f.license,
      },
      scores: {
        visual: Number((vSim * 100).toFixed(1)),
        textual: Number((tSim * 100).toFixed(1)),
        attribute: Number((aSim * 100).toFixed(1)),
        combined: Number(comb.toFixed(1)),
      },
    });
  }

  // Add 6 cross-group distractors from ground_truth.csv
  const negRows = gtRows.filter((r) => r.label === "0").slice(0, 6);
  for (const r of negRows) {
    const l = itemById.get(r.query_id);
    const f = itemById.get(r.candidate_id);
    if (!l || !f) continue;
    const qi = lostIdx.get(l.item_id);
    const gj = foundIdx.get(f.item_id);
    const vSim = Math.max(0, Math.min(1, dot(lostVisVecs[qi], foundVisAsProvided[gj])));
    const tSim = Math.max(0, Math.min(1, dot(lostTextVecs[qi], foundTextVecs[gj])));
    const aSim = computeAttributeSim(l, f);
    const wSum = tw.visual + tw.textual + tw.attribute || 1;
    const comb = ((tw.visual * vSim + tw.textual * tSim + tw.attribute * aSim) / wSum) * 100;
    samplePairs.push({
      pairId: samplePairs.length + 1,
      groupId: `${l.physical_group_id} vs ${f.physical_group_id}`,
      isGroundTruthMatch: false,
      category: l.category,
      color: `${l.color} vs ${f.color}`,
      lost: {
        itemId: l.item_id,
        description: l.description,
        imageUrl: `/api/openimages/${path.basename(l.image_path)}`,
        sourceDataset: l.source_dataset,
        originalImageId: l.original_image_id,
        license: l.license,
      },
      found: {
        itemId: f.item_id,
        description: f.description,
        imageUrl: `/api/openimages/${path.basename(f.image_path)}`,
        sourceDataset: f.source_dataset,
        originalImageId: f.original_image_id,
        license: f.license,
      },
      scores: {
        visual: Number((vSim * 100).toFixed(1)),
        textual: Number((tSim * 100).toFixed(1)),
        attribute: Number((aSim * 100).toFixed(1)),
        combined: Number(comb.toFixed(1)),
      },
    });
  }

  // Category distribution across all 500 items
  const categoryBreakdown = {};
  for (const it of items) {
    categoryBreakdown[it.category] = (categoryBreakdown[it.category] || 0) + 1;
  }

  fs.mkdirSync(RESULTS_DIR, { recursive: true });
  const output = {
    generatedAt: new Date().toISOString(),
    elapsedMs: Date.now() - t0,
    datasetSource: "Google Open Images V7 (https://storage.googleapis.com/openimages/web/index.html)",
    datasetStats: {
      totalItems: items.length,
      lostQueries: lostItems.length,
      foundGallery: foundItems.length,
      groundTruthPairsAnnotated: gtRows.length,
      positiveGroundTruthPairs: gtRows.filter((r) => r.label === "1").length,
      negativeDistractorPairs: gtRows.filter((r) => r.label === "0").length,
      trainSplitItems: splits.train.length,
      validationSplitItems: splits.validation.length,
      testSplitItems: splits.test.length,
      categoriesCount: Object.keys(categoryBreakdown).length,
      categoryBreakdown,
    },
    weights: {
      baseline5Factor: { visual: 0.4, textual: 0.25, location: 0.15, time: 0.1, attribute: 0.1 },
      tuned5Factor: tuned5,
      tuned3FactorValidation: tw,
    },
    settings: {
      as_provided: asProvided,
      hard,
    },
    samplePairs,
  };

  const outPath = path.join(RESULTS_DIR, "openimages_evaluation.json");
  fs.writeFileSync(outPath, JSON.stringify(output, null, 2));
  console.log(`Completed OpenImages-V7 evaluation in ${output.elapsedMs}ms -> ${outPath}`);
  console.log("Tuned 5-factor weights:", tuned5);
  console.log("As-provided test metrics (Tuned):", asProvided.test["Multimodal (tuned on validation)"]);
  console.log("As-provided 250-gallery metrics (Tuned):", asProvided.fullGallery250["Multimodal (tuned on validation)"]);
  console.log("Hard-perturbed 250-gallery metrics (Tuned):", hard.fullGallery250["Multimodal (tuned on validation)"]);
}

main();
