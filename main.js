const screenNames = [
  "fanNotice",
  "home",
  "record",
  "analyzing",
  "result",
];

const screenElements = Object.fromEntries(
  screenNames.map((name) => [
    name,
    document.querySelector(`[data-screen="${name}"]`),
  ]),
);

const countdownDisplay = document.querySelector("#countdownDisplay");
const startRecordingButton = document.querySelector("#startRecordingButton");
const recordMonitorScreen = document.querySelector(".record-monitor-screen");
const waveformCanvas = document.querySelector("#recordWaveformCanvas");
const recordStatusMessage = document.querySelector("#recordStatusMessage");
const analyzingStepText = document.querySelector("#analyzingStepText");
const analyzingProgressBar = document.querySelector("#analyzingProgressBar");
const analyzingScannerTargets = document.querySelector("#analyzingScannerTargets");
const playOriginalAudioButton = document.querySelector("#playOriginalAudioButton");
const playConvertedAudioButton = document.querySelector("#playConvertedAudioButton");
const playTopMatchCryButton = document.querySelector("#playTopMatchCryButton");
const saveResultImageButton = document.querySelector("#saveResultImageButton");
const toastViewport = document.querySelector("#toastViewport");
const resultPrimaryType = document.querySelector("#resultPrimaryType");
const resultSecondaryType = document.querySelector("#resultSecondaryType");
const resultTypeDivider = document.querySelector("#resultTypeDivider");
const resultTypeTitle = document.querySelector("#resultTypeTitle");
const resultMatch1Name = document.querySelector("#resultMatch1Name");
const resultMatch1Types = document.querySelector("#resultMatch1Types");
const resultMatch1Id = document.querySelector("#resultMatch1Id");
const resultMatch1Score = document.querySelector("#resultMatch1Score");
const resultMatch1Source = document.querySelector("#resultMatch1Source");
const resultMatch1Media = document.querySelector("#resultMatch1Media");
const resultMatch1Image = document.querySelector("#resultMatch1Image");
const playMatch1CryButton = document.querySelector("#playMatch1CryButton");
const resultMatch2Name = document.querySelector("#resultMatch2Name");
const resultMatch2Types = document.querySelector("#resultMatch2Types");
const resultMatch2Id = document.querySelector("#resultMatch2Id");
const resultMatch2Score = document.querySelector("#resultMatch2Score");
const resultMatch2Source = document.querySelector("#resultMatch2Source");
const resultMatch2Media = document.querySelector("#resultMatch2Media");
const resultMatch2Image = document.querySelector("#resultMatch2Image");
const playMatch2CryButton = document.querySelector("#playMatch2CryButton");

const analyzingSteps = [
  "음역대 측정 중...",
  "이수재에게 보내는 중...",
  "이수재의 응답을 기다리는 중...",
  "타입 에너지 감지 중...",
  "관동부터 칼로스지방의 울음소리 데이터와 비교 중...",
];

const similarityWeights = {
  duration: 0.8,
  rms: 0.7,
  peak: 0.6,
  attack: 1.2,
  brightness: 1.3,
  roughness: 1.1,
  zeroCrossing: 1.0,
  centroid: 1.2,
  dynamicRange: 0.8,
  silenceRatio: 0.9,
  onsetDensity: 1.0,
  spectralRolloff: 1.15,
  spectralFlatness: 0.95,
  burstiness: 0.85,
  crestFactor: 0.9,
  spectralSpread: 1.0,
  midBandPresence: 0.82,
  pitchMean: 1.18,
  pitchRange: 0.84,
};

const fallbackTypeNames = {
  normal: "노말",
  fire: "불꽃",
  water: "물",
  electric: "전기",
  grass: "풀",
  ice: "얼음",
  fighting: "격투",
  poison: "독",
  ground: "땅",
  flying: "비행",
  psychic: "에스퍼",
  bug: "벌레",
  rock: "바위",
  ghost: "고스트",
  dragon: "드래곤",
  dark: "악",
  steel: "강철",
  fairy: "페어리",
};

const typeThemeMap = {
  normal: { bg: "#9ca6bb", color: "#1f2238", border: "#58627b" },
  fire: { bg: "#ff7d4f", color: "#341626", border: "#8e3c2d" },
  water: { bg: "#4ec3ff", color: "#13254b", border: "#24558a" },
  electric: { bg: "#f3dc4d", color: "#332b0f", border: "#8a7420" },
  grass: { bg: "#6fdc8c", color: "#173726", border: "#2a7442" },
  ice: { bg: "#8af0f0", color: "#163946", border: "#3f8e97" },
  fighting: { bg: "#db6a63", color: "#34151d", border: "#87423d" },
  poison: { bg: "#bf6cff", color: "#2e1942", border: "#6b3899" },
  ground: { bg: "#d3a062", color: "#342313", border: "#8a6330" },
  flying: { bg: "#8db8ff", color: "#20254a", border: "#4a5fa5" },
  psychic: { bg: "#ff77b2", color: "#431935", border: "#9c4570" },
  bug: { bg: "#afd44a", color: "#263414", border: "#647b24" },
  rock: { bg: "#c4a96d", color: "#372816", border: "#786239" },
  ghost: { bg: "#8a77dd", color: "#241a45", border: "#50438a" },
  dragon: { bg: "#6f91ff", color: "#1b1d48", border: "#4252a5" },
  dark: { bg: "#68718b", color: "#101623", border: "#3a4256" },
  steel: { bg: "#91b7bf", color: "#17323d", border: "#4d6f78" },
  fairy: { bg: "#ff9bd2", color: "#4a1f39", border: "#a45580" },
};

const fallbackTopMatches = [
  {
    id: 94,
    name: "gengar",
    nameKo: "팬텀",
    image: "",
    generation: 1,
    similarity: 86,
    typeSource: "ghost",
    types: ["ghost", "poison"],
  },
  {
    id: 25,
    name: "pikachu",
    nameKo: "피카츄",
    image: "",
    generation: 1,
    similarity: 79,
    typeSource: "electric",
    types: ["electric"],
  },
];

const appState = {
  originalAudioBlob: null,
  originalAudioUrl: null,
  convertedAudioBlob: null,
  convertedAudioUrl: null,
  userFeatures: null,
  topMatches: null,
  finalTypes: null,
  pokemonFeaturesData: null,
  pokemonMetaData: null,
  dataLoadFailed: false,
  debugStats: {
    analysesRun: 0,
    styleCounts: {},
    presetCounts: {},
    topMatchCounts: {},
    finalTypeCounts: {},
    eggGroupCounts: {},
    recentRuns: [],
    lastConversion: null,
    lastMatchSelection: null,
  },
};

let countdownTimeoutId = null;
let waveformFrameId = null;
let waveformPhase = 0;
let isRecordingSequenceActive = false;
let analyzingTimeoutIds = [];
let scannerTargetIntervalId = null;
let mediaStream = null;
let mediaRecorder = null;
let mediaRecorderChunks = [];
let recordingStopTimeoutId = null;
let originalAudioElement = null;
let convertedAudioElement = null;
let pokemonCryAudioElement = null;
let recordAudioContext = null;
let recordAnalyserNode = null;
let recordSourceNode = null;
let recordTimeDomainData = null;
let shouldProcessRecordingResult = false;
let analyzingRunId = 0;
let pokemonFeatureDataPromise = null;
let pokemonMetaDataPromise = null;
let preloadPokemonDataPromise = null;
let typeNamesDataPromise = null;
let typeTitlesDataPromise = null;
let convertedAudioRenderPromise = null;
let typeNameMap = { ...fallbackTypeNames };
let typeTitleMap = {};
let artworkLoadRunId = 0;
let lastToastFingerprint = "";
let lastToastTimestamp = 0;

const fallbackArtworkUrl = "./assets/ui/fallback-monster.svg";
const pokemonCryBaseUrl =
  "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest";

const uiMessages = {
  microphonePermission:
    "마이크 권한이 필요합니다. 인간성을 포기하려면 마이크를 허용해주세요.",
  mediaRecorderUnsupported:
    "이 브라우저의 녹음 장치가 아직 각성하지 않았습니다. 최신 Safari나 Chrome에서 다시 시도해주세요.",
  quietAudio: "울음소리가 너무 조용합니다. 조금 더 야생적으로 울어주세요.",
  audioDecodeFailed:
    "녹음 파형을 해독하지 못했습니다. 이번 울음소리는 도감에 등록되지 않았습니다. 다시 시도해주세요.",
  featureExtractionFailed:
    "울음 특징값 계산에 실패했습니다. 울음 패턴을 다시 한번 들려주세요.",
  pokemonFeaturesLoadFailed:
    "포켓몬 울음 데이터 도감이 잠시 닫혀 있습니다. 임시 연구 데이터로 이어갑니다.",
  pokemonMetaLoadFailed:
    "포켓몬 메타 도감이 잠시 비어 있습니다. 임시 연구 데이터로 이어갑니다.",
  imageLoadFailed:
    "포켓몬 초상화가 도망쳤습니다. 실루엣 카드로 대신 분석을 이어갑니다.",
  cryPlaybackFailed: "울음소리 파일을 불러오지 못했습니다. 잠시 후 다시 눌러주세요.",
  resultSaveFailed:
    "결과 카드 저장에 실패했습니다. 연구소 스냅샷 장치가 잠깐 삐걱거렸어요.",
  safariAudioRestriction:
    "이 브라우저는 사용자 손가락의 승인을 원합니다. 버튼을 다시 한 번 눌러 재생해주세요.",
  originalPlaybackFailed:
    "원본 울음 재생에 실패했습니다. 파일이 잠깐 수줍어하는 중입니다.",
  convertedPlaybackFailed:
    "변환된 울음소리를 재생하지 못했습니다. 이번엔 원본만 들을 수 있습니다.",
  microphoneStartFailed:
    "마이크를 시작하지 못했습니다. 연구 장비를 다시 깨워볼게요. 한 번 더 시도해주세요.",
  waveformMonitorUnavailable:
    "파형 모니터가 잠깐 졸고 있습니다. 녹음은 계속 진행할게요.",
  analysisFallback:
    "분석 장치가 살짝 흔들렸습니다. 임시 도감 결과로 이어갑니다.",
};

function setRecordStatus(message = "", isError = false) {
  if (!recordStatusMessage) {
    return;
  }

  recordStatusMessage.textContent = message;
  recordStatusMessage.classList.toggle("is-error", isError);
}

function showToast(message, options = {}) {
  if (!toastViewport || !message) {
    return;
  }

  const {
    tone = "error",
    title = tone === "error" ? "LAB ALERT" : tone === "success" ? "SAVE OK" : "LAB NOTE",
    duration = 3400,
  } = options;
  const fingerprint = `${tone}:${title}:${message}`;
  const now = Date.now();

  if (fingerprint === lastToastFingerprint && now - lastToastTimestamp < 1400) {
    return;
  }

  lastToastFingerprint = fingerprint;
  lastToastTimestamp = now;

  const toast = document.createElement("article");
  toast.className = `toast toast--${tone}`;
  toast.setAttribute("role", tone === "error" ? "alert" : "status");

  const titleElement = document.createElement("p");
  titleElement.className = "toast-title";
  titleElement.textContent = title;

  const messageElement = document.createElement("p");
  messageElement.className = "toast-message";
  messageElement.textContent = message;

  toast.append(titleElement, messageElement);
  toastViewport.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, duration);
}

function showError(message, options = {}) {
  showToast(message, {
    tone: "error",
    ...options,
  });
}

function setRecordError(message) {
  setRecordStatus(message, true);
  showError(message);
}

function isPlaybackRestrictionError(error) {
  return (
    error?.name === "NotAllowedError" ||
    error?.name === "AbortError" ||
    /gesture|user activation|interact|play\(\) failed/i.test(error?.message || "")
  );
}

function isFiniteFeatureValue(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function revokeOriginalAudioUrl() {
  if (appState.originalAudioUrl) {
    URL.revokeObjectURL(appState.originalAudioUrl);
    appState.originalAudioUrl = null;
  }
}

function revokeConvertedAudioUrl() {
  if (appState.convertedAudioUrl) {
    URL.revokeObjectURL(appState.convertedAudioUrl);
    appState.convertedAudioUrl = null;
  }
}

function stopMediaStreamTracks() {
  if (!mediaStream) {
    return;
  }

  mediaStream.getTracks().forEach((track) => {
    track.stop();
  });
  mediaStream = null;
}

function clearRecordingTimers() {
  if (countdownTimeoutId) {
    window.clearTimeout(countdownTimeoutId);
    countdownTimeoutId = null;
  }

  if (recordingStopTimeoutId) {
    window.clearTimeout(recordingStopTimeoutId);
    recordingStopTimeoutId = null;
  }
}

function clearWaveformAnimation() {
  if (waveformFrameId) {
    window.cancelAnimationFrame(waveformFrameId);
    waveformFrameId = null;
  }
}

function drawIdleWaveform() {
  if (!waveformCanvas) {
    return;
  }

  const context = waveformCanvas.getContext("2d");

  if (!context) {
    return;
  }

  const { width, height } = waveformCanvas;
  context.clearRect(0, 0, width, height);
  context.fillStyle = "rgba(15, 45, 52, 0.3)";
  context.fillRect(0, 0, width, height);

  context.strokeStyle = "rgba(23, 34, 79, 0.08)";
  context.lineWidth = 1;

  for (let y = 10; y < height; y += 16) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }

  context.strokeStyle = "rgba(23, 34, 79, 0.28)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(0, height / 2);
  context.lineTo(width, height / 2);
  context.stroke();
}

function resetRecordVisualState() {
  clearWaveformAnimation();
  drawIdleWaveform();

  if (recordMonitorScreen) {
    recordMonitorScreen.style.setProperty("--record-reactivity", "0");
  }
}

async function teardownRecordAudioGraph() {
  clearWaveformAnimation();
  recordTimeDomainData = null;
  recordAnalyserNode = null;
  recordSourceNode = null;

  if (recordAudioContext) {
    const audioContextToClose = recordAudioContext;
    recordAudioContext = null;
    await audioContextToClose.close().catch(() => {});
  }
}

function getSupportedMimeType() {
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) {
    return "";
  }

  const preferredTypes = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];

  return preferredTypes.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

function updateOriginalAudioPlaybackState() {
  if (!playOriginalAudioButton) {
    return;
  }

  playOriginalAudioButton.disabled = !appState.originalAudioBlob;
}

function updateConvertedAudioPlaybackState() {
  if (!playConvertedAudioButton) {
    return;
  }

  playConvertedAudioButton.disabled = !appState.convertedAudioBlob;
}

function updateUserFeaturesDebugPanel() {
  console.debug("[poke-cry-analyzer] userFeatures", appState.userFeatures || {});
  console.debug("[poke-cry-analyzer] debugStats", appState.debugStats);
}

function incrementDebugBucket(bucket, key) {
  if (!key) {
    return;
  }

  bucket[key] = (bucket[key] || 0) + 1;
}

function getRecentRunSummary(topMatches, finalTypes) {
  const matchNames = (topMatches || [])
    .slice(0, 2)
    .map((match) => match?.nameKo || match?.name)
    .filter(Boolean);
  const generations = (topMatches || [])
    .slice(0, 2)
    .map((match) => match?.generation)
    .filter((generation) => typeof generation === "number");

  return {
    style: appState.debugStats.lastConversion?.style || null,
    topMatches: matchNames,
    generations,
    eggGroups: (topMatches || [])
      .slice(0, 2)
      .map((match) => (match?.eggGroups || []).slice(0, 2))
      .flat()
      .filter(Boolean),
    finalTypes: (finalTypes || []).map((typeName) => typeToKo(typeName)),
  };
}

function recordDebugAnalysisStats(topMatches, finalTypes) {
  const debugStats = appState.debugStats;
  debugStats.analysesRun += 1;

  const style = debugStats.lastConversion?.style;
  const preset = debugStats.lastConversion?.preset;
  incrementDebugBucket(debugStats.styleCounts, style);
  incrementDebugBucket(debugStats.presetCounts, preset);

  (topMatches || []).slice(0, 2).forEach((match) => {
    incrementDebugBucket(debugStats.topMatchCounts, match?.nameKo || match?.name);
    (match?.eggGroups || []).slice(0, 2).forEach((eggGroupName) => {
      incrementDebugBucket(debugStats.eggGroupCounts, eggGroupName);
    });
  });

  incrementDebugBucket(debugStats.finalTypeCounts, (finalTypes || []).join("+"));
  debugStats.recentRuns.unshift(getRecentRunSummary(topMatches, finalTypes));
  debugStats.recentRuns = debugStats.recentRuns.slice(0, 8);
}

function getMatchRepeatPenalty(matchName) {
  const seenCount = appState.debugStats.topMatchCounts?.[matchName] || 0;
  return 1 / (1 + seenCount * 0.42);
}

function getRecentTypeHits(typeName) {
  const recentRuns = appState.debugStats.recentRuns || [];
  return recentRuns.reduce((sum, run) => {
    const hitCount = (run?.finalTypes || []).filter((value) => value === typeToKo(typeName)).length;
    return sum + hitCount;
  }, 0);
}

function getTypeRepeatPenalty(typeName) {
  const typeCounts = appState.debugStats.finalTypeCounts || {};
  const matchingTypeCount = Object.entries(typeCounts).reduce((sum, [key, count]) => {
    return key.split("+").includes(typeName) ? sum + count : sum;
  }, 0);
  const recentTypeHits = getRecentTypeHits(typeName);

  return Math.max(0.68, 1 / (1 + matchingTypeCount * 0.2 + recentTypeHits * 0.16));
}

function getGenerationDiversityBoost(generation) {
  const recentRuns = appState.debugStats.recentRuns || [];
  const recentGenerationHits = recentRuns.reduce((sum, run) => {
    const hitCount = (run?.generations || []).filter((value) => value === generation).length;
    return sum + hitCount;
  }, 0);

  return Math.max(0.66, 1 - recentGenerationHits * 0.12);
}

function getRecentStylePenalty(styleName) {
  const styleCounts = appState.debugStats.styleCounts || {};
  const seenCount = styleCounts[styleName] || 0;
  return Math.max(0.72, 1 / (1 + seenCount * 0.14));
}

function getRecentPresetPenalty(presetName) {
  const presetCounts = appState.debugStats.presetCounts || {};
  const seenCount = presetCounts[presetName] || 0;
  return Math.max(0.7, 1 / (1 + seenCount * 0.12));
}

function getEggGroupDiversityBoost(eggGroups) {
  const groupNames = (eggGroups || []).filter(Boolean);
  if (!groupNames.length) {
    return 1;
  }

  const eggGroupCounts = appState.debugStats.eggGroupCounts || {};
  const recentRuns = appState.debugStats.recentRuns || [];
  const totalHits = groupNames.reduce((sum, groupName) => sum + (eggGroupCounts[groupName] || 0), 0);
  const recentHits = groupNames.reduce((sum, groupName) => {
    return (
      sum +
      recentRuns.reduce((runSum, run) => {
        return runSum + ((run?.eggGroups || []).includes(groupName) ? 1 : 0);
      }, 0)
    );
  }, 0);
  const averageHits = totalHits / groupNames.length;
  const averageRecentHits = recentHits / groupNames.length;

  return Math.max(0.68, 1 - averageHits * 0.05 - averageRecentHits * 0.08);
}

function blendFeatureSets(primaryFeatures, secondaryFeatures, primaryWeight = 0.72) {
  const featureKeys = Object.keys(similarityWeights);
  const secondaryWeight = 1 - primaryWeight;
  const blendedFeatures = {};

  featureKeys.forEach((featureKey) => {
    const primaryValue = primaryFeatures?.[featureKey];
    const secondaryValue = secondaryFeatures?.[featureKey];

    if (isFiniteFeatureValue(primaryValue) && isFiniteFeatureValue(secondaryValue)) {
      blendedFeatures[featureKey] = roundFeature(
        primaryValue * primaryWeight + secondaryValue * secondaryWeight,
      );
      return;
    }

    if (isFiniteFeatureValue(primaryValue)) {
      blendedFeatures[featureKey] = roundFeature(primaryValue);
      return;
    }

    if (isFiniteFeatureValue(secondaryValue)) {
      blendedFeatures[featureKey] = roundFeature(secondaryValue);
    }
  });

  return blendedFeatures;
}

function getFallbackResultPayload() {
  return {
    topMatches: fallbackTopMatches,
    finalTypes: ["ghost", "electric"],
    typeTitle: "심야의 번개형",
  };
}

function deriveFinalTypesFromMatches(topMatches) {
  if (!Array.isArray(topMatches) || topMatches.length < 2) {
    return null;
  }

  const typeA = topMatches[0]?.types?.[0];
  const typeB = topMatches[1]?.types?.[0];

  if (!typeA || !typeB) {
    return null;
  }

  return typeA === typeB ? [typeA] : [typeA, typeB];
}

function formatPokemonNumber(id) {
  return `No.${String(id).padStart(3, "0")}`;
}

function typeToKo(typeName) {
  return typeNameMap[typeName] || fallbackTypeNames[typeName] || typeName;
}

function setTypeClass(element, typeName) {
  if (!element) {
    return;
  }

  Array.from(element.classList)
    .filter((className) => className.startsWith("type-"))
    .forEach((className) => {
      element.classList.remove(className);
    });

  if (typeName) {
    element.classList.add(`type-${typeName}`);
  }

  const theme = typeThemeMap[typeName];
  if (theme) {
    element.style.setProperty("--type-bg", theme.bg);
    element.style.setProperty("--type-color", theme.color);
    element.style.setProperty("--type-border", theme.border);
  } else {
    element.style.removeProperty("--type-bg");
    element.style.removeProperty("--type-color");
    element.style.removeProperty("--type-border");
  }
}

function buildTypeTitleFromTypes(primaryType, secondaryType) {
  const primaryConfig = typeTitleMap[primaryType];
  const secondaryConfig = typeTitleMap[secondaryType];

  if (!secondaryType || primaryType === secondaryType) {
    const singleTitles = primaryConfig?.singleTitle;

    if (Array.isArray(singleTitles) && singleTitles.length) {
      const singleSeed = Array.from(primaryType || "").reduce(
        (sum, char) => sum + char.charCodeAt(0),
        0,
      );
      return singleTitles[singleSeed % singleTitles.length];
    }

    return `${typeToKo(primaryType)} 단일형`;
  }

  const prefixList = primaryConfig?.prefix;
  const suffixList = secondaryConfig?.suffix;

  if (
    Array.isArray(prefixList) &&
    prefixList.length &&
    Array.isArray(suffixList) &&
    suffixList.length
  ) {
    const seed = `${primaryType}-${secondaryType}`;
    const seedValue = Array.from(seed).reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const prefix = prefixList[seedValue % prefixList.length];
    const suffix = suffixList[seedValue % suffixList.length];
    return `${prefix} ${suffix}`;
  }

  return `${typeToKo(primaryType)} ${typeToKo(secondaryType)}형`;
}

function setMatchArtworkLoadingState(mediaElement, imageElement, isLoading) {
  if (!mediaElement || !imageElement) {
    return;
  }

  mediaElement.classList.toggle("is-loading", isLoading);
  imageElement.setAttribute("aria-busy", isLoading ? "true" : "false");
}

function getOfficialArtworkUrl(pokemonId) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokemonId}.png`;
}

function loadImageSource(sourceUrl) {
  return new Promise((resolve, reject) => {
    if (!sourceUrl) {
      reject(new Error("missing-image-url"));
      return;
    }

    const probeImage = new Image();
    probeImage.onload = () => resolve(sourceUrl);
    probeImage.onerror = () => reject(new Error("image-load-failed"));
    probeImage.src = sourceUrl;
  });
}

async function fetchOfficialArtworkFromApi(pokemonId) {
  const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${pokemonId}`);

  if (!response.ok) {
    throw new Error("pokemon-artwork-fetch-failed");
  }

  const data = await response.json();
  return data?.sprites?.other?.["official-artwork"]?.front_default || "";
}

async function resolvePokemonArtworkUrl(match) {
  if (!match?.id) {
    return fallbackArtworkUrl;
  }

  const metaImage = match.image;
  const officialArtworkUrl = getOfficialArtworkUrl(match.id);

  try {
    return await loadImageSource(metaImage || officialArtworkUrl);
  } catch (error) {
    if (metaImage) {
      try {
        return await loadImageSource(officialArtworkUrl);
      } catch (secondaryError) {
        // Continue to API fallback below.
      }
    }
  }

  try {
    const apiArtworkUrl = await fetchOfficialArtworkFromApi(match.id);
    return await loadImageSource(apiArtworkUrl);
  } catch (error) {
    return fallbackArtworkUrl;
  }
}

async function updateMatchArtwork(match, mediaElement, imageElement, rankLabel, runId) {
  if (!mediaElement || !imageElement) {
    return;
  }

  setMatchArtworkLoadingState(mediaElement, imageElement, true);
  imageElement.alt = `${rankLabel} 포켓몬 이미지 로딩 중`;
  imageElement.src = fallbackArtworkUrl;

  const artworkUrl = await resolvePokemonArtworkUrl(match);

  if (runId !== artworkLoadRunId) {
    return;
  }

  imageElement.src = artworkUrl;
  imageElement.alt = `${rankLabel} 포켓몬 ${match?.nameKo || match?.name || ""} 이미지`;
  imageElement.onerror = () => {
    imageElement.onerror = null;
    imageElement.src = fallbackArtworkUrl;
    showToast(uiMessages.imageLoadFailed, {
      tone: "info",
      title: "ARTWORK LOST",
      duration: 3000,
    });
  };

  if (artworkUrl === fallbackArtworkUrl) {
    showToast(uiMessages.imageLoadFailed, {
      tone: "info",
      title: "ARTWORK LOST",
      duration: 3000,
    });
  }
  setMatchArtworkLoadingState(mediaElement, imageElement, false);
}

function updateResultArtwork(topMatches) {
  artworkLoadRunId += 1;
  const currentRunId = artworkLoadRunId;
  const [match1, match2] = topMatches || [];

  void updateMatchArtwork(match1, resultMatch1Media, resultMatch1Image, "1위", currentRunId);
  void updateMatchArtwork(match2, resultMatch2Media, resultMatch2Image, "2위", currentRunId);
}

function updateResultScreenFromPayload(payload) {
  const [match1, match2] = payload.topMatches;

  if (!match1 || !match2) {
    return;
  }

  const [primaryType, secondaryType] = payload.finalTypes;
  const isSingleType = !secondaryType || primaryType === secondaryType;

  if (resultPrimaryType) {
    resultPrimaryType.textContent = typeToKo(primaryType);
    setTypeClass(resultPrimaryType, primaryType);
  }

  if (resultSecondaryType) {
    resultSecondaryType.textContent = isSingleType ? "" : typeToKo(secondaryType);
    resultSecondaryType.hidden = isSingleType;
    setTypeClass(resultSecondaryType, isSingleType ? null : secondaryType);
  }

  if (resultTypeDivider) {
    resultTypeDivider.hidden = isSingleType;
  }

  if (resultTypeTitle) {
    resultTypeTitle.textContent = payload.typeTitle;
  }

  if (resultMatch1Name) {
    resultMatch1Name.textContent = match1.nameKo || match1.name;
  }

  if (resultMatch1Types) {
    resultMatch1Types.textContent = (match1.types || [])
      .map((typeName) => typeToKo(typeName))
      .join(" / ");
  }

  if (resultMatch1Id) {
    resultMatch1Id.textContent = formatPokemonNumber(match1.id);
  }

  if (resultMatch1Score) {
    resultMatch1Score.textContent = `유사도 ${match1.similarity}%`;
  }

  if (resultMatch1Source) {
    resultMatch1Source.textContent = `${match1.generation}세대 / ${typeToKo(match1.typeSource)} 타입 소스`;
    setTypeClass(resultMatch1Source, match1.typeSource);
  }

  if (resultMatch2Name) {
    resultMatch2Name.textContent = match2.nameKo || match2.name;
  }

  if (resultMatch2Types) {
    resultMatch2Types.textContent = (match2.types || [])
      .map((typeName) => typeToKo(typeName))
      .join(" / ");
  }

  if (resultMatch2Id) {
    resultMatch2Id.textContent = formatPokemonNumber(match2.id);
  }

  if (resultMatch2Score) {
    resultMatch2Score.textContent = `유사도 ${match2.similarity}%`;
  }

  if (resultMatch2Source) {
    resultMatch2Source.textContent = `${match2.generation}세대 / ${typeToKo(match2.typeSource)} 타입 소스`;
    setTypeClass(resultMatch2Source, match2.typeSource);
  }

  updateResultArtwork(payload.topMatches);
}

function buildCurrentResultPayload() {
  const fallbackPayload = getFallbackResultPayload();

  if (!appState.topMatches || appState.topMatches.length < 2) {
    appState.finalTypes = fallbackPayload.finalTypes;
    return fallbackPayload;
  }

  const match1 = appState.topMatches[0];
  const match2 = appState.topMatches[1];
  const type1 = match1.types?.[0] || match1.typeSource;
  const type2 = match2.types?.[0] || match2.typeSource;
  const finalTypes =
    appState.finalTypes || deriveFinalTypesFromMatches(appState.topMatches) || fallbackPayload.finalTypes;
  appState.finalTypes = finalTypes;

  return {
    topMatches: appState.topMatches,
    finalTypes,
    typeTitle: buildTypeTitleFromTypes(type1, type2),
  };
}

function ensureResultScreenData() {
  updateResultScreenFromPayload(buildCurrentResultPayload());
}

function setAudioButtonPlayingState(button, isPlaying, idleLabel, activeLabel) {
  if (!button) {
    return;
  }

  button.classList.toggle("is-playing", isPlaying);
  button.textContent = isPlaying ? activeLabel : idleLabel;
}

function stopAudioPlayback(audioElement, button, idleLabel, activeLabel) {
  if (!audioElement || !button) {
    return;
  }

  if (!audioElement.paused) {
    audioElement.pause();
  }
  audioElement.currentTime = 0;
  setAudioButtonPlayingState(button, false, idleLabel, activeLabel);
}

function getPokemonCryUrl(pokemonId) {
  return `${pokemonCryBaseUrl}/${pokemonId}.ogg`;
}

function resetPokemonCryButtons() {
  setAudioButtonPlayingState(
    playTopMatchCryButton,
    false,
    "실제 울음소리 듣기",
    "실제 울음소리 재생 중...",
  );
  setAudioButtonPlayingState(playMatch1CryButton, false, "울음소리", "재생 중...");
  setAudioButtonPlayingState(playMatch2CryButton, false, "울음소리", "재생 중...");
}

function stopAllAudioPlayback() {
  stopAudioPlayback(originalAudioElement, playOriginalAudioButton, "내 원본 듣기", "재생 중...");
  stopAudioPlayback(
    convertedAudioElement,
    playConvertedAudioButton,
    "변환된 울음소리 듣기",
    "변환 재생 중...",
  );

  if (pokemonCryAudioElement) {
    if (!pokemonCryAudioElement.paused) {
      pokemonCryAudioElement.pause();
    }
    pokemonCryAudioElement.currentTime = 0;
  }
  resetPokemonCryButtons();
}

function stopAnalyzingScannerTargets() {
  if (scannerTargetIntervalId) {
    window.clearInterval(scannerTargetIntervalId);
    scannerTargetIntervalId = null;
  }

  if (analyzingScannerTargets) {
    analyzingScannerTargets.innerHTML = "";
  }
}

function resetAnalyzingScreen() {
  analyzingRunId += 1;
  analyzingTimeoutIds.forEach((timeoutId) => {
    window.clearTimeout(timeoutId);
  });
  analyzingTimeoutIds = [];
  stopAnalyzingScannerTargets();

  if (analyzingStepText) {
    analyzingStepText.textContent = analyzingSteps[0];
  }

  if (analyzingProgressBar) {
    analyzingProgressBar.style.width = "0%";
  }
}

function resetRecordScreen() {
  clearRecordingTimers();
  isRecordingSequenceActive = false;
  shouldProcessRecordingResult = false;
  stopMediaStreamTracks();
  resetRecordVisualState();

  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
  }
  mediaRecorder = null;
  mediaRecorderChunks = [];
  void teardownRecordAudioGraph();

  if (countdownDisplay) {
    countdownDisplay.textContent = "3";
  }

  if (startRecordingButton) {
    startRecordingButton.disabled = false;
    startRecordingButton.textContent = "녹음 시작";
  }

  if (recordMonitorScreen) {
    recordMonitorScreen.classList.remove("is-recording");
  }

  setRecordStatus("");
}

async function loadPokemonCryFeatures() {
  if (!pokemonFeatureDataPromise) {
    pokemonFeatureDataPromise = fetch("./data/pokemonCryFeatures.json").then((response) => {
      if (!response.ok) {
        throw new Error("pokemon-features-load-failed");
      }

      return response.json();
    });
  }

  return pokemonFeatureDataPromise;
}

async function loadPokemonMeta() {
  if (!pokemonMetaDataPromise) {
    pokemonMetaDataPromise = fetch("./data/pokemonMeta.json").then((response) => {
      if (!response.ok) {
        throw new Error("pokemon-meta-load-failed");
      }

      return response.json();
    });
  }

  return pokemonMetaDataPromise;
}

async function preloadPokemonData() {
  if (!preloadPokemonDataPromise) {
    preloadPokemonDataPromise = Promise.allSettled([
      loadPokemonCryFeatures(),
      loadPokemonMeta(),
    ]).then(([featuresResult, metaResult]) => {
      if (featuresResult.status === "rejected") {
        showToast(uiMessages.pokemonFeaturesLoadFailed, {
          tone: "info",
          title: "CRY DATA OFFLINE",
          duration: 3600,
        });
      }

      if (metaResult.status === "rejected") {
        showToast(uiMessages.pokemonMetaLoadFailed, {
          tone: "info",
          title: "META DATA OFFLINE",
          duration: 3600,
        });
      }

      if (featuresResult.status !== "fulfilled" || metaResult.status !== "fulfilled") {
        appState.pokemonFeaturesData = null;
        appState.pokemonMetaData = null;
        appState.dataLoadFailed = true;
        return null;
      }

      const pokemonFeaturesSource = featuresResult.value;
      const pokemonMetaData = metaResult.value;
      const pokemonFeaturesData = Array.isArray(pokemonFeaturesSource)
        ? Object.fromEntries(pokemonFeaturesSource.map((entry) => [String(entry.id), entry]))
        : pokemonFeaturesSource;

      appState.pokemonFeaturesData = pokemonFeaturesData;
      appState.pokemonMetaData = pokemonMetaData;
      appState.dataLoadFailed = false;

      return {
        pokemonFeaturesData,
        pokemonMetaData,
      };
    });
  }

  return preloadPokemonDataPromise;
}

async function loadTypeNames() {
  if (!typeNamesDataPromise) {
    typeNamesDataPromise = fetch("./data/typeNames.json").then((response) => {
      if (!response.ok) {
        throw new Error("type-names-load-failed");
      }

      return response.json();
    });
  }

  return typeNamesDataPromise;
}

async function loadTypeTitles() {
  if (!typeTitlesDataPromise) {
    typeTitlesDataPromise = fetch("./data/typeTitles.json").then((response) => {
      if (!response.ok) {
        throw new Error("type-titles-load-failed");
      }

      return response.json();
    });
  }

  return typeTitlesDataPromise;
}

function buildFeatureDatasetStats(pokemonFeaturesData, weights) {
  const pokemonFeatureList = Object.values(pokemonFeaturesData);
  const stats = {};

  Object.keys(weights).forEach((featureKey) => {
    const values = pokemonFeatureList
      .map((pokemonFeatures) => pokemonFeatures[featureKey])
      .filter((value) => typeof value === "number");

    if (!values.length) {
      stats[featureKey] = {
        mean: 0.5,
        std: 0.2,
        min: 0,
        max: 1,
        spread: 1,
      };
      return;
    }

    const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
    const variance =
      values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
    const std = Math.sqrt(variance);
    const min = Math.min(...values);
    const max = Math.max(...values);

    stats[featureKey] = {
      mean,
      std,
      min,
      max,
      spread: Math.max(std, (max - min) / 4, 0.08),
    };
  });

  return stats;
}

function getTopFeatureSignature(features, weights, datasetStats, limit = 3) {
  return Object.entries(weights)
    .map(([featureKey, weight]) => {
      const featureStats = datasetStats[featureKey];
      const featureValue = features[featureKey];

      if (!featureStats || typeof featureValue !== "number") {
        return null;
      }

      return {
        featureKey,
        direction: featureValue >= featureStats.mean ? "high" : "low",
        magnitude: (Math.abs(featureValue - featureStats.mean) / featureStats.spread) * weight,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.magnitude - a.magnitude)
    .slice(0, limit)
    .map((signature) => `${signature.featureKey}:${signature.direction}`);
}

function computeProfilePatternSimilarity(userFeatures, pokemonFeatures, weights, datasetStats) {
  let dotProduct = 0;
  let userNorm = 0;
  let pokemonNorm = 0;

  Object.entries(weights).forEach(([featureKey, weight]) => {
    const featureStats = datasetStats[featureKey];
    const userValue = userFeatures[featureKey];
    const pokemonValue = pokemonFeatures[featureKey];

    if (
      !featureStats ||
      typeof userValue !== "number" ||
      typeof pokemonValue !== "number"
    ) {
      return;
    }

    const spread = featureStats.spread || 1;
    const weightedUserOffset = ((userValue - featureStats.mean) / spread) * weight;
    const weightedPokemonOffset = ((pokemonValue - featureStats.mean) / spread) * weight;

    dotProduct += weightedUserOffset * weightedPokemonOffset;
    userNorm += weightedUserOffset * weightedUserOffset;
    pokemonNorm += weightedPokemonOffset * weightedPokemonOffset;
  });

  if (!userNorm || !pokemonNorm) {
    return 0;
  }

  return dotProduct / Math.sqrt(userNorm * pokemonNorm);
}

function computeMatchDistance(userFeatures, pokemonFeatures, weights, datasetStats) {
  let weightedDistance = 0;
  let totalWeight = 0;

  Object.entries(weights).forEach(([featureKey, weight]) => {
    const featureStats = datasetStats[featureKey];
    const userValue = userFeatures[featureKey];
    const pokemonValue = pokemonFeatures[featureKey];

    if (
      !featureStats ||
      typeof userValue !== "number" ||
      typeof pokemonValue !== "number"
    ) {
      return;
    }

    const spread = featureStats.spread || 1;
    const delta = (userValue - pokemonValue) / spread;
    weightedDistance += delta * delta * weight;
    totalWeight += weight;
  });

  if (!totalWeight) {
    return Number.POSITIVE_INFINITY;
  }

  const normalizedDistance = Math.sqrt(weightedDistance / totalWeight);
  const patternSimilarity = Math.max(
    0,
    computeProfilePatternSimilarity(userFeatures, pokemonFeatures, weights, datasetStats),
  );
  const userSignature = getTopFeatureSignature(userFeatures, weights, datasetStats);
  const pokemonSignature = getTopFeatureSignature(pokemonFeatures, weights, datasetStats);
  const signatureOverlapCount = userSignature.filter((signature) =>
    pokemonSignature.includes(signature),
  ).length;
  const patternBonus = patternSimilarity * 0.22;
  const signatureBonus = signatureOverlapCount * 0.045;

  return Math.max(0, normalizedDistance * (1 - patternBonus) - signatureBonus);
}

function applyPitchPostAdjustment(baseDistance, userFeatures, pokemonFeatures) {
  const userPitchMean = userFeatures?.pitchMean;
  const pokemonPitchMean = pokemonFeatures?.pitchMean;
  const userPitchRange = userFeatures?.pitchRange;
  const pokemonPitchRange = pokemonFeatures?.pitchRange;

  if (
    typeof userPitchMean !== "number" ||
    typeof pokemonPitchMean !== "number" ||
    typeof userPitchRange !== "number" ||
    typeof pokemonPitchRange !== "number"
  ) {
    return baseDistance;
  }

  const pitchMeanDelta = Math.abs(userPitchMean - pokemonPitchMean);
  const pitchRangeDelta = Math.abs(userPitchRange - pokemonPitchRange);
  const severeMismatchPenalty = pitchMeanDelta > 0.26 ? (pitchMeanDelta - 0.26) * 0.34 : 0;
  const moderatePenalty = pitchMeanDelta * 0.16 + pitchRangeDelta * 0.08;
  const closePitchBonus =
    pitchMeanDelta < 0.08 ? (0.08 - pitchMeanDelta) * 0.16 : 0;

  return Math.max(
    0,
    baseDistance * (1 + moderatePenalty + severeMismatchPenalty) - closePitchBonus,
  );
}

function mapDistancesToSimilarities(matches) {
  if (!matches.length) {
    return [];
  }

  const distances = matches.map((match) => match.distance);
  const minDistance = Math.min(...distances);
  const maxDistance = Math.max(...distances);
  const distanceRange = Math.max(0.0001, maxDistance - minDistance);

  return matches.map((match, index) => {
    const normalizedDistance = (match.distance - minDistance) / distanceRange;
    let similarity = 96 - normalizedDistance * 18;

    if (index > 0) {
      similarity -= index * 1.8;
    }

    return {
      ...match,
      similarity: Math.max(78, Math.min(96, Math.round(similarity))),
    };
  });
}

function buildSelectionCandidatePool(matches, poolSize = 12) {
  if (!matches.length) {
    return [];
  }

  const bestDistance = matches[0].distance;
  const similarityFloor = matches[0].similarity - 10;
  const gatedPool = matches
    .filter((match, index) => {
      if (index < 4) {
        return true;
      }

      return match.distance <= bestDistance + 0.42 && match.similarity >= similarityFloor;
    })
    .slice(0, poolSize);

  return gatedPool.map((match, index) => {
    const proximityScore = Math.exp(-(match.distance - bestDistance) * 4.8);
    const repeatPenalty = getMatchRepeatPenalty(match.nameKo || match.name);
    const typePenalty = getTypeRepeatPenalty(match.typeSource);
    const generationPenalty = getGenerationDiversityBoost(match.generation);
    const eggGroupPenalty = getEggGroupDiversityBoost(match.eggGroups);
    const slotBonus = Math.max(0.82, 1 - index * 0.035);
    const jitter = randomRange(0.94, 1.08);

    return {
      ...match,
      proximityScore: roundFeature(Math.min(1, proximityScore)),
      repeatPenalty: Number(repeatPenalty.toFixed(3)),
      typePenalty: Number(typePenalty.toFixed(3)),
      generationPenalty: Number(generationPenalty.toFixed(3)),
      eggGroupPenalty: Number(eggGroupPenalty.toFixed(3)),
      selectionScore:
        proximityScore *
        repeatPenalty *
        typePenalty *
        generationPenalty *
        eggGroupPenalty *
        slotBonus *
        jitter,
    };
  });
}

function chooseMatchFromPool(candidatePool, excludedIds = new Set()) {
  const availableCandidates = candidatePool.filter((candidate) => !excludedIds.has(candidate.id));

  if (!availableCandidates.length) {
    return null;
  }

  const totalScore = availableCandidates.reduce(
    (sum, candidate) => sum + Math.max(0.0001, candidate.selectionScore),
    0,
  );
  let cursor = Math.random() * totalScore;

  for (const candidate of availableCandidates) {
    cursor -= Math.max(0.0001, candidate.selectionScore);
    if (cursor <= 0) {
      return candidate;
    }
  }

  return availableCandidates[0];
}

function selectDiverseTopMatches(matches) {
  if (!matches.length) {
    return [];
  }

  const candidatePool = buildSelectionCandidatePool(matches);
  const selectedMatches = [];
  const excludedIds = new Set();
  const firstMatch = chooseMatchFromPool(candidatePool, excludedIds) || candidatePool[0];

  if (firstMatch) {
    selectedMatches.push(firstMatch);
    excludedIds.add(firstMatch.id);
  }

  const secondCandidatePool = candidatePool.map((candidate) => {
    if (!firstMatch || candidate.id === firstMatch.id) {
      return candidate;
    }

    let pairBonus = 1;
    if (candidate.typeSource === firstMatch.typeSource) {
      pairBonus *= 0.86;
    } else {
      pairBonus *= 1.12;
    }

    if (candidate.generation !== firstMatch.generation) {
      pairBonus *= 1.07;
    } else {
      pairBonus *= 0.96;
    }

    const firstEggGroups = new Set((firstMatch.eggGroups || []).filter(Boolean));
    const candidateEggGroups = (candidate.eggGroups || []).filter(Boolean);
    const sharesEggGroup = candidateEggGroups.some((groupName) => firstEggGroups.has(groupName));
    pairBonus *= sharesEggGroup ? 0.92 : 1.08;

    return {
      ...candidate,
      selectionScore: candidate.selectionScore * pairBonus,
    };
  });

  const secondMatch = chooseMatchFromPool(secondCandidatePool, excludedIds);
  if (secondMatch) {
    selectedMatches.push(secondMatch);
  }

  appState.debugStats.lastMatchSelection = {
    selected: selectedMatches.map((match) => ({
      id: match.id,
      name: match.nameKo || match.name,
      similarity: match.similarity,
      distance: Number(match.distance.toFixed(4)),
      typeSource: match.typeSource,
      eggGroups: match.eggGroups || [],
      eggGroupSource: match.eggGroupSource || null,
    })),
    candidatePool: candidatePool.slice(0, 10).map((candidate) => ({
      id: candidate.id,
      name: candidate.nameKo || candidate.name,
      similarity: candidate.similarity,
      distance: Number(candidate.distance.toFixed(4)),
      typeSource: candidate.typeSource,
      generation: candidate.generation,
      eggGroups: candidate.eggGroups || [],
      eggGroupSource: candidate.eggGroupSource || null,
      repeatPenalty: candidate.repeatPenalty,
      typePenalty: candidate.typePenalty,
      generationPenalty: candidate.generationPenalty,
      eggGroupPenalty: candidate.eggGroupPenalty,
      selectionScore: Number(candidate.selectionScore.toFixed(4)),
    })),
  };
  updateUserFeaturesDebugPanel();

  return selectedMatches;
}

function ensureTwoTopMatches(matches, fallbackPool = []) {
  const uniqueMatches = [];
  const seenIds = new Set();

  [...matches, ...fallbackPool, ...fallbackTopMatches].forEach((match) => {
    if (!match?.id || seenIds.has(match.id)) {
      return;
    }

    seenIds.add(match.id);
    uniqueMatches.push(match);
  });

  return uniqueMatches.slice(0, 2);
}

async function calculateTopMatches(userFeatures) {
  const preloadedData =
    appState.pokemonFeaturesData && appState.pokemonMetaData
      ? {
          pokemonFeaturesData: appState.pokemonFeaturesData,
          pokemonMetaData: appState.pokemonMetaData,
        }
      : await preloadPokemonData();

  if (!preloadedData?.pokemonFeaturesData || !preloadedData?.pokemonMetaData) {
    throw new Error("pokemon-data-unavailable");
  }

  const { pokemonFeaturesData, pokemonMetaData } = preloadedData;
  const datasetStats = buildFeatureDatasetStats(pokemonFeaturesData, similarityWeights);

  const matches = Object.entries(pokemonFeaturesData)
    .map(([pokemonId, pokemonFeatures]) => {
      const pokemonMeta = pokemonMetaData[pokemonId];

      if (!pokemonMeta) {
        return null;
      }

      return {
        id: pokemonMeta.id,
        name: pokemonMeta.name,
        nameKo: pokemonMeta.nameKo,
        image: pokemonMeta.image,
        generation: pokemonMeta.generation,
        cry: pokemonMeta.cry,
        types: pokemonMeta.types,
        eggGroups: pokemonMeta.eggGroups || [],
        eggGroupSource: pokemonMeta.eggGroupSource || null,
        typeSource: pokemonMeta.types[0],
        distance: applyPitchPostAdjustment(
          computeMatchDistance(userFeatures, pokemonFeatures, similarityWeights, datasetStats),
          userFeatures,
          pokemonFeatures,
        ),
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.distance - b.distance);

  const mappedMatches = mapDistancesToSimilarities(matches);
  const selectedMatches = selectDiverseTopMatches(mappedMatches);
  return ensureTwoTopMatches(selectedMatches, mappedMatches);
}

function encodeWavFromAudioBuffer(audioBuffer) {
  const channelData = [];
  for (let channel = 0; channel < audioBuffer.numberOfChannels; channel += 1) {
    channelData.push(audioBuffer.getChannelData(channel));
  }

  const bytesPerSample = 2;
  const dataLength = audioBuffer.length * audioBuffer.numberOfChannels * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(buffer);

  const writeString = (offset, string) => {
    for (let index = 0; index < string.length; index += 1) {
      view.setUint8(offset + index, string.charCodeAt(index));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataLength, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, audioBuffer.numberOfChannels, true);
  view.setUint32(24, audioBuffer.sampleRate, true);
  view.setUint32(
    28,
    audioBuffer.sampleRate * audioBuffer.numberOfChannels * bytesPerSample,
    true,
  );
  view.setUint16(32, audioBuffer.numberOfChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let sampleIndex = 0; sampleIndex < audioBuffer.length; sampleIndex += 1) {
    for (let channel = 0; channel < audioBuffer.numberOfChannels; channel += 1) {
      const sample = Math.max(-1, Math.min(1, channelData[channel][sampleIndex]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += bytesPerSample;
    }
  }

  return new Blob([buffer], { type: "audio/wav" });
}

function applyBitcrusher(samples, bitDepth = 4, sampleHoldFactor = 3) {
  const levels = 2 ** bitDepth;
  let heldSample = 0;

  for (let index = 0; index < samples.length; index += 1) {
    if (index % sampleHoldFactor === 0) {
      heldSample = Math.round(samples[index] * levels) / levels;
    }

    samples[index] = heldSample;
  }
}

function applyEnvelope(samples, sampleRate, options = {}) {
  const {
    attackSeconds = 0.006,
    decaySeconds = 0.055,
    releaseSeconds = 0.085,
    sustainLevel = 0.72,
  } = options;
  const attackSamples = Math.max(8, Math.floor(sampleRate * attackSeconds));
  const decaySamples = Math.max(24, Math.floor(sampleRate * decaySeconds));
  const releaseSamples = Math.max(40, Math.floor(sampleRate * releaseSeconds));

  for (let index = 0; index < samples.length; index += 1) {
    let gain = sustainLevel;

    if (index < attackSamples) {
      gain = index / attackSamples;
    } else if (index < attackSamples + decaySamples) {
      const decayProgress = (index - attackSamples) / decaySamples;
      gain = 1 - (1 - sustainLevel) * decayProgress;
    } else if (index > samples.length - releaseSamples) {
      const releaseProgress = (samples.length - index) / releaseSamples;
      gain *= Math.max(0, releaseProgress);
    }

    samples[index] *= gain;
  }
}

function applyShortDelay(samples, sampleRate, delaySeconds = 0.028, mix = 0.18) {
  if (mix <= 0) {
    return;
  }

  const delaySamples = Math.max(20, Math.floor(sampleRate * delaySeconds));
  for (let index = delaySamples; index < samples.length; index += 1) {
    samples[index] += samples[index - delaySamples] * mix;
  }
}

function normalizeSamplePeak(samples, targetPeak = 0.8) {
  let peak = 0;

  for (let index = 0; index < samples.length; index += 1) {
    peak = Math.max(peak, Math.abs(samples[index]));
  }

  if (!peak) {
    return;
  }

  const gain = targetPeak / peak;
  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = Math.max(-1, Math.min(1, samples[index] * gain));
  }
}

function applySoftDistortion(samples, amount = 0.2) {
  if (amount <= 0) {
    return;
  }

  const drive = 1 + amount * 5;
  const normalization = Math.tanh(drive);

  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = Math.tanh(samples[index] * drive) / normalization;
  }
}

function createPitchShiftedMonoSamples(audioBuffer, playbackRate = 1.42) {
  const monoSamples = mixToMono(audioBuffer);
  const outputLength = Math.max(1, Math.floor(monoSamples.length / playbackRate));
  const shifted = new Float32Array(outputLength);

  for (let index = 0; index < outputLength; index += 1) {
    const sourceIndex = index * playbackRate;
    const lowerIndex = Math.floor(sourceIndex);
    const upperIndex = Math.min(monoSamples.length - 1, lowerIndex + 1);
    const blend = sourceIndex - lowerIndex;
    shifted[index] =
      monoSamples[lowerIndex] * (1 - blend) + monoSamples[upperIndex] * blend;
  }

  return shifted;
}

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

function normalizeRange(value, min, max) {
  if (max <= min) {
    return 0;
  }

  return clamp01((value - min) / (max - min));
}

function roundFeature(value) {
  return Number(clamp01(value).toFixed(4));
}

function mixToMono(audioBuffer) {
  const { numberOfChannels, length } = audioBuffer;

  if (numberOfChannels === 1) {
    return new Float32Array(audioBuffer.getChannelData(0));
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
      centroidHz: 0,
      brightness: 0,
      spectralRolloff: 0,
      spectralFlatness: 0,
      spectralSpreadHz: 0,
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
    const spectrum = computeMagnitudeSpectrum(window.frame, sampleRate);
    let totalMagnitude = 0;
    let weightedFrequency = 0;
    let highBandMagnitude = 0;
    let midBandMagnitude = 0;

    spectrum.forEach(({ frequency, magnitude }) => {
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

    spectrum.forEach(({ frequency, magnitude }) => {
      spreadWeightedSum += ((frequency - centroidFrequency) ** 2) * magnitude;
    });

    const rolloffTarget = totalMagnitude * 0.85;
    let cumulativeMagnitude = 0;
    let rolloffFrequency = 0;

    spectrum.forEach(({ frequency, magnitude }) => {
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
    flatnessAccumulator += computeSpectrumFlatness(spectrum) * weight;
    spreadAccumulator += Math.sqrt(spreadWeightedSum / totalMagnitude) * weight;
  });

  if (!totalWeight) {
    return {
      centroidHz: 0,
      brightness: 0,
      spectralRolloff: 0,
      spectralFlatness: 0,
      spectralSpreadHz: 0,
      midBandPresence: 0,
    };
  }

  return {
    centroidHz: centroidAccumulator / totalWeight,
    brightness: brightnessAccumulator / totalWeight,
    spectralRolloff: rolloffAccumulator / totalWeight,
    spectralFlatness: flatnessAccumulator / totalWeight,
    spectralSpreadHz: spreadAccumulator / totalWeight,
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

async function decodeBlobToAudioBuffer(audioBlob) {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;

  if (!AudioContextConstructor) {
    throw new Error("decode-unsupported");
  }

  const decodeContext = new AudioContextConstructor();

  try {
    const arrayBuffer = await audioBlob.arrayBuffer();
    try {
      return await decodeContext.decodeAudioData(arrayBuffer.slice(0));
    } catch (error) {
      throw new Error("audio-decode-failed");
    }
  } finally {
    await decodeContext.close().catch(() => {});
  }
}

function createAudioBufferFromSamples(offlineContext, samples, sampleRate) {
  const buffer = offlineContext.createBuffer(1, samples.length, sampleRate);
  buffer.copyToChannel(samples, 0);
  return buffer;
}

function reverseSamples(samples) {
  const reversed = new Float32Array(samples.length);

  for (let index = 0; index < samples.length; index += 1) {
    reversed[index] = samples[samples.length - 1 - index];
  }

  return reversed;
}

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

function randomInt(min, max) {
  return Math.floor(randomRange(min, max + 1));
}

function chooseRandomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function extractLoudAnchors(samples, sampleRate) {
  const windowSize = Math.max(512, Math.floor(sampleRate * 0.06));
  const hopSize = Math.max(128, Math.floor(windowSize / 3));
  const windows = [];

  for (let start = 0; start <= samples.length - windowSize; start += hopSize) {
    let sumSquares = 0;
    for (let index = 0; index < windowSize; index += 1) {
      const sample = samples[start + index];
      sumSquares += sample * sample;
    }

    windows.push({
      start,
      center: start + Math.floor(windowSize / 2),
      rms: Math.sqrt(sumSquares / windowSize),
    });
  }

  const minSpacing = Math.floor(sampleRate * 0.05);
  return windows
    .sort((a, b) => b.rms - a.rms)
    .filter((window, index, sorted) => {
      return !sorted
        .slice(0, index)
        .some((selectedWindow) => Math.abs(selectedWindow.center - window.center) < minSpacing);
    })
    .slice(0, 8);
}

function analyzeSliceProfile(samples, sampleRate) {
  if (!samples.length) {
    return {
      rms: 0,
      peak: 0,
      brightness: 0,
      zeroCrossing: 0,
      roughness: 0,
      attack: 0,
    };
  }

  const absoluteSamples = Array.from(samples, (sample) => Math.abs(sample));
  let sumSquares = 0;
  let peak = 0;
  let zeroCrossings = 0;
  let roughnessAccumulator = 0;

  for (let index = 0; index < samples.length; index += 1) {
    const sample = samples[index];
    const absoluteSample = Math.abs(sample);
    sumSquares += sample * sample;
    peak = Math.max(peak, absoluteSample);

    if (index > 0) {
      roughnessAccumulator += Math.abs(sample - samples[index - 1]);
      const previousSample = samples[index - 1];
      if ((sample >= 0 && previousSample < 0) || (sample < 0 && previousSample >= 0)) {
        zeroCrossings += 1;
      }
    }
  }

  const rms = Math.sqrt(sumSquares / samples.length);
  const windowSize = Math.min(512, samples.length);
  const spectrum = computeMagnitudeSpectrum(samples.slice(0, windowSize), sampleRate);
  let totalMagnitude = 0;
  let highBandMagnitude = 0;

  spectrum.forEach(({ frequency, magnitude }) => {
    totalMagnitude += magnitude;
    if (frequency >= 1800) {
      highBandMagnitude += magnitude;
    }
  });

  return {
    rms: clamp01(normalizeRange(rms, 0.015, 0.26)),
    peak: clamp01(normalizeRange(peak, 0.06, 0.95)),
    brightness: totalMagnitude ? clamp01(highBandMagnitude / totalMagnitude) : 0,
    zeroCrossing: clamp01(normalizeRange(zeroCrossings / Math.max(1, samples.length - 1), 0.01, 0.24)),
    roughness: clamp01(
      normalizeRange(roughnessAccumulator / Math.max(1, samples.length - 1), 0.004, 0.14),
    ),
    attack: clamp01(1 - computeAttackPosition(samples, peak)),
    dynamicRange: clamp01(
      normalizeRange(getPercentile(absoluteSamples, 0.95) - getPercentile(absoluteSamples, 0.1), 0.02, 0.5),
    ),
  };
}

function chooseCryStyle(userFeatures) {
  const antiChirpBias =
    userFeatures.silenceRatio * 0.28 +
    userFeatures.spectralSpread * 0.16 +
    (1 - userFeatures.midBandPresence) * 0.12;
  const styleCandidates = [
    {
      name: "squeak",
      baseScore:
        0.64 +
        userFeatures.brightness * 0.38 +
        (1 - userFeatures.duration) * 0.28 +
        userFeatures.centroid * 0.12 -
        antiChirpBias * 0.32,
    },
    {
      name: "growl",
      baseScore:
        0.82 +
        userFeatures.roughness * 0.48 +
        userFeatures.rms * 0.44 +
        userFeatures.midBandPresence * 0.18 +
        userFeatures.duration * 0.14 +
        antiChirpBias * 0.16,
    },
    {
      name: "glitch",
      baseScore:
        0.68 +
        userFeatures.zeroCrossing * 0.34 +
        userFeatures.dynamicRange * 0.3 +
        userFeatures.brightness * 0.08 +
        userFeatures.spectralFlatness * 0.12,
    },
  ].map((candidate) => {
    const repeatPenalty = getRecentStylePenalty(candidate.name);
    const jitter = randomRange(0.78, 1.32);
    return {
      ...candidate,
      selectionScore: candidate.baseScore * repeatPenalty * jitter,
    };
  });

  const totalWeight = styleCandidates.reduce((sum, candidate) => sum + candidate.selectionScore, 0);
  let cursor = Math.random() * totalWeight;

  for (const candidate of styleCandidates) {
    cursor -= candidate.selectionScore;
    if (cursor <= 0) {
      return candidate.name;
    }
  }

  return styleCandidates[0]?.name || "glitch";
}

function chooseCryPreset(style, userFeatures) {
  const candidates = [];
  const addCandidate = (name, weight) => {
    if (weight > 0) {
      candidates.push({ name, weight });
    }
  };

  if (style === "squeak") {
    addCandidate("chirp-burst", 0.22 + userFeatures.attack * 0.14);
    addCandidate("descending-cry", 0.18 + userFeatures.centroid * 0.12);
    addCandidate("double-call", 0.2 + userFeatures.dynamicRange * 0.12);
    addCandidate("echo-ping", 0.24 + userFeatures.brightness * 0.16);
    addCandidate("beast-yelp", 0.12 + userFeatures.rms * 0.08);
    addCandidate("layered-call", 0.18 + userFeatures.dynamicRange * 0.1);
    addCandidate("echo-chamber", 0.28 + userFeatures.brightness * 0.1);
    addCandidate("resonant-bell", 0.22 + userFeatures.spectralSpread * 0.1);
  } else if (style === "growl") {
    addCandidate("long-growl", 0.46 + userFeatures.rms * 0.22 + userFeatures.duration * 0.12);
    addCandidate("descending-cry", 0.2 + userFeatures.roughness * 0.1);
    addCandidate("double-call", 0.16 + userFeatures.dynamicRange * 0.08);
    addCandidate("beast-yelp", 0.16 + userFeatures.attack * 0.1);
    addCandidate("echo-ping", 0.16 + userFeatures.brightness * 0.06);
    addCandidate("layered-call", 0.22 + userFeatures.dynamicRange * 0.1);
    addCandidate("echo-chamber", 0.3 + userFeatures.duration * 0.12);
    addCandidate("resonant-bell", 0.34 + (1 - userFeatures.attack) * 0.12);
  } else {
    addCandidate("broken-glitch", 0.22 + userFeatures.zeroCrossing * 0.14);
    addCandidate("double-call", 0.16 + userFeatures.dynamicRange * 0.1);
    addCandidate("echo-ping", 0.22 + userFeatures.brightness * 0.12);
    addCandidate("descending-cry", 0.12 + userFeatures.centroid * 0.08);
    addCandidate("chirp-burst", 0.08 + userFeatures.attack * 0.04);
    addCandidate("beast-yelp", 0.08 + userFeatures.rms * 0.05);
    addCandidate("layered-call", 0.24 + userFeatures.dynamicRange * 0.12);
    addCandidate("echo-chamber", 0.3 + userFeatures.brightness * 0.08);
    addCandidate("resonant-bell", 0.24 + userFeatures.spectralSpread * 0.1);
  }

  const weightedCandidates = candidates.map((candidate) => ({
    ...candidate,
    selectionWeight:
      candidate.weight * getRecentPresetPenalty(candidate.name) * randomRange(0.82, 1.26),
  }));

  const totalWeight = weightedCandidates.reduce(
    (sum, candidate) => sum + candidate.selectionWeight,
    0,
  );
  let cursor = Math.random() * totalWeight;

  for (const candidate of weightedCandidates) {
    cursor -= candidate.selectionWeight;
    if (cursor <= 0) {
      return candidate.name;
    }
  }

  return weightedCandidates[0]?.name || "chirp-burst";
}

function getCryStyleConfig(style) {
  const configs = {
    squeak: {
      minSlices: 5,
      maxSlices: 8,
      sliceMin: 0.05,
      sliceMax: 0.095,
      playbackMin: 1.5,
      playbackMax: 2.35,
      reverseChance: 0.08,
      repeatChance: 0.62,
      gapMin: 0.008,
      gapMax: 0.018,
      bitDepth: 5,
      sampleHoldFactor: 2,
      distortion: 0.03,
      filterMode: "highpass",
      filterFreqMin: 1700,
      filterFreqMax: 3200,
      targetPeak: 0.78,
    },
    growl: {
      minSlices: 3,
      maxSlices: 5,
      sliceMin: 0.11,
      sliceMax: 0.18,
      playbackMin: 0.72,
      playbackMax: 1.04,
      reverseChance: 0.08,
      repeatChance: 0.34,
      gapMin: 0.015,
      gapMax: 0.04,
      bitDepth: 6,
      sampleHoldFactor: 3,
      distortion: 0.2,
      filterMode: "bandpass",
      filterFreqMin: 420,
      filterFreqMax: 1400,
      targetPeak: 0.8,
    },
    glitch: {
      minSlices: 5,
      maxSlices: 9,
      sliceMin: 0.045,
      sliceMax: 0.105,
      playbackMin: 0.62,
      playbackMax: 2.45,
      reverseChance: 0.52,
      repeatChance: 0.58,
      gapMin: 0.006,
      gapMax: 0.026,
      bitDepth: 3,
      sampleHoldFactor: 6,
      distortion: 0.08,
      filterMode: "glitch-mix",
      filterFreqMin: 950,
      filterFreqMax: 3200,
      targetPeak: 0.76,
    },
  };

  return configs[style];
}

function getCryPresetDefinition(presetName) {
  const presets = {
    "chirp-burst": {
      roleSeparated: false,
      durationScaleMin: 0.92,
      durationScaleMax: 1.08,
      sliceScaleMin: 0.82,
      sliceScaleMax: 1.08,
      sliceCountShiftMin: 0,
      sliceCountShiftMax: 2,
    },
    "descending-cry": {
      roleSeparated: true,
      durationScaleMin: 1.02,
      durationScaleMax: 1.2,
      phraseCount: 1,
      sliceScaleMin: 0.95,
      sliceScaleMax: 1.18,
      sliceCountShiftMin: -1,
      sliceCountShiftMax: 1,
    },
    "double-call": {
      roleSeparated: true,
      durationScaleMin: 1.08,
      durationScaleMax: 1.28,
      phraseCount: 2,
      phraseGapMin: 0.09,
      phraseGapMax: 0.18,
      sliceScaleMin: 0.88,
      sliceScaleMax: 1.08,
      sliceCountShiftMin: 0,
      sliceCountShiftMax: 2,
    },
    "long-growl": {
      roleSeparated: true,
      durationScaleMin: 1.22,
      durationScaleMax: 1.44,
      phraseCount: 1,
      sliceScaleMin: 1.18,
      sliceScaleMax: 1.52,
      sliceCountShiftMin: -2,
      sliceCountShiftMax: 0,
    },
    "broken-glitch": {
      roleSeparated: false,
      durationScaleMin: 0.96,
      durationScaleMax: 1.14,
      sliceScaleMin: 0.72,
      sliceScaleMax: 1.02,
      sliceCountShiftMin: 1,
      sliceCountShiftMax: 3,
    },
    "echo-ping": {
      roleSeparated: false,
      durationScaleMin: 1.12,
      durationScaleMax: 1.34,
      sliceScaleMin: 1.02,
      sliceScaleMax: 1.26,
      sliceCountShiftMin: -2,
      sliceCountShiftMax: 0,
    },
    "beast-yelp": {
      roleSeparated: true,
      durationScaleMin: 0.98,
      durationScaleMax: 1.12,
      phraseCount: 1,
      sliceScaleMin: 0.96,
      sliceScaleMax: 1.24,
      sliceCountShiftMin: -1,
      sliceCountShiftMax: 1,
    },
    "layered-call": {
      roleSeparated: false,
      durationScaleMin: 1.05,
      durationScaleMax: 1.24,
      sliceCountBias: 1,
      sliceScaleMin: 0.86,
      sliceScaleMax: 1.12,
      sliceCountShiftMin: 0,
      sliceCountShiftMax: 2,
    },
    "echo-chamber": {
      roleSeparated: true,
      durationScaleMin: 1.2,
      durationScaleMax: 1.5,
      phraseCount: 1,
      sliceCountBias: -1,
      sliceScaleMin: 1.18,
      sliceScaleMax: 1.58,
      sliceCountShiftMin: -2,
      sliceCountShiftMax: 0,
    },
    "resonant-bell": {
      roleSeparated: true,
      durationScaleMin: 1.18,
      durationScaleMax: 1.42,
      phraseCount: 1,
      sliceCountBias: -2,
      sliceScaleMin: 1.34,
      sliceScaleMax: 1.78,
      sliceCountShiftMin: -2,
      sliceCountShiftMax: -1,
    },
  };

  return presets[presetName] || presets["chirp-burst"];
}

function getSliceRoleForPreset(presetName, sliceIndex, sliceCountTarget) {
  const normalizedIndex = sliceCountTarget <= 1 ? 1 : sliceIndex / Math.max(1, sliceCountTarget - 1);

  if (presetName === "double-call") {
    if (normalizedIndex < 0.18) {
      return "start";
    }
    if (normalizedIndex < 0.42) {
      return "core";
    }
    if (normalizedIndex < 0.62) {
      return "bridge";
    }
    if (normalizedIndex < 0.84) {
      return "second-call";
    }
    return "tail";
  }

  if (normalizedIndex < 0.22) {
    return "start";
  }

  if (normalizedIndex < 0.74) {
    return "core";
  }

  return "tail";
}

function resolvePresetSliceShape(config, presetDefinition) {
  const sliceScale = randomRange(
    presetDefinition.sliceScaleMin || 1,
    presetDefinition.sliceScaleMax || 1,
  );
  const countShift = randomInt(
    presetDefinition.sliceCountShiftMin || 0,
    presetDefinition.sliceCountShiftMax || 0,
  );

  return {
    sliceMin: Math.max(0.04, config.sliceMin * sliceScale),
    sliceMax: Math.max(config.sliceMin * 1.02, config.sliceMax * sliceScale),
    countShift,
    sliceScale,
  };
}

function buildSliceVariant(style, sliceProfile, userFeatures, config) {
  const brightBias =
    sliceProfile.brightness * 0.52 +
    sliceProfile.zeroCrossing * 0.24 +
    sliceProfile.attack * 0.18 +
    userFeatures.brightness * 0.12;
  const growlBias =
    sliceProfile.rms * 0.34 +
    sliceProfile.roughness * 0.38 +
    userFeatures.roughness * 0.2 +
    userFeatures.rms * 0.14;
  const glitchBias =
    sliceProfile.zeroCrossing * 0.32 +
    sliceProfile.dynamicRange * 0.26 +
    sliceProfile.roughness * 0.18 +
    (style === "glitch" ? 0.18 : 0);

  if (style === "squeak" || brightBias >= Math.max(growlBias, glitchBias + 0.05)) {
    return {
      tone: "bright",
      playbackMin: config.playbackMin,
      playbackMax: config.playbackMax + 0.15,
      bitDepth: Math.max(4, config.bitDepth),
      sampleHoldFactor: Math.max(1, config.sampleHoldFactor - 1),
      distortion: Math.min(0.05, config.distortion),
      delaySeconds: 0.01,
      delayMix: 0.06,
      envelope: {
        attackSeconds: 0.0035,
        decaySeconds: 0.04,
        releaseSeconds: 0.045,
        sustainLevel: 0.46,
      },
      filterMode: "highpass",
      filterFrequencyMin: Math.max(config.filterFreqMin, 1800),
      filterFrequencyMax: Math.max(config.filterFreqMax, 3000),
      brightShelfGain: 6.8,
      gain: 1,
    };
  }

  if (growlBias >= glitchBias) {
    return {
      tone: "growl",
      playbackMin: Math.max(0.66, config.playbackMin - 0.02),
      playbackMax: Math.min(1.02, config.playbackMax),
      bitDepth: Math.max(5, config.bitDepth),
      sampleHoldFactor: Math.max(2, config.sampleHoldFactor),
      distortion: Math.max(config.distortion, 0.18),
      delaySeconds: 0.018,
      delayMix: 0.1,
      envelope: {
        attackSeconds: 0.0045,
        decaySeconds: 0.075,
        releaseSeconds: 0.095,
        sustainLevel: 0.68,
      },
      filterMode: chooseRandomItem(["bandpass", "bandpass", "lowpass"]),
      filterFrequencyMin: style === "growl" ? 380 : 580,
      filterFrequencyMax: style === "growl" ? 1380 : 1750,
      brightShelfGain: 0,
      gain: 0.96,
    };
  }

  return {
    tone: "glitch",
    playbackMin: Math.max(0.68, config.playbackMin - 0.04),
    playbackMax: config.playbackMax + 0.18,
    bitDepth: Math.min(4, config.bitDepth),
    sampleHoldFactor: Math.max(config.sampleHoldFactor, 5),
    distortion: Math.max(config.distortion, 0.08),
    delaySeconds: 0.014,
    delayMix: 0.08,
    envelope: {
      attackSeconds: 0.003,
      decaySeconds: 0.036,
      releaseSeconds: 0.05,
      sustainLevel: 0.4,
    },
    filterMode: chooseRandomItem(["highpass", "bandpass", "highpass"]),
    filterFrequencyMin: 1200,
    filterFrequencyMax: 3400,
    brightShelfGain: 4.2,
    gain: 0.92,
  };
}

function chooseSliceModule(style, sliceProfile, userFeatures, sliceIndex, presetName, sliceRole) {
  const candidates = [];
  const addCandidate = (name, weight) => {
    if (weight > 0) {
      candidates.push({ name, weight });
    }
  };

  addCandidate("plain", 0.7);
  addCandidate("stutter", 0.42 + (style === "glitch" ? 0.18 : 0));
  addCandidate("reverse-tail", 0.22 + (style === "glitch" ? 0.15 : 0));
  addCandidate("layer", 0.16 + userFeatures.dynamicRange * 0.18);
  addCandidate("drop", 0.12 + userFeatures.rms * 0.18 + userFeatures.roughness * 0.14);
  addCandidate("stretch", 0.12 + (1 - userFeatures.attack) * 0.12);
  addCandidate("chirp", 0.14 + userFeatures.brightness * 0.2 + userFeatures.attack * 0.18);
  addCandidate("spark", 0.14 + sliceProfile.brightness * 0.2 + sliceProfile.zeroCrossing * 0.16);

  if (style === "squeak") {
    addCandidate("chirp", 0.32);
    addCandidate("spark", 0.26);
  }

  if (style === "growl") {
    addCandidate("drop", 0.3);
    addCandidate("stretch", 0.26);
  }

  if (style === "glitch") {
    addCandidate("layer", 0.18);
    addCandidate("stutter", 0.24);
  }

  if (presetName === "descending-cry") {
    addCandidate("drop", sliceRole === "tail" ? 0.34 : 0.16);
    addCandidate("stretch", sliceRole === "core" ? 0.22 : 0.08);
  }

  if (presetName === "double-call") {
    addCandidate("stutter", sliceRole === "second-call" ? 0.28 : 0.1);
    addCandidate("chirp", sliceRole === "start" ? 0.24 : 0.08);
  }

  if (presetName === "long-growl") {
    addCandidate("stretch", 0.3);
    addCandidate("drop", sliceRole === "tail" ? 0.26 : 0.18);
  }

  if (presetName === "broken-glitch") {
    addCandidate("reverse-tail", 0.28);
    addCandidate("layer", 0.22);
  }

  if (presetName === "echo-ping") {
    addCandidate("layer", 0.32);
    addCandidate("spark", 0.18);
  }

  if (presetName === "beast-yelp") {
    addCandidate("drop", sliceRole === "core" ? 0.24 : 0.1);
    addCandidate("plain", sliceRole === "start" ? 0.18 : 0);
  }

  if (presetName === "layered-call") {
    addCandidate("layer", 0.34);
    addCandidate("spark", 0.18);
    addCandidate("stutter", 0.1);
  }

  if (presetName === "echo-chamber") {
    addCandidate("layer", 0.24);
    addCandidate("stretch", sliceRole === "tail" ? 0.24 : 0.14);
    addCandidate("plain", 0.16);
  }

  if (presetName === "resonant-bell") {
    addCandidate("stretch", 0.28);
    addCandidate("drop", sliceRole === "tail" ? 0.18 : 0.1);
    addCandidate("plain", 0.2);
  }

  if (sliceIndex % 4 === 3) {
    addCandidate("drop", 0.08);
  }

  const totalWeight = candidates.reduce((sum, candidate) => sum + candidate.weight, 0);
  let cursor = Math.random() * totalWeight;

  for (const candidate of candidates) {
    cursor -= candidate.weight;
    if (cursor <= 0) {
      return candidate.name;
    }
  }

  return "plain";
}

function applyPresetRoleToVariant(variant, presetName, sliceRole, style) {
  const nextVariant = {
    ...variant,
  };

  switch (presetName) {
    case "descending-cry":
      if (sliceRole === "start") {
        nextVariant.playbackScaleMin = 1.08;
        nextVariant.playbackScaleMax = 1.26;
        nextVariant.filterMode = "highpass";
        nextVariant.filterFrequencyMin = Math.max(nextVariant.filterFrequencyMin, 1800);
        nextVariant.filterFrequencyMax = Math.max(nextVariant.filterFrequencyMax, 2600);
      } else if (sliceRole === "core") {
        nextVariant.playbackScaleMin = 0.88;
        nextVariant.playbackScaleMax = 1.02;
      } else if (sliceRole === "tail") {
        nextVariant.playbackScaleMin = 0.68;
        nextVariant.playbackScaleMax = 0.86;
        nextVariant.delayMix = Math.max(nextVariant.delayMix || 0, 0.12);
        nextVariant.repeatPenalty = 0.72;
      }
      break;
    case "double-call":
      if (sliceRole === "start") {
        nextVariant.playbackScaleMin = 1.02;
        nextVariant.playbackScaleMax = 1.18;
      } else if (sliceRole === "bridge") {
        nextVariant.playbackScaleMin = 0.78;
        nextVariant.playbackScaleMax = 0.94;
        nextVariant.delayMix = Math.max(nextVariant.delayMix || 0, 0.1);
      } else if (sliceRole === "second-call") {
        nextVariant.playbackScaleMin = 1.08;
        nextVariant.playbackScaleMax = 1.24;
        nextVariant.forceRepeat = true;
        nextVariant.repeatCopies = Math.max(nextVariant.repeatCopies || 1, 1);
      } else if (sliceRole === "tail") {
        nextVariant.gain *= 0.88;
        nextVariant.repeatPenalty = 0.7;
      }
      break;
    case "long-growl":
      if (sliceRole === "start") {
        nextVariant.playbackScaleMin = 0.74;
        nextVariant.playbackScaleMax = 0.92;
      } else if (sliceRole === "core") {
        nextVariant.playbackScaleMin = 0.62;
        nextVariant.playbackScaleMax = 0.84;
        nextVariant.delayMix = Math.max(nextVariant.delayMix || 0, 0.13);
        nextVariant.gain *= 1.05;
      } else if (sliceRole === "tail") {
        nextVariant.playbackScaleMin = 0.58;
        nextVariant.playbackScaleMax = 0.8;
        nextVariant.repeatPenalty = 0.58;
      }
      break;
    case "broken-glitch":
      nextVariant.forceReverse =
        nextVariant.forceReverse || sliceRole === "tail" || Math.random() < 0.22;
      nextVariant.repeatPenalty = 0.86;
      break;
    case "echo-ping":
      nextVariant.overlay = {
        playbackScaleMin: 0.74,
        playbackScaleMax: 1.24,
        gain: 0.42,
        startOffsetMin: 0.02,
        startOffsetMax: 0.06,
        filterMode: "highpass",
      };
      nextVariant.delaySeconds = Math.max(nextVariant.delaySeconds || 0, 0.026);
      nextVariant.delayMix = Math.max(nextVariant.delayMix || 0, 0.15);
      break;
    case "beast-yelp":
      if (sliceRole === "start") {
        nextVariant.envelope = {
          attackSeconds: 0.002,
          decaySeconds: 0.024,
          releaseSeconds: 0.03,
          sustainLevel: 0.28,
        };
      } else if (sliceRole === "core") {
        nextVariant.playbackScaleMin = style === "growl" ? 0.66 : 0.78;
        nextVariant.playbackScaleMax = style === "growl" ? 0.88 : 1;
        nextVariant.gain *= 1.06;
      } else if (sliceRole === "tail") {
        nextVariant.gain *= 0.84;
      }
      break;
    case "layered-call":
      nextVariant.overlay = {
        playbackScaleMin: sliceRole === "free" ? 0.78 : 0.74,
        playbackScaleMax: sliceRole === "free" ? 1.32 : 1.26,
        gain: sliceRole === "free" ? 0.4 : 0.46,
        startOffsetMin: 0.008,
        startOffsetMax: 0.048,
        filterMode: chooseRandomItem(["highpass", "bandpass", "bandpass"]),
      };
      nextVariant.delayMix = Math.max(nextVariant.delayMix || 0, 0.11);
      nextVariant.brightShelfGain = Math.max(nextVariant.brightShelfGain || 0, 3.8);
      break;
    case "echo-chamber":
      nextVariant.delaySeconds = Math.max(nextVariant.delaySeconds || 0, 0.042);
      nextVariant.delayMix = Math.max(nextVariant.delayMix || 0, 0.3);
      nextVariant.repeatPenalty = 0.82;
      if (sliceRole === "start") {
        nextVariant.overlay = {
          playbackScaleMin: 0.88,
          playbackScaleMax: 1.02,
          gain: 0.3,
          startOffsetMin: 0.055,
          startOffsetMax: 0.11,
          filterMode: chooseRandomItem(["bandpass", "highpass"]),
        };
      } else if (sliceRole === "tail") {
        nextVariant.playbackScaleMin = 0.66;
        nextVariant.playbackScaleMax = 0.88;
        nextVariant.gain *= 0.94;
      }
      break;
    case "resonant-bell":
      nextVariant.delaySeconds = Math.max(nextVariant.delaySeconds || 0, 0.032);
      nextVariant.delayMix = Math.max(nextVariant.delayMix || 0, 0.2);
      nextVariant.repeatPenalty = 0.76;
      nextVariant.forceReverse = nextVariant.forceReverse || sliceRole === "tail";
      nextVariant.resonator = {
        type: chooseRandomItem(["peaking", "bandpass", "peaking"]),
        frequency:
          sliceRole === "start"
            ? randomRange(1200, 2400)
            : sliceRole === "core"
              ? randomRange(760, 1800)
              : randomRange(620, 1400),
        q:
          sliceRole === "core"
            ? randomRange(4.6, 7.6)
            : randomRange(3.1, 6.2),
        gain:
          sliceRole === "core"
            ? randomRange(7.2, 10.5)
            : randomRange(4.2, 8.4),
      };
      if (sliceRole === "tail") {
        nextVariant.playbackScaleMin = 0.62;
        nextVariant.playbackScaleMax = 0.82;
        nextVariant.gain *= 0.92;
      }
      break;
    default:
      break;
  }

  return nextVariant;
}

function applySliceModule(baseVariant, moduleName) {
  const variant = {
    ...baseVariant,
    moduleName,
  };

  switch (moduleName) {
    case "chirp":
      variant.playbackScaleMin = 1.12;
      variant.playbackScaleMax = 1.34;
      variant.filterMode = "highpass";
      variant.filterFrequencyMin = Math.max(variant.filterFrequencyMin, 2200);
      variant.filterFrequencyMax = Math.max(variant.filterFrequencyMax, 3600);
      variant.brightShelfGain = Math.max(variant.brightShelfGain || 0, 7.2);
      variant.delayMix = 0.04;
      variant.envelope = {
        attackSeconds: 0.0025,
        decaySeconds: 0.028,
        releaseSeconds: 0.038,
        sustainLevel: 0.34,
      };
      break;
    case "spark":
      variant.bitDepth = Math.max(5, variant.bitDepth);
      variant.sampleHoldFactor = Math.max(1, variant.sampleHoldFactor - 1);
      variant.filterMode = "highpass";
      variant.filterFrequencyMin = Math.max(variant.filterFrequencyMin, 2400);
      variant.filterFrequencyMax = Math.max(variant.filterFrequencyMax, 4000);
      variant.brightShelfGain = Math.max(variant.brightShelfGain || 0, 8.8);
      variant.playbackScaleMin = 1.08;
      variant.playbackScaleMax = 1.28;
      break;
    case "drop":
      variant.playbackScaleMin = 0.48;
      variant.playbackScaleMax = 0.78;
      variant.filterMode = chooseRandomItem(["lowpass", "bandpass"]);
      variant.filterFrequencyMin = 260;
      variant.filterFrequencyMax = 980;
      variant.delayMix = 0.12;
      variant.envelope = {
        attackSeconds: 0.004,
        decaySeconds: 0.09,
        releaseSeconds: 0.12,
        sustainLevel: 0.74,
      };
      variant.gain *= 1.02;
      break;
    case "stretch":
      variant.playbackScaleMin = 0.62;
      variant.playbackScaleMax = 0.88;
      variant.delaySeconds = 0.022;
      variant.delayMix = 0.12;
      variant.envelope = {
        attackSeconds: 0.003,
        decaySeconds: 0.1,
        releaseSeconds: 0.14,
        sustainLevel: 0.76,
      };
      variant.repeatPenalty = 0.6;
      break;
    case "stutter":
      variant.playbackScaleMin = 0.92;
      variant.playbackScaleMax = 1.18;
      variant.forceRepeat = true;
      variant.repeatCopies = 2;
      variant.repeatGapMin = 0.004;
      variant.repeatGapMax = 0.01;
      break;
    case "reverse-tail":
      variant.forceReverse = true;
      variant.delaySeconds = 0.012;
      variant.delayMix = 0.1;
      break;
    case "layer":
      variant.overlay = {
        playbackScaleMin: 0.56,
        playbackScaleMax: 1.46,
        gain: 0.46,
        startOffsetMin: 0.004,
        startOffsetMax: 0.026,
        filterMode: chooseRandomItem(["highpass", "bandpass", "lowpass"]),
      };
      break;
    default:
      break;
  }

  return variant;
}

function buildOccasionalSliceModifiers(style, sliceVariant, sliceProfile, userFeatures) {
  const modifiers = {};
  const tone = sliceVariant.tone;
  const wantsPitchGlide =
    Math.random() <
    (tone === "bright" ? 0.34 : tone === "growl" ? 0.28 : 0.38);
  const wantsTremolo =
    Math.random() <
    (tone === "glitch" ? 0.36 : tone === "bright" ? 0.22 : 0.18);
  const wantsResonator =
    Math.random() <
    (tone === "growl" ? 0.34 : tone === "bright" ? 0.18 : 0.24);

  if (wantsPitchGlide) {
    if (tone === "bright") {
      modifiers.pitchGlide = {
        startScale: randomRange(0.94, 1.02),
        endScale: randomRange(1.08, 1.26),
      };
    } else if (tone === "growl") {
      modifiers.pitchGlide = {
        startScale: randomRange(1.02, 1.1),
        endScale: randomRange(0.72, 0.9),
      };
    } else {
      modifiers.pitchGlide = {
        startScale: randomRange(0.82, 1.16),
        endScale: randomRange(0.76, 1.28),
      };
    }
  }

  if (wantsTremolo) {
    modifiers.tremolo = {
      frequency:
        tone === "glitch"
          ? randomRange(18, 42)
          : tone === "bright"
            ? randomRange(10, 24)
            : randomRange(6, 14),
      depth:
        tone === "glitch"
          ? randomRange(0.18, 0.34)
          : tone === "bright"
            ? randomRange(0.1, 0.22)
            : randomRange(0.08, 0.16),
    };
  }

  if (wantsResonator) {
    modifiers.resonator = {
      type:
        tone === "growl"
          ? chooseRandomItem(["bandpass", "peaking", "bandpass"])
          : chooseRandomItem(["peaking", "bandpass"]),
      frequency:
        tone === "bright"
          ? randomRange(1800, 3600)
          : tone === "growl"
            ? randomRange(320, 980)
            : randomRange(820, 2600),
      q:
        tone === "bright"
          ? randomRange(1.8, 4.8)
          : tone === "growl"
            ? randomRange(1.1, 3.2)
            : randomRange(1.4, 4.2),
      gain:
        tone === "bright"
          ? randomRange(3, 7)
          : tone === "growl"
            ? randomRange(2, 5.5)
            : randomRange(2.5, 6.5),
    };
  }

  if (style === "glitch" && Math.random() < 0.16) {
    modifiers.ringPulse = {
      frequency: randomRange(32, 78),
      depth: randomRange(0.16, 0.3),
    };
  } else if (userFeatures.brightness > 0.62 && sliceProfile.attack > 0.55 && Math.random() < 0.12) {
    modifiers.ringPulse = {
      frequency: randomRange(20, 48),
      depth: randomRange(0.1, 0.22),
    };
  }

  return modifiers;
}

function createSliceSamples(
  samples,
  start,
  length,
  config,
  sampleRate,
  shouldReverse = false,
  processingOptions = {},
) {
  const safeStart = Math.max(0, Math.min(start, samples.length - 1));
  const safeEnd = Math.min(samples.length, safeStart + length);
  let sliceSamples = new Float32Array(samples.slice(safeStart, safeEnd));

  if (shouldReverse) {
    sliceSamples = reverseSamples(sliceSamples);
  }

  applyBitcrusher(
    sliceSamples,
    processingOptions.bitDepth ?? config.bitDepth,
    processingOptions.sampleHoldFactor ?? config.sampleHoldFactor,
  );
  applyShortDelay(
    sliceSamples,
    sampleRate,
    processingOptions.delaySeconds ?? 0.018,
    processingOptions.delayMix ?? 0.08,
  );
  applySoftDistortion(sliceSamples, processingOptions.distortion ?? config.distortion);
  applyEnvelope(sliceSamples, sampleRate, processingOptions.envelope);
  normalizeSamplePeak(sliceSamples, config.targetPeak);

  return sliceSamples;
}

function buildSmoothJoinProfile(style, sliceVariant, sliceProfile, userFeatures) {
  let chance = 0;

  if (style === "growl") {
    chance = 0.34;
  } else if (style === "squeak") {
    chance = 0.2;
  } else {
    chance = 0.16;
  }

  if (sliceVariant.tone === "growl") {
    chance += 0.08;
  } else if (sliceVariant.tone === "bright") {
    chance += 0.04;
  } else {
    chance -= 0.04;
  }

  if (userFeatures.duration > 0.56 || userFeatures.rms > 0.48) {
    chance += 0.05;
  }

  if (sliceProfile.attack < 0.42) {
    chance += 0.04;
  }

  if (Math.random() >= Math.max(0.08, Math.min(0.48, chance))) {
    return null;
  }

  if (sliceVariant.tone === "growl") {
    return {
      overlapSeconds: randomRange(0.018, 0.05),
      gapScale: randomRange(0.28, 0.62),
      gainScale: randomRange(0.9, 0.98),
    };
  }

  if (sliceVariant.tone === "bright") {
    return {
      overlapSeconds: randomRange(0.01, 0.026),
      gapScale: randomRange(0.34, 0.72),
      gainScale: randomRange(0.92, 1),
    };
  }

  return {
    overlapSeconds: randomRange(0.008, 0.02),
    gapScale: randomRange(0.45, 0.8),
    gainScale: randomRange(0.9, 0.97),
  };
}

function computeUserFeaturesFromAudioBuffer(audioBuffer) {
  const sampleRate = audioBuffer.sampleRate;
  const fullMonoSamples = mixToMono(audioBuffer);
  const monoSamples = extractActiveSamples(fullMonoSamples, sampleRate);

  if (!monoSamples.length || monoSamples.length < 2) {
    throw new Error("too-quiet");
  }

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

  const activeDurationSeconds = monoSamples.length / sampleRate;
  const rmsRaw = Math.sqrt(sumSquares / monoSamples.length);
  if (!Number.isFinite(rmsRaw) || rmsRaw < 0.018 || peak < 0.08) {
    throw new Error("too-quiet");
  }

  const dynamicRangeRaw =
    getPercentile(absoluteSamples, 0.95) - getPercentile(absoluteSamples, 0.1);
  const attackPosition = computeAttackPosition(monoSamples, peak);
  const roughnessRaw = roughnessAccumulator / Math.max(1, monoSamples.length - 1);
  const zeroCrossingRaw = zeroCrossings / Math.max(1, monoSamples.length - 1);
  const crestFactorRaw = peak / Math.max(0.0001, rmsRaw);
  const temporalDescriptors = computeTemporalDescriptors(monoSamples, sampleRate, peak, rmsRaw);
  const spectralDescriptors = computeSpectralDescriptors(monoSamples, sampleRate);
  const pitchDescriptors = computePitchDescriptors(monoSamples, sampleRate);

  const rawFeatures = {
    duration: roundFeature(normalizeRange(activeDurationSeconds, 0.12, 1.4)),
    rms: roundFeature(normalizeRange(rmsRaw, 0.018, 0.28)),
    peak: roundFeature(normalizeRange(peak, 0.08, 0.95)),
    attack: roundFeature(1 - normalizeRange(attackPosition, 0.03, 0.7)),
    brightness: roundFeature(spectralDescriptors.brightness),
    roughness: roundFeature(normalizeRange(roughnessRaw, 0.004, 0.12)),
    zeroCrossing: roundFeature(normalizeRange(zeroCrossingRaw, 0.01, 0.22)),
    centroid: roundFeature(normalizeRange(spectralDescriptors.centroidHz, 250, 4200)),
    dynamicRange: roundFeature(normalizeRange(dynamicRangeRaw, 0.03, 0.55)),
    silenceRatio: roundFeature(normalizeRange(temporalDescriptors.silenceRatio, 0.02, 0.72)),
    onsetDensity: roundFeature(normalizeRange(temporalDescriptors.onsetDensity, 0.4, 18)),
    spectralRolloff: roundFeature(
      normalizeRange(spectralDescriptors.spectralRolloff, 0.18, 0.92),
    ),
    spectralFlatness: roundFeature(
      normalizeRange(spectralDescriptors.spectralFlatness, 0.02, 0.72),
    ),
    burstiness: roundFeature(normalizeRange(temporalDescriptors.burstiness, 0.05, 1.25)),
    crestFactor: roundFeature(normalizeRange(crestFactorRaw, 1.2, 7.6)),
    spectralSpread: roundFeature(
      normalizeRange(spectralDescriptors.spectralSpreadHz, 280, 3400),
    ),
    midBandPresence: roundFeature(
      normalizeRange(spectralDescriptors.midBandPresence, 0.12, 0.82),
    ),
    pitchMean: roundFeature(normalizeRange(pitchDescriptors.pitchMeanHz, 90, 1400)),
    pitchRange: roundFeature(normalizeRange(pitchDescriptors.pitchRangeHz, 0, 1200)),
  };

  const hasInvalidFeature = Object.values(rawFeatures).some((value) => !isFiniteFeatureValue(value));
  if (hasInvalidFeature) {
    throw new Error("feature-extraction-failed");
  }

  return rawFeatures;
}

function scheduleCrySlice(offlineContext, destinationNode, slicePlanItem) {
  const sourceNode = offlineContext.createBufferSource();
  sourceNode.buffer = createAudioBufferFromSamples(
    offlineContext,
    slicePlanItem.samples,
    slicePlanItem.sampleRate,
  );
  const sliceDuration = slicePlanItem.samples.length / slicePlanItem.sampleRate;
  const playbackDuration = sliceDuration / Math.max(0.01, slicePlanItem.playbackRate);
  const startTime = slicePlanItem.startTime;
  const endTime = startTime + playbackDuration;
  const pitchGlide = slicePlanItem.pitchGlide;

  if (pitchGlide) {
    sourceNode.playbackRate.setValueAtTime(
      slicePlanItem.playbackRate * pitchGlide.startScale,
      startTime,
    );
    sourceNode.playbackRate.linearRampToValueAtTime(
      slicePlanItem.playbackRate * pitchGlide.endScale,
      endTime,
    );
  } else {
    sourceNode.playbackRate.value = slicePlanItem.playbackRate;
  }

  const sliceGain = offlineContext.createGain();
  sliceGain.gain.setValueAtTime(slicePlanItem.gain, startTime);

  if (slicePlanItem.tremolo) {
    const tremoloOscillator = offlineContext.createOscillator();
    const tremoloDepth = offlineContext.createGain();
    tremoloOscillator.type = "sine";
    tremoloOscillator.frequency.value = slicePlanItem.tremolo.frequency;
    tremoloDepth.gain.value = slicePlanItem.gain * slicePlanItem.tremolo.depth;
    tremoloOscillator.connect(tremoloDepth);
    tremoloDepth.connect(sliceGain.gain);
    tremoloOscillator.start(startTime);
    tremoloOscillator.stop(endTime);
  }

  if (slicePlanItem.ringPulse) {
    const ringOscillator = offlineContext.createOscillator();
    const ringDepth = offlineContext.createGain();
    ringOscillator.type = "square";
    ringOscillator.frequency.value = slicePlanItem.ringPulse.frequency;
    ringDepth.gain.value = slicePlanItem.gain * slicePlanItem.ringPulse.depth;
    ringOscillator.connect(ringDepth);
    ringDepth.connect(sliceGain.gain);
    ringOscillator.start(startTime);
    ringOscillator.stop(endTime);
  }

  let tailNode = sourceNode;

  if (slicePlanItem.filterMode === "highpass") {
    const filterNode = offlineContext.createBiquadFilter();
    filterNode.type = "highpass";
    filterNode.frequency.value = slicePlanItem.filterFrequency;
    tailNode.connect(filterNode);
    tailNode = filterNode;
  } else if (slicePlanItem.filterMode === "bandpass") {
    const filterNode = offlineContext.createBiquadFilter();
    filterNode.type = "bandpass";
    filterNode.frequency.value = slicePlanItem.filterFrequency;
    filterNode.Q.value = 1.2;
    tailNode.connect(filterNode);
    tailNode = filterNode;
  } else if (slicePlanItem.filterMode === "lowpass") {
    const filterNode = offlineContext.createBiquadFilter();
    filterNode.type = "lowpass";
    filterNode.frequency.value = slicePlanItem.filterFrequency;
    filterNode.Q.value = 0.8;
    tailNode.connect(filterNode);
    tailNode = filterNode;
  }

  if (slicePlanItem.brightShelfGain) {
    const brightShelf = offlineContext.createBiquadFilter();
    brightShelf.type = "highshelf";
    brightShelf.frequency.value = slicePlanItem.brightShelfFrequency || 2600;
    brightShelf.gain.value = slicePlanItem.brightShelfGain;
    tailNode.connect(brightShelf);
    tailNode = brightShelf;
  }

  if (slicePlanItem.resonator) {
    const resonator = offlineContext.createBiquadFilter();
    resonator.type = slicePlanItem.resonator.type;
    resonator.frequency.value = slicePlanItem.resonator.frequency;
    resonator.Q.value = slicePlanItem.resonator.q;
    if (slicePlanItem.resonator.type === "peaking") {
      resonator.gain.value = slicePlanItem.resonator.gain;
    }
    tailNode.connect(resonator);
    tailNode = resonator;
  }

  tailNode.connect(sliceGain);
  sliceGain.connect(destinationNode);
  sourceNode.start(startTime);
}

function buildSlicePlan(monoSamples, sampleRate, style, userFeatures) {
  const config = getCryStyleConfig(style);
  const presetName = chooseCryPreset(style, userFeatures);
  const presetDefinition = getCryPresetDefinition(presetName);
  const presetSliceShape = resolvePresetSliceShape(config, presetDefinition);
  const loudAnchors = extractLoudAnchors(monoSamples, sampleRate);

  if (!loudAnchors.length) {
    throw new Error("no-loud-anchor");
  }

  const baseMinimumDuration = 0.68;
  const baseMaximumDuration = 1.45;
  const durationMultiplier =
    randomRange(1.35, 2.7) *
    randomRange(presetDefinition.durationScaleMin, presetDefinition.durationScaleMax);
  const minimumDuration = baseMinimumDuration * durationMultiplier;
  const maximumDuration = baseMaximumDuration * durationMultiplier;
  const minimumSlices = config.minSlices;
  const sliceCountTarget = Math.max(
    2,
    randomInt(config.minSlices, config.maxSlices) +
      (presetDefinition.sliceCountBias || 0) +
      presetSliceShape.countShift,
  );
  const slicePlan = [];
  const toneCounts = { bright: 0, growl: 0, glitch: 0 };
  const roleCounts = {};
  const moduleCounts = {};
  let cursorTime = 0;
  let sliceIndex = 0;
  let phraseGapInserted = false;

  while (
    (slicePlan.length < minimumSlices || cursorTime < minimumDuration) &&
    slicePlan.length < sliceCountTarget + 3 &&
    cursorTime < maximumDuration - 0.08
  ) {
    const anchorWindow = chooseRandomItem(loudAnchors.slice(0, Math.min(4, loudAnchors.length)));
    const sliceDuration = randomRange(presetSliceShape.sliceMin, presetSliceShape.sliceMax);
    const sliceSamplesLength = Math.max(1, Math.floor(sliceDuration * sampleRate));
    const jitterSamples = Math.floor(randomRange(-0.035, 0.035) * sampleRate);
    const rawStart =
      anchorWindow.center - Math.floor(sliceSamplesLength / 2) + jitterSamples;
    const sliceStart = Math.max(
      0,
      Math.min(rawStart, monoSamples.length - sliceSamplesLength - 1),
    );

    const rawSliceProfile = analyzeSliceProfile(
      monoSamples.slice(sliceStart, sliceStart + sliceSamplesLength),
      sampleRate,
    );
    const sliceRole = presetDefinition.roleSeparated
      ? getSliceRoleForPreset(presetName, sliceIndex, sliceCountTarget)
      : "free";
    const baseVariant = buildSliceVariant(style, rawSliceProfile, userFeatures, config);
    const moduleName = chooseSliceModule(
      style,
      rawSliceProfile,
      userFeatures,
      sliceIndex,
      presetName,
      sliceRole,
    );
    const sliceVariant = applyPresetRoleToVariant(
      applySliceModule(baseVariant, moduleName),
      presetName,
      sliceRole,
      style,
    );
    toneCounts[sliceVariant.tone] = (toneCounts[sliceVariant.tone] || 0) + 1;
    roleCounts[sliceRole] = (roleCounts[sliceRole] || 0) + 1;
    moduleCounts[moduleName] = (moduleCounts[moduleName] || 0) + 1;

    const shouldReverse =
      sliceVariant.forceReverse ||
      Math.random() < config.reverseChance ||
      (style === "glitch" && sliceIndex % 3 === 2) ||
      (sliceVariant.tone === "glitch" && Math.random() < 0.28);
    const sliceSamples = createSliceSamples(
      monoSamples,
      sliceStart,
      sliceSamplesLength,
      config,
      sampleRate,
      shouldReverse,
      sliceVariant,
    );
    const playbackRate =
      sliceVariant.tone === "growl" && userFeatures.rms > 0.55
        ? randomRange(sliceVariant.playbackMin, Math.min(sliceVariant.playbackMax, 0.94))
        : randomRange(sliceVariant.playbackMin, sliceVariant.playbackMax);
    const shapedPlaybackRate =
      playbackRate *
      randomRange(sliceVariant.playbackScaleMin || 1, sliceVariant.playbackScaleMax || 1);

    const filterMode =
      sliceVariant.filterMode === "glitch-mix"
        ? chooseRandomItem(["highpass", "bandpass", "highpass"])
        : sliceVariant.filterMode;
    const filterFrequency = randomRange(
      sliceVariant.filterFrequencyMin,
      sliceVariant.filterFrequencyMax,
    );
    const slicePlaybackDuration = sliceSamples.length / sampleRate / shapedPlaybackRate;
    const smoothJoin =
      slicePlan.length > 0
        ? buildSmoothJoinProfile(style, sliceVariant, rawSliceProfile, userFeatures)
        : null;
    const sliceStartTime = smoothJoin
      ? Math.max(0, cursorTime - smoothJoin.overlapSeconds)
      : cursorTime;
    const occasionalModifiers = buildOccasionalSliceModifiers(
      style,
      sliceVariant,
      rawSliceProfile,
      userFeatures,
    );

    if (sliceStartTime + slicePlaybackDuration > maximumDuration) {
      break;
    }

    if (occasionalModifiers.pitchGlide) {
      moduleCounts.pitchGlide = (moduleCounts.pitchGlide || 0) + 1;
    }

    if (occasionalModifiers.tremolo) {
      moduleCounts.tremolo = (moduleCounts.tremolo || 0) + 1;
    }

    if (occasionalModifiers.resonator) {
      moduleCounts.resonator = (moduleCounts.resonator || 0) + 1;
    }

    if (occasionalModifiers.ringPulse) {
      moduleCounts.ringPulse = (moduleCounts.ringPulse || 0) + 1;
    }

    if (smoothJoin) {
      moduleCounts.smoothJoin = (moduleCounts.smoothJoin || 0) + 1;
    }

    slicePlan.push({
      samples: sliceSamples,
      startTime: sliceStartTime,
      playbackRate: shapedPlaybackRate,
      filterMode,
      filterFrequency,
      brightShelfGain: sliceVariant.brightShelfGain,
      brightShelfFrequency: sliceVariant.tone === "bright" ? 2400 : 2800,
      gain: sliceVariant.gain * (smoothJoin?.gainScale || 1),
      sampleRate,
      ...occasionalModifiers,
      resonator: sliceVariant.resonator || occasionalModifiers.resonator,
    });

    if (sliceVariant.overlay) {
      const overlayPlaybackRate = shapedPlaybackRate * randomRange(
        sliceVariant.overlay.playbackScaleMin,
        sliceVariant.overlay.playbackScaleMax,
      );
      const overlayOffset = randomRange(
        sliceVariant.overlay.startOffsetMin,
        sliceVariant.overlay.startOffsetMax,
      );
      slicePlan.push({
        samples: sliceSamples,
        startTime: sliceStartTime + overlayOffset,
        playbackRate: overlayPlaybackRate,
        filterMode: sliceVariant.overlay.filterMode,
          filterFrequency: randomRange(680, 2600),
          brightShelfGain:
            sliceVariant.overlay.filterMode === "highpass" ? 5.4 : sliceVariant.brightShelfGain,
          brightShelfFrequency: 2600,
          gain: sliceVariant.overlay.gain,
          sampleRate,
          ...buildOccasionalSliceModifiers(style, sliceVariant, rawSliceProfile, userFeatures),
          resonator: sliceVariant.resonator || null,
        });
      moduleCounts.layered = (moduleCounts.layered || 0) + 1;
    }

    cursorTime = sliceStartTime + slicePlaybackDuration;

    const shouldRepeat =
      (sliceVariant.forceRepeat ||
        Math.random() <
          (sliceVariant.tone === "bright"
            ? Math.min(0.84, config.repeatChance + 0.14)
            : sliceVariant.tone === "glitch"
              ? Math.min(0.8, config.repeatChance + 0.1)
              : Math.max(0.18, config.repeatChance - 0.14)) *
            (sliceVariant.repeatPenalty || 1)) &&
      cursorTime < maximumDuration - slicePlaybackDuration * 0.65;

    if (shouldRepeat) {
      const repeatCopies = sliceVariant.repeatCopies || 1;
      for (let repeatIndex = 0; repeatIndex < repeatCopies; repeatIndex += 1) {
        const repeatGap =
          sliceVariant.repeatGapMin && sliceVariant.repeatGapMax
            ? randomRange(sliceVariant.repeatGapMin, sliceVariant.repeatGapMax)
            : sliceVariant.tone === "bright"
              ? randomRange(0.005, 0.012)
              : randomRange(0.008, 0.02);
        cursorTime += repeatGap;
        slicePlan.push({
          samples: sliceSamples,
          startTime: cursorTime,
          playbackRate:
            sliceVariant.tone === "bright"
              ? shapedPlaybackRate * randomRange(1.03, 1.2)
              : sliceVariant.tone === "growl"
                ? shapedPlaybackRate * randomRange(0.84, 0.98)
                : shapedPlaybackRate * randomRange(0.88, 1.12),
          filterMode,
          filterFrequency:
            sliceVariant.tone === "bright"
              ? filterFrequency * randomRange(1.04, 1.2)
              : filterFrequency * randomRange(0.9, 1.1),
          brightShelfGain: sliceVariant.brightShelfGain,
          brightShelfFrequency: sliceVariant.tone === "bright" ? 2500 : 2800,
          gain: sliceVariant.tone === "bright" ? 0.74 : 0.78,
          sampleRate,
        });
        cursorTime += slicePlaybackDuration * randomRange(0.56, 0.9);
      }
    }

    if (
      presetName === "double-call" &&
      !phraseGapInserted &&
      sliceRole === "bridge" &&
      cursorTime < maximumDuration - 0.2
    ) {
      cursorTime += randomRange(
        presetDefinition.phraseGapMin || 0.08,
        presetDefinition.phraseGapMax || 0.16,
      );
      phraseGapInserted = true;
      moduleCounts.phraseBreak = (moduleCounts.phraseBreak || 0) + 1;
    }

    const baseGap = randomRange(config.gapMin, config.gapMax);
    cursorTime += baseGap * (smoothJoin?.gapScale || 1);
    sliceIndex += 1;
  }

  const shouldLoopPhrase =
    slicePlan.length >= 4 &&
    Math.random() <
      (style === "squeak" ? 0.34 : style === "glitch" ? 0.28 : 0.2) &&
    cursorTime < maximumDuration - 0.22;

  if (shouldLoopPhrase) {
    const loopStartIndex =
      style === "growl"
        ? 0
        : Math.max(0, slicePlan.length - randomInt(2, Math.min(4, slicePlan.length)));
    const loopSource = slicePlan.slice(loopStartIndex);
    const loopGap = randomRange(0.035, 0.09);
    const loopPlaybackScale =
      style === "squeak"
        ? randomRange(1.04, 1.16)
        : style === "growl"
          ? randomRange(0.92, 1.01)
          : randomRange(0.96, 1.08);

    const loopDuration =
      loopSource[loopSource.length - 1].startTime -
      loopSource[0].startTime +
      loopSource[loopSource.length - 1].samples.length /
        sampleRate /
        Math.max(0.01, loopSource[loopSource.length - 1].playbackRate);

    if (cursorTime + loopGap + loopDuration < maximumDuration) {
      cursorTime += loopGap;

      loopSource.forEach((item) => {
        const relativeStart = item.startTime - loopSource[0].startTime;
        slicePlan.push({
          ...item,
          startTime: cursorTime + relativeStart,
          playbackRate: item.playbackRate * loopPlaybackScale,
          gain: item.gain * 0.78,
        });
      });

      cursorTime += loopDuration;
      moduleCounts.phraseLoop = (moduleCounts.phraseLoop || 0) + 1;
    }
  }

  return {
    slicePlan,
    totalDuration: Math.max(minimumDuration, Math.min(maximumDuration, cursorTime + 0.04)),
    debugMeta: {
      style,
      preset: presetName,
      durationMultiplier: Number(durationMultiplier.toFixed(3)),
      presetSliceScale: Number(presetSliceShape.sliceScale.toFixed(3)),
      sliceCount: slicePlan.length,
      toneCounts,
      roleCounts,
      moduleCounts,
      targetSliceCount: sliceCountTarget,
      minDuration: Number(minimumDuration.toFixed(3)),
      maxDuration: Number(maximumDuration.toFixed(3)),
    },
  };
}

async function createAdvancedConvertedAudioFromBlob(audioBlob) {
  const sourceBuffer = await decodeBlobToAudioBuffer(audioBlob);
  const userFeatures = appState.userFeatures || computeUserFeaturesFromAudioBuffer(sourceBuffer);
  const monoSamples = mixToMono(sourceBuffer);
  const style = chooseCryStyle(userFeatures);
  const { slicePlan, totalDuration, debugMeta } = buildSlicePlan(
    monoSamples,
    sourceBuffer.sampleRate,
    style,
    userFeatures,
  );

  if (!slicePlan.length) {
    throw new Error("empty-slice-plan");
  }

  const OfflineAudioContextConstructor =
    window.OfflineAudioContext || window.webkitOfflineAudioContext;

  if (!OfflineAudioContextConstructor) {
    throw new Error("offline-unsupported");
  }

  const offlineContext = new OfflineAudioContextConstructor(
    1,
    Math.ceil(totalDuration * sourceBuffer.sampleRate),
    sourceBuffer.sampleRate,
  );
  const compressor = offlineContext.createDynamicsCompressor();
  compressor.threshold.value = -26;
  compressor.knee.value = 18;
  compressor.ratio.value = 9;
  compressor.attack.value = 0.002;
  compressor.release.value = 0.09;

  const outputGain = offlineContext.createGain();
  outputGain.gain.setValueAtTime(1, 0);
  outputGain.gain.setValueAtTime(1, Math.max(0, totalDuration - 0.18));
  outputGain.gain.linearRampToValueAtTime(0.0001, totalDuration);

  compressor.connect(outputGain);
  outputGain.connect(offlineContext.destination);

  slicePlan.forEach((slicePlanItem) => {
    scheduleCrySlice(offlineContext, compressor, slicePlanItem);
  });

  const finalBuffer = await offlineContext.startRendering();
  const convertedBlob = encodeWavFromAudioBuffer(finalBuffer);
  appState.debugStats.lastConversion = {
    ...debugMeta,
    totalDuration: Number(totalDuration.toFixed(3)),
  };
  updateUserFeaturesDebugPanel();

  return {
    blob: convertedBlob,
    url: URL.createObjectURL(convertedBlob),
  };
}

async function createFallbackConvertedAudioFromBlob(audioBlob) {
  const sourceBuffer = await decodeBlobToAudioBuffer(audioBlob);
  const processedSamples = createPitchShiftedMonoSamples(sourceBuffer, 1.42);
  applyBitcrusher(processedSamples, 4, 4);
  applyShortDelay(processedSamples, sourceBuffer.sampleRate);
  applyEnvelope(processedSamples, sourceBuffer.sampleRate);
  normalizeSamplePeak(processedSamples, 0.82);

  const durationSeconds = processedSamples.length / sourceBuffer.sampleRate;
  const OfflineAudioContextConstructor =
    window.OfflineAudioContext || window.webkitOfflineAudioContext;

  if (!OfflineAudioContextConstructor) {
    throw new Error("offline-unsupported");
  }

  const offlineContext = new OfflineAudioContextConstructor(
    1,
    processedSamples.length,
    sourceBuffer.sampleRate,
  );
  const renderedBuffer = createAudioBufferFromSamples(
    offlineContext,
    processedSamples,
    sourceBuffer.sampleRate,
  );

  const sourceNode = offlineContext.createBufferSource();
  sourceNode.buffer = renderedBuffer;
  const highPassFilter = offlineContext.createBiquadFilter();
  highPassFilter.type = "highpass";
  highPassFilter.frequency.value = 650;
  const lowPassFilter = offlineContext.createBiquadFilter();
  lowPassFilter.type = "lowpass";
  lowPassFilter.frequency.value = 2200;
  lowPassFilter.Q.value = 1.1;
  const peakingFilter = offlineContext.createBiquadFilter();
  peakingFilter.type = "peaking";
  peakingFilter.frequency.value = 1450;
  peakingFilter.Q.value = 1.4;
  peakingFilter.gain.value = 5;
  const compressor = offlineContext.createDynamicsCompressor();
  compressor.threshold.value = -30;
  compressor.knee.value = 18;
  compressor.ratio.value = 10;
  compressor.attack.value = 0.002;
  compressor.release.value = 0.06;
  const outputGain = offlineContext.createGain();
  outputGain.gain.value = 0.88;

  sourceNode.connect(highPassFilter);
  highPassFilter.connect(lowPassFilter);
  lowPassFilter.connect(peakingFilter);
  peakingFilter.connect(compressor);
  compressor.connect(outputGain);
  outputGain.connect(offlineContext.destination);

  sourceNode.start(0, 0, durationSeconds);
  const finalBuffer = await offlineContext.startRendering();
  const convertedBlob = encodeWavFromAudioBuffer(finalBuffer);
  appState.debugStats.lastConversion = {
    style: "fallback",
    durationMultiplier: 1,
    sliceCount: 1,
    toneCounts: { bright: 0, growl: 1, glitch: 0 },
    targetSliceCount: 1,
    minDuration: Number(durationSeconds.toFixed(3)),
    maxDuration: Number(durationSeconds.toFixed(3)),
    totalDuration: Number(durationSeconds.toFixed(3)),
  };
  updateUserFeaturesDebugPanel();

  return {
    blob: convertedBlob,
    url: URL.createObjectURL(convertedBlob),
  };
}

async function createConvertedAudioFromBlob(audioBlob) {
  try {
    return await createAdvancedConvertedAudioFromBlob(audioBlob);
  } catch (error) {
    return createFallbackConvertedAudioFromBlob(audioBlob);
  }
}

async function extractUserFeaturesFromBlob(audioBlob) {
  if (!audioBlob) {
    throw new Error("missing-audio");
  }

  const audioBuffer = await decodeBlobToAudioBuffer(audioBlob);
  return computeUserFeaturesFromAudioBuffer(audioBuffer);
}

async function extractBestUserFeatures() {
  if (!appState.originalAudioBlob) {
    throw new Error("missing-audio");
  }

  const originalFeatures = await extractUserFeaturesFromBlob(appState.originalAudioBlob);

  if (convertedAudioRenderPromise) {
    try {
      await convertedAudioRenderPromise;
    } catch (error) {
      return {
        ...originalFeatures,
        analysisSource: "original-fallback",
      };
    }
  }

  if (!appState.convertedAudioBlob) {
    return {
      ...originalFeatures,
      analysisSource: "original-only",
    };
  }

  try {
    const convertedFeatures = await extractUserFeaturesFromBlob(appState.convertedAudioBlob);
    return {
      ...blendFeatureSets(convertedFeatures, originalFeatures, 0.78),
      analysisSource: "converted-blend",
    };
  } catch (error) {
    return {
      ...originalFeatures,
      analysisSource: "original-fallback",
    };
  }
}

function showScreen(screenName) {
  if (!screenElements[screenName]) {
    console.warn(`Unknown screen: ${screenName}`);
    return;
  }

  stopAllAudioPlayback();

  screenNames.forEach((name) => {
    const element = screenElements[name];
    const isActive = name === screenName;

    element.hidden = !isActive;
    element.classList.toggle("is-active", isActive);
  });

  if (screenName !== "record") {
    resetRecordScreen();
  }

  if (screenName !== "analyzing") {
    resetAnalyzingScreen();
  }

  if (screenName === "analyzing") {
    startAnalyzingSequence();
  }

  if (screenName === "result") {
    ensureResultScreenData();
  }
}

function bindScreenTriggers() {
  document.querySelectorAll("[data-screen-target]").forEach((button) => {
    button.addEventListener("click", () => {
      showScreen(button.dataset.screenTarget);
    });
  });
}

function drawLiveRecordWaveform() {
  if (!waveformCanvas || !recordAnalyserNode || !recordTimeDomainData) {
    return;
  }

  const context = waveformCanvas.getContext("2d");

  if (!context) {
    return;
  }

  const { width, height } = waveformCanvas;
  context.clearRect(0, 0, width, height);
  recordAnalyserNode.getByteTimeDomainData(recordTimeDomainData);

  context.fillStyle = "rgba(15, 45, 52, 0.3)";
  context.fillRect(0, 0, width, height);

  context.strokeStyle = "rgba(23, 34, 79, 0.08)";
  context.lineWidth = 1;

  for (let y = 10; y < height; y += 16) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }

  let peakAmplitude = 0;
  const sliceWidth = width / (recordTimeDomainData.length - 1);

  context.strokeStyle = "#17224f";
  context.lineWidth = 2.5;
  context.beginPath();

  recordTimeDomainData.forEach((value, index) => {
    const normalizedValue = (value - 128) / 128;
    const amplitude = Math.abs(normalizedValue);
    peakAmplitude = Math.max(peakAmplitude, amplitude);
    const x = index * sliceWidth;
    const y = height / 2 + normalizedValue * (height * 0.28);

    if (index === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  });

  context.stroke();

  context.strokeStyle = "rgba(255, 255, 255, 0.12)";
  context.lineWidth = 5;
  context.stroke();

  if (recordMonitorScreen) {
    recordMonitorScreen.style.setProperty(
      "--record-reactivity",
      Math.min(1, peakAmplitude * 2.4).toFixed(3),
    );
  }

  waveformFrameId = window.requestAnimationFrame(drawLiveRecordWaveform);
}

async function requestMicrophoneAccess() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error("unsupported");
  }

  const audioConstraints = [
    {
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    },
    { audio: true },
  ];

  let lastError = null;

  for (const constraints of audioConstraints) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (error) {
      lastError = error;

      if (
        error?.name === "NotAllowedError" ||
        error?.name === "SecurityError" ||
        error?.name === "NotFoundError"
      ) {
        throw error;
      }
    }
  }

  throw lastError || new Error("microphone-unavailable");
}

async function setupRecordAudioGraph() {
  if (!mediaStream) {
    return;
  }

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;

  if (!AudioContextConstructor) {
    return;
  }

  recordAudioContext = new AudioContextConstructor();
  if (recordAudioContext.state === "suspended") {
    try {
      await recordAudioContext.resume();
    } catch (error) {
      await teardownRecordAudioGraph();
      throw error;
    }
  }

  recordSourceNode = recordAudioContext.createMediaStreamSource(mediaStream);
  recordAnalyserNode = recordAudioContext.createAnalyser();
  recordAnalyserNode.fftSize = 1024;
  recordAnalyserNode.smoothingTimeConstant = 0.72;
  recordSourceNode.connect(recordAnalyserNode);
  recordTimeDomainData = new Uint8Array(recordAnalyserNode.fftSize);
}

function startMediaRecording() {
  if (!mediaStream || !recordMonitorScreen || !countdownDisplay || !startRecordingButton) {
    return;
  }

  const mimeType = getSupportedMimeType();
  mediaRecorderChunks = [];
  shouldProcessRecordingResult = true;
  try {
    mediaRecorder = mimeType
      ? new MediaRecorder(mediaStream, { mimeType })
      : new MediaRecorder(mediaStream);
  } catch (error) {
    isRecordingSequenceActive = false;
    startRecordingButton.disabled = false;
    startRecordingButton.textContent = "녹음 시작";
    stopMediaStreamTracks();
    setRecordError(uiMessages.mediaRecorderUnsupported);
    return;
  }
  const activeRecorder = mediaRecorder;

  activeRecorder.addEventListener("dataavailable", (event) => {
    if (event.data && event.data.size > 0) {
      mediaRecorderChunks.push(event.data);
    }
  });

  activeRecorder.addEventListener("stop", () => {
    if (!shouldProcessRecordingResult) {
      mediaRecorderChunks = [];
      return;
    }

    shouldProcessRecordingResult = false;
    const blobType = activeRecorder.mimeType || mimeType || "audio/webm";
    appState.originalAudioBlob = new Blob(mediaRecorderChunks, { type: blobType });
    revokeOriginalAudioUrl();
    appState.originalAudioUrl = URL.createObjectURL(appState.originalAudioBlob);
    appState.convertedAudioBlob = null;
    revokeConvertedAudioUrl();
    updateConvertedAudioPlaybackState();
    updateOriginalAudioPlaybackState();
    convertedAudioRenderPromise = createConvertedAudioFromBlob(appState.originalAudioBlob)
      .then(({ blob, url }) => {
        appState.convertedAudioBlob = blob;
        revokeConvertedAudioUrl();
        appState.convertedAudioUrl = url;
        updateConvertedAudioPlaybackState();
        return { blob, url };
      })
      .catch(() => {
        appState.convertedAudioBlob = null;
        revokeConvertedAudioUrl();
        updateConvertedAudioPlaybackState();
        throw new Error("converted-audio-failed");
      });
    stopMediaStreamTracks();
    setRecordStatus("녹음이 끝났습니다. 울음소리를 분석하고 있어요.");
    resetRecordScreen();
    showScreen("analyzing");
  });

  countdownDisplay.textContent = "REC";
  startRecordingButton.textContent = "녹음 중...";
  recordMonitorScreen.classList.add("is-recording");
  setRecordStatus("지금부터 3초 동안 울어주세요.");
  clearWaveformAnimation();
  drawLiveRecordWaveform();

  mediaRecorder.start();
  recordingStopTimeoutId = window.setTimeout(() => {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
    }
  }, 3000);
}

function runRecordingCountdown() {
  if (!countdownDisplay || !startRecordingButton) {
    return;
  }

  const countdownSteps = ["3", "2", "1"];
  let stepIndex = 0;
  startRecordingButton.disabled = true;
  startRecordingButton.textContent = "준비 중...";
  setRecordStatus("마이크 허용 완료. 카운트다운 후 녹음을 시작합니다.");

  const advanceCountdown = () => {
    countdownDisplay.textContent = countdownSteps[stepIndex];

    if (stepIndex === countdownSteps.length - 1) {
      countdownTimeoutId = window.setTimeout(() => {
        startMediaRecording();
      }, 850);
      return;
    }

    stepIndex += 1;
    countdownTimeoutId = window.setTimeout(advanceCountdown, 850);
  };

  advanceCountdown();
}

async function startRecordingSequence() {
  if (
    isRecordingSequenceActive ||
    !countdownDisplay ||
    !startRecordingButton ||
    !recordMonitorScreen
  ) {
    return;
  }

  isRecordingSequenceActive = true;
  stopAllAudioPlayback();
  appState.debugStats.lastConversion = null;
  appState.userFeatures = null;
  appState.topMatches = null;
  appState.finalTypes = null;
  appState.convertedAudioBlob = null;
  revokeConvertedAudioUrl();
  updateConvertedAudioPlaybackState();
  updateUserFeaturesDebugPanel();
  convertedAudioRenderPromise = null;
  setRecordStatus("마이크 권한을 요청하고 있어요.");

  if (typeof MediaRecorder === "undefined") {
    isRecordingSequenceActive = false;
    setRecordError(uiMessages.mediaRecorderUnsupported);
    return;
  }

  try {
    mediaStream = await requestMicrophoneAccess();
    try {
      await setupRecordAudioGraph();
    } catch (graphError) {
      console.debug("[poke-cry-analyzer] recordAudioGraphUnavailable", graphError);
      showToast(uiMessages.waveformMonitorUnavailable, {
        tone: "info",
        title: "LAB NOTE",
        duration: 2600,
      });
    }
    runRecordingCountdown();
  } catch (error) {
    isRecordingSequenceActive = false;
    startRecordingButton.disabled = false;
    startRecordingButton.textContent = "녹음 시작";
    stopMediaStreamTracks();
    void teardownRecordAudioGraph();
    resetRecordVisualState();

    if (error && (error.name === "NotAllowedError" || error.name === "SecurityError")) {
      setRecordError(uiMessages.microphonePermission);
      return;
    }

    if (error && error.message === "unsupported") {
      setRecordError(uiMessages.mediaRecorderUnsupported);
      return;
    }

    setRecordError(uiMessages.microphoneStartFailed);
  }
}

function bindRecordScreen() {
  if (startRecordingButton) {
    startRecordingButton.addEventListener("click", startRecordingSequence);
  }
}

function spawnScannerTargets() {
  if (!analyzingScannerTargets) {
    return;
  }

  analyzingScannerTargets.innerHTML = "";
  const targetCount = Math.floor(Math.random() * 5);

  for (let index = 0; index < targetCount; index += 1) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random()) * 46;
    const x = 50 + Math.cos(angle) * radius;
    const y = 50 + Math.sin(angle) * radius;

    const dot = document.createElement("span");
    dot.className = "analyzing-target-dot";
    dot.style.left = `${x}%`;
    dot.style.top = `${y}%`;
    dot.style.animationDelay = `${Math.random() * 0.22}s`;
    analyzingScannerTargets.appendChild(dot);
  }
}

function startAnalyzingSequence() {
  if (!analyzingStepText || !analyzingProgressBar) {
    return;
  }

  resetAnalyzingScreen();
  const currentRunId = analyzingRunId;
  const analyzingStepDelay = 1050;
  const analyzingResultDelay = 950;
  const featureExtractionPromise = extractBestUserFeatures()
    .then((features) => {
      appState.userFeatures = features;
      updateUserFeaturesDebugPanel();
      return calculateTopMatches(features)
        .then((topMatches) => {
          appState.topMatches = topMatches;
          appState.finalTypes = deriveFinalTypesFromMatches(topMatches);
          recordDebugAnalysisStats(topMatches, appState.finalTypes);
          updateUserFeaturesDebugPanel();
          return features;
        })
        .catch(() => {
          appState.topMatches = fallbackTopMatches;
          appState.finalTypes = deriveFinalTypesFromMatches(fallbackTopMatches);
          recordDebugAnalysisStats(fallbackTopMatches, appState.finalTypes);
          updateUserFeaturesDebugPanel();
          showToast(uiMessages.analysisFallback, {
            tone: "info",
            title: "FALLBACK RESULT",
            duration: 3200,
          });
          return features;
        });
    })
    .catch((error) => {
      if (error.message === "too-quiet") {
        throw error;
      }

      if (
        error.message === "audio-decode-failed" ||
        error.message === "decode-unsupported"
      ) {
        throw error;
      }

      throw new Error("feature-extraction-failed");
    });

  spawnScannerTargets();
  scannerTargetIntervalId = window.setInterval(spawnScannerTargets, 900);

  analyzingSteps.forEach((step, index) => {
    const timeoutId = window.setTimeout(() => {
      analyzingStepText.textContent = step;
      analyzingProgressBar.style.width = `${((index + 1) / analyzingSteps.length) * 100}%`;

      if (index === analyzingSteps.length - 1) {
        const resultTimeoutId = window.setTimeout(() => {
          featureExtractionPromise
            .then(() => {
              if (currentRunId !== analyzingRunId) {
                return;
              }

              showScreen("result");
            })
            .catch((error) => {
              if (currentRunId !== analyzingRunId) {
                return;
              }

              appState.userFeatures = null;
              appState.finalTypes = null;
              updateUserFeaturesDebugPanel();
              showScreen("record");

              if (error.message === "too-quiet") {
                setRecordError(uiMessages.quietAudio);
                return;
              }

              setRecordError(
                error.message === "feature-extraction-failed"
                  ? uiMessages.featureExtractionFailed
                  : uiMessages.audioDecodeFailed,
              );
            });
        }, analyzingResultDelay);
        analyzingTimeoutIds.push(resultTimeoutId);
      }
    }, index * analyzingStepDelay);

    analyzingTimeoutIds.push(timeoutId);
  });
}

function playOriginalAudio() {
  if (!appState.originalAudioBlob || !appState.originalAudioUrl || !playOriginalAudioButton) {
    return;
  }

  if (!originalAudioElement) {
    originalAudioElement = new Audio();
    originalAudioElement.addEventListener("ended", () => {
      setAudioButtonPlayingState(
        playOriginalAudioButton,
        false,
        "내 원본 듣기",
        "재생 중...",
      );
    });
    originalAudioElement.addEventListener("pause", () => {
      setAudioButtonPlayingState(
        playOriginalAudioButton,
        false,
        "내 원본 듣기",
        "재생 중...",
      );
    });
    originalAudioElement.addEventListener("error", () => {
      setAudioButtonPlayingState(playOriginalAudioButton, false, "내 원본 듣기", "재생 중...");
      showError(uiMessages.originalPlaybackFailed, {
        title: "PLAYBACK FAIL",
      });
    });
  }

  if (!originalAudioElement.paused) {
    stopAudioPlayback(
      originalAudioElement,
      playOriginalAudioButton,
      "내 원본 듣기",
      "재생 중...",
    );
    return;
  }

  stopAllAudioPlayback();
  originalAudioElement.src = appState.originalAudioUrl;
  setAudioButtonPlayingState(playOriginalAudioButton, true, "내 원본 듣기", "재생 중...");
  originalAudioElement.play().catch((error) => {
    setAudioButtonPlayingState(playOriginalAudioButton, false, "내 원본 듣기", "재생 중...");
    showError(
      isPlaybackRestrictionError(error)
        ? uiMessages.safariAudioRestriction
        : uiMessages.originalPlaybackFailed,
      {
        title: isPlaybackRestrictionError(error) ? "TAP REQUIRED" : "PLAYBACK FAIL",
      },
    );
  });
}

function playConvertedAudio() {
  if (
    !appState.convertedAudioBlob ||
    !appState.convertedAudioUrl ||
    !playConvertedAudioButton
  ) {
    return;
  }

  if (!convertedAudioElement) {
    convertedAudioElement = new Audio();
    convertedAudioElement.addEventListener("ended", () => {
      setAudioButtonPlayingState(
        playConvertedAudioButton,
        false,
        "변환된 울음소리 듣기",
        "변환 재생 중...",
      );
    });
    convertedAudioElement.addEventListener("pause", () => {
      setAudioButtonPlayingState(
        playConvertedAudioButton,
        false,
        "변환된 울음소리 듣기",
        "변환 재생 중...",
      );
    });
    convertedAudioElement.addEventListener("error", () => {
      setAudioButtonPlayingState(
        playConvertedAudioButton,
        false,
        "변환된 울음소리 듣기",
        "변환 재생 중...",
      );
      showError(uiMessages.convertedPlaybackFailed, {
        title: "PLAYBACK FAIL",
      });
    });
  }

  if (!convertedAudioElement.paused) {
    stopAudioPlayback(
      convertedAudioElement,
      playConvertedAudioButton,
      "변환된 울음소리 듣기",
      "변환 재생 중...",
    );
    return;
  }

  stopAllAudioPlayback();
  convertedAudioElement.src = appState.convertedAudioUrl;
  setAudioButtonPlayingState(
    playConvertedAudioButton,
    true,
    "변환된 울음소리 듣기",
    "변환 재생 중...",
  );
  convertedAudioElement.play().catch((error) => {
    setAudioButtonPlayingState(
      playConvertedAudioButton,
      false,
      "변환된 울음소리 듣기",
      "변환 재생 중...",
    );
    showError(
      isPlaybackRestrictionError(error)
        ? uiMessages.safariAudioRestriction
        : uiMessages.convertedPlaybackFailed,
      {
        title: isPlaybackRestrictionError(error) ? "TAP REQUIRED" : "PLAYBACK FAIL",
      },
    );
  });
}

function getTopMatchByIndex(index) {
  if (!Array.isArray(appState.topMatches) || !appState.topMatches[index]) {
    return fallbackTopMatches[index] || null;
  }

  return appState.topMatches[index];
}

function playPokemonCry(matchIndex = 0, triggerButton = playTopMatchCryButton) {
  const match = getTopMatchByIndex(matchIndex);

  if (!match?.id || !triggerButton) {
    return;
  }

  if (!pokemonCryAudioElement) {
    pokemonCryAudioElement = new Audio();
    pokemonCryAudioElement.addEventListener("ended", resetPokemonCryButtons);
    pokemonCryAudioElement.addEventListener("pause", resetPokemonCryButtons);
    pokemonCryAudioElement.addEventListener("error", () => {
      resetPokemonCryButtons();
      showError(uiMessages.cryPlaybackFailed, {
        title: "CRY LOAD FAIL",
      });
    });
  }

  const cryUrl = match.cry || getPokemonCryUrl(match.id);
  const idleLabel =
    triggerButton === playTopMatchCryButton ? "실제 울음소리 듣기" : "울음소리";
  const activeLabel =
    triggerButton === playTopMatchCryButton ? "실제 울음소리 재생 중..." : "재생 중...";

  if (!pokemonCryAudioElement.paused && pokemonCryAudioElement.src === cryUrl) {
    stopAudioPlayback(pokemonCryAudioElement, triggerButton, idleLabel, activeLabel);
    resetPokemonCryButtons();
    return;
  }

  stopAllAudioPlayback();
  pokemonCryAudioElement.src = cryUrl;

  if (matchIndex === 0) {
    setAudioButtonPlayingState(
      playTopMatchCryButton,
      true,
      "실제 울음소리 듣기",
      "실제 울음소리 재생 중...",
    );
    setAudioButtonPlayingState(playMatch1CryButton, true, "울음소리", "재생 중...");
  } else if (matchIndex === 1) {
    setAudioButtonPlayingState(playMatch2CryButton, true, "울음소리", "재생 중...");
  }

  if (triggerButton !== playTopMatchCryButton) {
    setAudioButtonPlayingState(triggerButton, true, idleLabel, activeLabel);
  }

  pokemonCryAudioElement.play().catch((error) => {
    resetPokemonCryButtons();
    showError(
      isPlaybackRestrictionError(error)
        ? uiMessages.safariAudioRestriction
        : uiMessages.cryPlaybackFailed,
      {
        title: isPlaybackRestrictionError(error) ? "TAP REQUIRED" : "CRY LOAD FAIL",
      },
    );
  });
}

function drawRoundedRect(context, x, y, width, height, radius, fillStyle, strokeStyle) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
  context.fillStyle = fillStyle;
  context.fill();

  if (strokeStyle) {
    context.strokeStyle = strokeStyle;
    context.lineWidth = 6;
    context.stroke();
  }
}

function drawTextBlock(context, text, x, y, maxWidth, lineHeight, color) {
  const words = text.split(" ");
  let line = "";
  let cursorY = y;

  context.fillStyle = color;

  words.forEach((word) => {
    const testLine = line ? `${line} ${word}` : word;
    const metrics = context.measureText(testLine);

    if (metrics.width > maxWidth && line) {
      context.fillText(line, x, cursorY);
      line = word;
      cursorY += lineHeight;
    } else {
      line = testLine;
    }
  });

  if (line) {
    context.fillText(line, x, cursorY);
    cursorY += lineHeight;
  }

  return cursorY;
}

function getTypeTheme(typeName) {
  return (
    typeThemeMap[typeName] || {
      bg: "#efe3db",
      color: "#2a1851",
      border: "#5e4a88",
    }
  );
}

function drawTypePill(context, label, x, y, typeName, minWidth = 180) {
  const theme = getTypeTheme(typeName);
  context.font = '700 34px "NeoDGM", sans-serif';
  const textWidth = context.measureText(label).width;
  const width = Math.max(minWidth, textWidth + 64);
  drawRoundedRect(context, x, y, width, 78, 38, theme.bg, theme.border);
  context.fillStyle = theme.color;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label, x + width / 2, y + 42);
  return width;
}

async function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
        return;
      }

      reject(new Error("canvas-export-failed"));
    }, "image/png");
  });
}

function triggerCanvasDataUrlDownload(canvas, fileName = "poke-cry-result.png") {
  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

async function triggerResultImageDownload(blob) {
  const fileName = "poke-cry-result.png";
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();

  try {
    const file = new File([blob], fileName, { type: "image/png" });

    if (
      navigator.share &&
      navigator.canShare &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        files: [file],
        title: "poke-cry-result",
        text: "야생의 나 분석 결과",
      });
    }
  } catch (error) {
    // Download was already attempted first; ignore share fallback errors.
  } finally {
    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 1000);
  }
}

async function saveResultImage() {
  if (!saveResultImageButton) {
    return;
  }

  const previousLabel = saveResultImageButton.textContent;
  saveResultImageButton.disabled = true;
  saveResultImageButton.textContent = "이미지 저장 중...";
  let canvas = null;

  try {
    const payload = buildCurrentResultPayload();
    const [match1, match2] = payload.topMatches;
    const [primaryType, secondaryType] = payload.finalTypes;
    canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("canvas-context-unavailable");
    }

    context.fillStyle = "#13163d";
    context.fillRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < canvas.height; y += 8) {
      context.fillStyle = y % 16 === 0 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)";
      context.fillRect(0, y, canvas.width, 2);
    }

    drawRoundedRect(context, 54, 54, 972, 1242, 28, "#f45d48", "#7e2b34");
    drawRoundedRect(context, 90, 92, 900, 370, 24, "#f45d48", "#2a1851");
    drawRoundedRect(context, 90, 500, 900, 320, 24, "#39d7cf", "#2a1851");
    drawRoundedRect(context, 90, 852, 900, 320, 24, "#39d7cf", "#2a1851");

    context.fillStyle = "#39d7cf";
    context.font = '52px "VT323", monospace';
    context.textAlign = "center";
    context.textBaseline = "alphabetic";
    context.fillText("WILD SELF ANALYSIS", 540, 150);

    context.fillStyle = "#fff4ef";
    context.font = '700 80px "NeoDGM", sans-serif';
    context.fillText("야생의 나 분석 결과", 540, 248);

    context.font = '700 42px "NeoDGM", sans-serif';
    const primaryLabel = typeToKo(primaryType);
    const secondaryLabel = secondaryType ? typeToKo(secondaryType) : "";
    let pillX = 210;
    const pillY = 310;
    const primaryWidth = drawTypePill(context, primaryLabel, pillX, pillY, primaryType, 240);
    pillX += primaryWidth + 34;

    if (secondaryType) {
      context.fillStyle = "#2a1851";
      context.font = '54px "VT323", monospace';
      context.fillText("/", pillX + 14, pillY + 52);
      pillX += 42;
      drawTypePill(context, secondaryLabel, pillX, pillY, secondaryType, 240);
    }

    context.fillStyle = "#fff4ef";
    context.font = '700 56px "NeoDGM", sans-serif';
    context.fillText(payload.typeTitle, 540, 430);

    const drawMatchSummary = (match, cardY, rankLabel) => {
      context.fillStyle = "#1b2144";
      context.font = '46px "VT323", monospace';
      context.textAlign = "left";
      context.fillText(rankLabel, 132, cardY + 70);

      context.fillStyle = "#111111";
      context.font = '700 72px "NeoDGM", sans-serif';
      context.fillText(match.nameKo || match.name, 132, cardY + 158);

      context.fillStyle = "rgba(17,17,17,0.74)";
      context.font = '44px "VT323", monospace';
      context.textAlign = "right";
      context.fillText(formatPokemonNumber(match.id), 930, cardY + 156);

      context.textAlign = "left";
      context.fillStyle = "#111111";
      context.font = '700 46px "NeoDGM", sans-serif';
      context.fillText(`유사도 ${match.similarity}%`, 132, cardY + 228);

      context.fillStyle = "#1b2144";
      context.font = '34px "NeoDGM", sans-serif';
      const fullTypes = (match.types || []).map((typeName) => typeToKo(typeName)).join(" / ");
      context.fillText(`타입: ${fullTypes}`, 132, cardY + 282);
    };

    drawMatchSummary(match1, 500, "TOP 1 MATCH");
    drawMatchSummary(match2, 852, "TOP 2 MATCH");

    context.fillStyle = "#fff4ef";
    context.font = '32px "NeoDGM", sans-serif';
    context.textAlign = "left";
    context.fillText("분석 기준: 1~6세대 포켓몬 울음소리 기준", 108, 1225);

    context.font = '26px "NeoDGM", sans-serif';
    drawTextBlock(
      context,
      "비공식 팬메이드 프로젝트 · Pokemon 관련 권리는 Nintendo / Creatures / GAME FREAK / The Pokemon Company에 귀속됩니다.",
      108,
      1272,
      864,
      34,
      "rgba(255,244,239,0.82)",
    );

    const blob = await canvasToBlob(canvas);
    await triggerResultImageDownload(blob);
  } catch (error) {
    try {
      if (canvas) {
        triggerCanvasDataUrlDownload(canvas);
        showToast("기본 저장 장치가 삐끗해서 비상 저장 방식으로 다시 시도했습니다.", {
          tone: "info",
          title: "SAVE FALLBACK",
          duration: 3200,
        });
      } else {
        throw error;
      }
    } catch (fallbackError) {
      showError(uiMessages.resultSaveFailed, {
        title: "SAVE FAIL",
      });
    }
  } finally {
    saveResultImageButton.disabled = false;
    saveResultImageButton.textContent = previousLabel || "결과 이미지 저장";
  }
}

function bindResultScreen() {
  if (playOriginalAudioButton) {
    playOriginalAudioButton.addEventListener("click", playOriginalAudio);
  }
  if (playConvertedAudioButton) {
    playConvertedAudioButton.addEventListener("click", playConvertedAudio);
  }
  if (playTopMatchCryButton) {
    playTopMatchCryButton.addEventListener("click", () => {
      playPokemonCry(0, playTopMatchCryButton);
    });
  }
  if (playMatch1CryButton) {
    playMatch1CryButton.addEventListener("click", () => {
      playPokemonCry(0, playMatch1CryButton);
    });
  }
  if (playMatch2CryButton) {
    playMatch2CryButton.addEventListener("click", () => {
      playPokemonCry(1, playMatch2CryButton);
    });
  }
  if (saveResultImageButton) {
    saveResultImageButton.addEventListener("click", saveResultImage);
  }
  updateOriginalAudioPlaybackState();
  updateConvertedAudioPlaybackState();
  updateUserFeaturesDebugPanel();
}

bindScreenTriggers();
bindRecordScreen();
bindResultScreen();
drawIdleWaveform();
showScreen("fanNotice");

loadTypeNames()
  .then((typeNames) => {
    typeNameMap = {
      ...fallbackTypeNames,
      ...typeNames,
    };

    if (!screenElements.result.hidden) {
      ensureResultScreenData();
    }
  })
  .catch(() => {});

loadTypeTitles()
  .then((typeTitles) => {
    typeTitleMap = typeTitles || {};

    if (!screenElements.result.hidden) {
      ensureResultScreenData();
    }
  })
  .catch(() => {});

void preloadPokemonData();

window.showScreen = showScreen;
window.appState = appState;
