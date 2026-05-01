import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import decodeAudio from "audio-decode";

const START_ID = Number(process.env.START_ID || 1);
const END_ID = Number(process.env.END_ID || 721);
const CONCURRENCY = 6;
const OUTPUT_PATH = "data/pokemonCryFeatures.json";
const RAW_OUTPUT_PATH = "data/pokemonCryFeatures.raw.json";
const STATS_OUTPUT_PATH = "data/pokemonCryFeatures.stats.json";
const SKIPPED_PATH = "data/pokemonCryFeatures.skipped.json";
const CRY_URL_TEMPLATE =
  "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/{id}.ogg";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const featureKeys = [
  "duration",
  "rms",
  "peak",
  "attack",
  "brightness",
  "roughness",
  "zeroCrossing",
  "centroid",
  "dynamicRange",
  "silenceRatio",
  "onsetDensity",
  "spectralRolloff",
  "spectralFlatness",
  "burstiness",
  "crestFactor",
  "spectralSpread",
  "midBandPresence",
  "pitchMean",
  "pitchRange",
];

function sleep(milliseconds) {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

function roundFeature(value) {
  return Number(clamp01(value).toFixed(4));
}

function normalizeRange(value, min, max) {
  if (max <= min) {
    return 0;
  }

  return clamp01((value - min) / (max - min));
}

async function readJsonIfExists(targetPath, fallbackValue) {
  try {
    const content = await fs.readFile(path.join(projectRoot, targetPath), "utf8");
    return JSON.parse(content);
  } catch (error) {
    if (error?.code === "ENOENT") {
      return fallbackValue;
    }

    throw error;
  }
}

function mixToMono(audioBuffer) {
  const { numberOfChannels, length } = audioBuffer;

  if (numberOfChannels === 1) {
    return Float32Array.from(audioBuffer.getChannelData(0));
  }

  const mono = new Float32Array(length);

  for (let channelIndex = 0; channelIndex < numberOfChannels; channelIndex += 1) {
    const channelData = audioBuffer.getChannelData(channelIndex);

    for (let sampleIndex = 0; sampleIndex < length; sampleIndex += 1) {
      mono[sampleIndex] += channelData[sampleIndex];
    }
  }

  for (let sampleIndex = 0; sampleIndex < length; sampleIndex += 1) {
    mono[sampleIndex] /= numberOfChannels;
  }

  return mono;
}

function getPercentile(values, percentile) {
  if (!values.length) {
    return 0;
  }

  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * percentile;
  const lowerIndex = Math.floor(position);
  const upperIndex = Math.ceil(position);

  if (lowerIndex === upperIndex) {
    return sorted[lowerIndex];
  }

  const weight = position - lowerIndex;
  return sorted[lowerIndex] * (1 - weight) + sorted[upperIndex] * weight;
}

function getLoudestWindowStart(samples, windowSize) {
  if (samples.length <= windowSize) {
    return 0;
  }

  let bestStart = 0;
  let bestEnergy = 0;
  const hopSize = Math.max(128, Math.floor(windowSize / 4));

  for (let start = 0; start <= samples.length - windowSize; start += hopSize) {
    let energy = 0;

    for (let index = 0; index < windowSize; index += 1) {
      const sample = samples[start + index];
      energy += sample * sample;
    }

    if (energy > bestEnergy) {
      bestEnergy = energy;
      bestStart = start;
    }
  }

  return bestStart;
}

function extractActiveSamples(samples, sampleRate) {
  if (!samples.length) {
    return samples;
  }

  let peak = 0;
  let sumSquares = 0;

  for (let index = 0; index < samples.length; index += 1) {
    const absoluteValue = Math.abs(samples[index]);
    peak = Math.max(peak, absoluteValue);
    sumSquares += samples[index] * samples[index];
  }

  const rms = Math.sqrt(sumSquares / samples.length);
  const activityThreshold = Math.max(peak * 0.18, rms * 1.1, 0.018);

  let startIndex = -1;
  let endIndex = -1;

  for (let index = 0; index < samples.length; index += 1) {
    if (Math.abs(samples[index]) >= activityThreshold) {
      startIndex = index;
      break;
    }
  }

  for (let index = samples.length - 1; index >= 0; index -= 1) {
    if (Math.abs(samples[index]) >= activityThreshold) {
      endIndex = index;
      break;
    }
  }

  if (startIndex === -1 || endIndex === -1 || endIndex <= startIndex) {
    const fallbackWindowSize = Math.min(
      samples.length,
      Math.max(1024, Math.floor(sampleRate * 0.42)),
    );
    const fallbackStart = getLoudestWindowStart(samples, fallbackWindowSize);
    return samples.slice(fallbackStart, fallbackStart + fallbackWindowSize);
  }

  const paddingSamples = Math.floor(sampleRate * 0.045);
  const paddedStart = Math.max(0, startIndex - paddingSamples);
  const paddedEnd = Math.min(samples.length, endIndex + paddingSamples);

  return samples.slice(paddedStart, paddedEnd);
}

function computeMagnitudeSpectrum(samples, sampleRate) {
  const fftSize = Math.min(512, samples.length);

  if (fftSize < 2) {
    return [];
  }

  const windowedSamples = new Float32Array(fftSize);

  for (let index = 0; index < fftSize; index += 1) {
    const hannWeight = 0.5 - 0.5 * Math.cos((2 * Math.PI * index) / (fftSize - 1));
    windowedSamples[index] = samples[index] * hannWeight;
  }

  const magnitudes = [];

  for (let bin = 0; bin < fftSize / 2; bin += 1) {
    let real = 0;
    let imaginary = 0;

    for (let sampleIndex = 0; sampleIndex < fftSize; sampleIndex += 1) {
      const angle = (2 * Math.PI * bin * sampleIndex) / fftSize;
      real += windowedSamples[sampleIndex] * Math.cos(angle);
      imaginary -= windowedSamples[sampleIndex] * Math.sin(angle);
    }

    magnitudes.push({
      frequency: (bin * sampleRate) / fftSize,
      magnitude: Math.sqrt(real * real + imaginary * imaginary),
    });
  }

  return magnitudes;
}

function computeAttackPosition(samples, peak) {
  if (!peak) {
    return 1;
  }

  const threshold = peak * 0.8;

  for (let index = 0; index < samples.length; index += 1) {
    if (Math.abs(samples[index]) >= threshold) {
      return index / samples.length;
    }
  }

  return 1;
}

function buildAnalysisWindows(samples, sampleRate) {
  if (!samples.length) {
    return [];
  }

  const windowSize = Math.min(samples.length, Math.max(256, Math.floor(sampleRate * 0.046)));
  const hopSize = Math.max(96, Math.floor(windowSize * 0.45));
  const windows = [];

  for (let start = 0; start <= samples.length - windowSize; start += hopSize) {
    const frame = samples.slice(start, start + windowSize);
    let sumSquares = 0;
    let peak = 0;

    for (let index = 0; index < frame.length; index += 1) {
      const absoluteSample = Math.abs(frame[index]);
      sumSquares += frame[index] * frame[index];
      peak = Math.max(peak, absoluteSample);
    }

    windows.push({
      start,
      frame,
      rms: Math.sqrt(sumSquares / frame.length),
      peak,
    });
  }

  return windows.length ? windows : [{ start: 0, frame: samples, rms: 0, peak: 0 }];
}

function computeTemporalDescriptors(samples, sampleRate, peak, rms) {
  const silenceThreshold = Math.max(peak * 0.08, rms * 0.45, 0.006);
  let silentSamples = 0;

  for (let index = 0; index < samples.length; index += 1) {
    if (Math.abs(samples[index]) < silenceThreshold) {
      silentSamples += 1;
    }
  }

  const windows = buildAnalysisWindows(samples, sampleRate);
  const rmsFrames = windows.map((window) => window.rms);
  const meanRms =
    rmsFrames.reduce((sum, value) => sum + value, 0) / Math.max(1, rmsFrames.length);
  const onsetThreshold = Math.max(0.015, meanRms * 0.32);
  let onsetCount = 0;

  for (let index = 1; index < rmsFrames.length; index += 1) {
    if (rmsFrames[index] - rmsFrames[index - 1] > onsetThreshold) {
      onsetCount += 1;
    }
  }

  const variance =
    rmsFrames.reduce((sum, value) => sum + (value - meanRms) ** 2, 0) /
    Math.max(1, rmsFrames.length);
  const burstiness = Math.sqrt(variance) / Math.max(0.0001, meanRms);
  const durationSeconds = samples.length / sampleRate;

  return {
    silenceRatio: silentSamples / Math.max(1, samples.length),
    onsetDensity: onsetCount / Math.max(0.08, durationSeconds),
    burstiness,
  };
}

function computeSpectrumFlatness(magnitudes) {
  const safeMagnitudes = magnitudes.map((item) => Math.max(item.magnitude, 1e-8));
  const arithmeticMean =
    safeMagnitudes.reduce((sum, value) => sum + value, 0) / Math.max(1, safeMagnitudes.length);
  const geometricMean =
    Math.exp(
      safeMagnitudes.reduce((sum, value) => sum + Math.log(value), 0) /
        Math.max(1, safeMagnitudes.length),
    );

  return arithmeticMean ? geometricMean / arithmeticMean : 0;
}

function computeSpectralDescriptors(samples, sampleRate) {
  const windows = buildAnalysisWindows(samples, sampleRate)
    .sort((a, b) => b.rms - a.rms)
    .slice(0, 5);

  if (!windows.length) {
    return {
      centroid: 0,
      brightness: 0,
      spectralRolloff: 0,
      spectralFlatness: 0,
      spectralSpread: 0,
      midBandPresence: 0,
    };
  }

  let totalWeight = 0;
  let centroidAccumulator = 0;
  let brightnessAccumulator = 0;
  let rolloffAccumulator = 0;
  let flatnessAccumulator = 0;
  let spreadAccumulator = 0;
  let midBandAccumulator = 0;

  windows.forEach((window) => {
    const magnitudeSpectrum = computeMagnitudeSpectrum(window.frame, sampleRate);
    let totalMagnitude = 0;
    let weightedFrequency = 0;
    let highBandMagnitude = 0;
    let midBandMagnitude = 0;

    magnitudeSpectrum.forEach(({ frequency, magnitude }) => {
      totalMagnitude += magnitude;
      weightedFrequency += frequency * magnitude;
      if (frequency >= 1800) {
        highBandMagnitude += magnitude;
      }
      if (frequency >= 350 && frequency <= 2200) {
        midBandMagnitude += magnitude;
      }
    });

    if (!totalMagnitude) {
      return;
    }

    const centroidFrequency = weightedFrequency / totalMagnitude;
    let spreadWeightedSum = 0;

    magnitudeSpectrum.forEach(({ frequency, magnitude }) => {
      spreadWeightedSum += ((frequency - centroidFrequency) ** 2) * magnitude;
    });

    const rolloffTarget = totalMagnitude * 0.85;
    let cumulativeMagnitude = 0;
    let rolloffFrequency = 0;

    magnitudeSpectrum.forEach(({ frequency, magnitude }) => {
      if (!rolloffFrequency) {
        cumulativeMagnitude += magnitude;
        if (cumulativeMagnitude >= rolloffTarget) {
          rolloffFrequency = frequency;
        }
      }
    });

    const weight = Math.max(0.0001, window.rms);
    totalWeight += weight;
    centroidAccumulator += centroidFrequency * weight;
    brightnessAccumulator += (highBandMagnitude / totalMagnitude) * weight;
    midBandAccumulator += (midBandMagnitude / totalMagnitude) * weight;
    rolloffAccumulator += clamp01(rolloffFrequency / Math.max(1, sampleRate / 2)) * weight;
    flatnessAccumulator += computeSpectrumFlatness(magnitudeSpectrum) * weight;
    spreadAccumulator += Math.sqrt(spreadWeightedSum / totalMagnitude) * weight;
  });

  if (!totalWeight) {
    return {
      centroid: 0,
      brightness: 0,
      spectralRolloff: 0,
      spectralFlatness: 0,
      spectralSpread: 0,
      midBandPresence: 0,
    };
  }

  return {
    centroid: centroidAccumulator / totalWeight,
    brightness: brightnessAccumulator / totalWeight,
    spectralRolloff: rolloffAccumulator / totalWeight,
    spectralFlatness: flatnessAccumulator / totalWeight,
    spectralSpread: spreadAccumulator / totalWeight,
    midBandPresence: midBandAccumulator / totalWeight,
  };
}

function estimateFramePitch(frame, sampleRate, minHz = 80, maxHz = 1400) {
  if (!frame.length) {
    return 0;
  }

  let mean = 0;
  for (let index = 0; index < frame.length; index += 1) {
    mean += frame[index];
  }
  mean /= frame.length;

  const centered = new Float32Array(frame.length);
  let energy = 0;

  for (let index = 0; index < frame.length; index += 1) {
    const value = frame[index] - mean;
    centered[index] = value;
    energy += value * value;
  }

  if (energy < 1e-5) {
    return 0;
  }

  const minLag = Math.max(2, Math.floor(sampleRate / maxHz));
  const maxLag = Math.min(frame.length - 2, Math.floor(sampleRate / minHz));

  if (maxLag <= minLag) {
    return 0;
  }

  let bestLag = 0;
  let bestCorrelation = 0;

  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let sum = 0;

    for (let index = 0; index < frame.length - lag; index += 1) {
      sum += centered[index] * centered[index + lag];
    }

    const normalizedCorrelation = sum / energy;
    if (normalizedCorrelation > bestCorrelation) {
      bestCorrelation = normalizedCorrelation;
      bestLag = lag;
    }
  }

  if (!bestLag || bestCorrelation < 0.22) {
    return 0;
  }

  return sampleRate / bestLag;
}

function computePitchDescriptors(samples, sampleRate) {
  const windows = buildAnalysisWindows(samples, sampleRate)
    .sort((a, b) => b.rms - a.rms)
    .slice(0, 8);

  const pitchFrames = windows
    .map((window) => ({
      pitchHz: estimateFramePitch(window.frame, sampleRate),
      weight: Math.max(0.0001, window.rms),
    }))
    .filter((frame) => frame.pitchHz > 0);

  if (!pitchFrames.length) {
    return {
      pitchMeanHz: 0,
      pitchRangeHz: 0,
    };
  }

  const totalWeight = pitchFrames.reduce((sum, frame) => sum + frame.weight, 0);
  const pitchMeanHz =
    pitchFrames.reduce((sum, frame) => sum + frame.pitchHz * frame.weight, 0) /
    Math.max(0.0001, totalWeight);
  const pitchValues = pitchFrames.map((frame) => frame.pitchHz);
  const pitchRangeHz = Math.max(0, Math.max(...pitchValues) - Math.min(...pitchValues));

  return {
    pitchMeanHz,
    pitchRangeHz,
  };
}

function extractRawFeatures(audioBuffer) {
  const sampleRate = audioBuffer.sampleRate;
  const monoSamples = extractActiveSamples(mixToMono(audioBuffer), sampleRate);
  const absoluteSamples = Array.from(monoSamples, (sample) => Math.abs(sample));

  let sumSquares = 0;
  let peak = 0;
  let zeroCrossings = 0;
  let roughnessAccumulator = 0;

  for (let index = 0; index < monoSamples.length; index += 1) {
    const sample = monoSamples[index];
    const absoluteSample = Math.abs(sample);
    sumSquares += sample * sample;
    peak = Math.max(peak, absoluteSample);

    if (index > 0) {
      roughnessAccumulator += Math.abs(sample - monoSamples[index - 1]);
      const previousSample = monoSamples[index - 1];
      if ((sample >= 0 && previousSample < 0) || (sample < 0 && previousSample >= 0)) {
        zeroCrossings += 1;
      }
    }
  }

  const duration = monoSamples.length / sampleRate;
  const rms = Math.sqrt(sumSquares / Math.max(1, monoSamples.length));
  const dynamicRange =
    getPercentile(absoluteSamples, 0.95) - getPercentile(absoluteSamples, 0.1);
  const attack = 1 - computeAttackPosition(monoSamples, peak);
  const roughness = roughnessAccumulator / Math.max(1, monoSamples.length - 1);
  const zeroCrossing = zeroCrossings / Math.max(1, monoSamples.length - 1);
  const crestFactor = peak / Math.max(0.0001, rms);
  const temporalDescriptors = computeTemporalDescriptors(monoSamples, sampleRate, peak, rms);
  const spectralDescriptors = computeSpectralDescriptors(monoSamples, sampleRate);
  const pitchDescriptors = computePitchDescriptors(monoSamples, sampleRate);

  return {
    duration,
    rms,
    peak,
    attack,
    brightness: spectralDescriptors.brightness,
    roughness,
    zeroCrossing,
    centroid: spectralDescriptors.centroid,
    dynamicRange,
    silenceRatio: temporalDescriptors.silenceRatio,
    onsetDensity: temporalDescriptors.onsetDensity,
    spectralRolloff: spectralDescriptors.spectralRolloff,
    spectralFlatness: spectralDescriptors.spectralFlatness,
    burstiness: temporalDescriptors.burstiness,
    crestFactor,
    spectralSpread: spectralDescriptors.spectralSpread,
    midBandPresence: spectralDescriptors.midBandPresence,
    pitchMean: pitchDescriptors.pitchMeanHz,
    pitchRange: pitchDescriptors.pitchRangeHz,
  };
}

function computeNormalizationStats(rawEntries) {
  const stats = {};

  for (const featureKey of featureKeys) {
    const values = rawEntries
      .map((entry) => entry.raw[featureKey])
      .filter((value) => Number.isFinite(value));

    if (!values.length) {
      stats[featureKey] = { min: 0, max: 1 };
      continue;
    }

    const min = getPercentile(values, 0.02);
    const max = getPercentile(values, 0.98);
    stats[featureKey] = {
      min,
      max: max > min ? max : min + 1,
    };
  }

  return stats;
}

function normalizeEntries(rawEntries, stats) {
  return rawEntries.map((entry) => {
    const normalizedEntry = { id: entry.id };

    for (const featureKey of featureKeys) {
      const bounds = stats[featureKey];
      normalizedEntry[featureKey] = roundFeature(
        normalizeRange(entry.raw[featureKey], bounds.min, bounds.max),
      );
    }

    return normalizedEntry;
  });
}

function createCryUrl(id) {
  return CRY_URL_TEMPLATE.replace("{id}", String(id));
}

async function fetchCryBuffer(id) {
  const response = await fetch(createCryUrl(id));

  if (!response.ok) {
    throw new Error(`http-${response.status}`);
  }

  return Buffer.from(await response.arrayBuffer());
}

async function analyzeCry(id) {
  let lastError = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const cryBuffer = await fetchCryBuffer(id);
      const audioBuffer = await decodeAudio(cryBuffer);
      return {
        id,
        raw: extractRawFeatures(audioBuffer),
      };
    } catch (error) {
      lastError = error;
      if (attempt === 0) {
        await sleep(80);
      }
    }
  }

  throw lastError;
}

async function runWithConcurrency(items, limit, worker) {
  const results = [];
  let nextIndex = 0;

  async function runner() {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex;
      nextIndex += 1;
      results[currentIndex] = await worker(items[currentIndex], currentIndex);
    }
  }

  const runners = Array.from({ length: Math.min(limit, items.length) }, () => runner());
  await Promise.all(runners);
  return results;
}

async function main() {
  if (typeof fetch !== "function") {
    throw new Error("This script requires Node.js 18 or newer with global fetch support.");
  }

  const requestedIds = Array.from(
    { length: END_ID - START_ID + 1 },
    (_, index) => START_ID + index,
  );
  const existingRawEntries = await readJsonIfExists(RAW_OUTPUT_PATH, []);
  const existingNormalizedEntries = await readJsonIfExists(OUTPUT_PATH, []);
  const existingRawById = new Map(existingRawEntries.map((entry) => [entry.id, entry]));
  const existingSkipped = await readJsonIfExists(SKIPPED_PATH, []);
  const skippedSet = new Set(existingSkipped);
  const hasCompleteRawEntry = (entry) =>
    Boolean(entry?.raw) &&
    featureKeys.every((featureKey) => Number.isFinite(entry.raw[featureKey]));

  requestedIds.forEach((id) => {
    if (hasCompleteRawEntry(existingRawById.get(id))) {
      skippedSet.delete(id);
    }
  });

  const ids = requestedIds.filter((id) => {
    return !hasCompleteRawEntry(existingRawById.get(id));
  });
  let completed = 0;

  if (!existingRawEntries.length && existingNormalizedEntries.length) {
    const isFullBootstrapRange = START_ID === 1 && END_ID >= 721;
    if (!isFullBootstrapRange) {
      throw new Error(
        "raw-cache-bootstrap-required: run START_ID=1 END_ID=721 node scripts/analyze-cries.js once before incremental appends.",
      );
    }
  }

  console.log(
    `Analyzing Pokemon cries ${START_ID}..${END_ID} with concurrency ${CONCURRENCY} (${ids.length} missing ids)`,
  );

  if (ids.length) {
    await runWithConcurrency(ids, CONCURRENCY, async (id, index) => {
      try {
        const result = await analyzeCry(id);
        existingRawById.set(id, result);
        skippedSet.delete(id);
        completed += 1;
        console.log(`[${index + 1}/${ids.length}] analyzed #${id}`);
        return result;
      } catch (error) {
        skippedSet.add(id);
        completed += 1;
        console.warn(`[${index + 1}/${ids.length}] skipped #${id}: ${error.message}`);
        return null;
      } finally {
        if (completed === ids.length || completed % 25 === 0) {
          console.log(
            `Progress: ${completed}/${ids.length} processed, skipped ${skippedSet.size}`,
          );
        }
      }
    });
  } else {
    console.log("No missing cry ids detected. Reusing existing raw cache.");
  }

  const rawEntries = [...existingRawById.values()]
    .filter((entry) => entry.id >= START_ID && entry.id <= END_ID)
    .sort((a, b) => a.id - b.id);
  const normalizationStats = computeNormalizationStats(rawEntries);
  const normalizedEntries = normalizeEntries(rawEntries, normalizationStats);

  await fs.writeFile(
    path.join(projectRoot, RAW_OUTPUT_PATH),
    `${JSON.stringify(
      [...existingRawById.values()].sort((a, b) => a.id - b.id),
      null,
      2,
    )}\n`,
    "utf8",
  );

  await fs.writeFile(
    path.join(projectRoot, OUTPUT_PATH),
    `${JSON.stringify(normalizedEntries, null, 2)}\n`,
    "utf8",
  );
  await fs.writeFile(
    path.join(projectRoot, STATS_OUTPUT_PATH),
    `${JSON.stringify(normalizationStats, null, 2)}\n`,
    "utf8",
  );
  await fs.writeFile(
    path.join(projectRoot, SKIPPED_PATH),
    `${JSON.stringify([...skippedSet].sort((a, b) => a - b), null, 2)}\n`,
    "utf8",
  );

  console.log("");
  console.log(`Saved ${normalizedEntries.length} cry feature rows to ${OUTPUT_PATH}`);
  console.log(`Saved ${rawEntries.length} raw cry feature rows to ${RAW_OUTPUT_PATH}`);
  console.log(`Saved normalization stats to ${STATS_OUTPUT_PATH}`);
  console.log(`Saved ${skippedSet.size} skipped ids to ${SKIPPED_PATH}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
