import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const START_ID = Number(process.env.START_ID || 1);
const END_ID = Number(process.env.END_ID || 721);
const CONCURRENCY = 8;
const OUTPUT_PATH = "data/pokemonMeta.json";
const SKIPPED_PATH = "data/pokemonMeta.skipped.json";
const POKEMON_API_BASE = "https://pokeapi.co/api/v2/pokemon";
const POKEMON_SPECIES_API_BASE = "https://pokeapi.co/api/v2/pokemon-species";
const CRY_URL_BASE =
  "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest";
const pseudoEggGroupOrder = [
  "monster",
  "field",
  "fairy",
  "dragon",
  "human-like",
  "amorphous",
  "mineral",
  "flying",
  "grass",
  "bug",
  "water1",
  "water2",
  "water3",
];
const pseudoEggGroupCandidatesByType = {
  normal: ["field", "monster", "fairy"],
  fire: ["monster", "dragon", "field"],
  water: ["water1", "water2", "water3"],
  electric: ["field", "fairy", "human-like"],
  grass: ["grass", "monster", "fairy"],
  ice: ["water1", "field", "fairy"],
  fighting: ["human-like", "field", "monster"],
  poison: ["amorphous", "bug", "monster"],
  ground: ["field", "monster", "mineral"],
  flying: ["flying", "dragon", "field"],
  psychic: ["human-like", "amorphous", "fairy"],
  bug: ["bug", "field", "grass"],
  rock: ["mineral", "monster", "field"],
  ghost: ["amorphous", "field", "fairy"],
  dragon: ["dragon", "monster", "flying"],
  dark: ["field", "amorphous", "monster"],
  steel: ["mineral", "field", "human-like"],
  fairy: ["fairy", "field", "human-like"],
};
const eggGroupAliases = {
  plant: "grass",
  humanshape: "human-like",
  indeterminate: "amorphous",
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

function getGenerationFromId(id) {
  if (id >= 1 && id <= 151) return 1;
  if (id >= 152 && id <= 251) return 2;
  if (id >= 252 && id <= 386) return 3;
  if (id >= 387 && id <= 493) return 4;
  if (id >= 494 && id <= 649) return 5;
  return 6;
}

function getCryUrl(id) {
  return `${CRY_URL_BASE}/${id}.ogg`;
}

function getOfficialArtworkUrl(data, id) {
  return (
    data?.sprites?.other?.["official-artwork"]?.front_default ||
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`
  );
}

function getKoreanName(speciesData, fallbackName) {
  const koreanNameEntry = (speciesData?.names || []).find(
    (entry) => entry.language?.name === "ko",
  );

  return koreanNameEntry?.name || fallbackName;
}

function normalizeEggGroupName(groupName) {
  return eggGroupAliases[groupName] || groupName;
}

function getEggGroups(speciesData) {
  return [...(speciesData?.egg_groups || [])]
    .map((entry) => normalizeEggGroupName(entry.name))
    .filter(Boolean);
}

function buildPseudoEggGroupCandidates(types) {
  const candidates = [];

  (types || []).forEach((typeName) => {
    (pseudoEggGroupCandidatesByType[typeName] || []).forEach((groupName) => {
      if (!candidates.includes(groupName)) {
        candidates.push(groupName);
      }
    });
  });

  pseudoEggGroupOrder.forEach((groupName) => {
    if (!candidates.includes(groupName)) {
      candidates.push(groupName);
    }
  });

  return candidates;
}

function chooseBalancedPseudoEggGroup(meta, pseudoCounts) {
  const candidates = buildPseudoEggGroupCandidates(meta.types);

  return candidates
    .map((groupName, index) => ({
      groupName,
      score: (pseudoCounts[groupName] || 0) + index * 0.035 + ((meta.id % 7) * 0.001),
    }))
    .sort((a, b) => a.score - b.score)[0].groupName;
}

function applyPseudoEggGroups(metaById) {
  const counts = {};
  const pseudoCounts = {};
  const sortedEntries = Object.entries(metaById).sort((a, b) => Number(a[0]) - Number(b[0]));

  sortedEntries.forEach(([, meta]) => {
    const realEggGroups = (meta.eggGroups || []).filter((groupName) => groupName !== "no-eggs");

    if (realEggGroups.length) {
      meta.eggGroups = realEggGroups;
      realEggGroups.forEach((groupName) => {
        counts[groupName] = (counts[groupName] || 0) + 1;
      });
      return;
    }

    const pseudoEggGroup = chooseBalancedPseudoEggGroup(meta, pseudoCounts);
    meta.eggGroups = [pseudoEggGroup];
    meta.eggGroupSource = "pseudo";
    pseudoCounts[pseudoEggGroup] = (pseudoCounts[pseudoEggGroup] || 0) + 1;
    counts[pseudoEggGroup] = (counts[pseudoEggGroup] || 0) + 1;
  });

  return Object.fromEntries(sortedEntries);
}

async function fetchPokemonMeta(id) {
  const [pokemonResponse, speciesResponse] = await Promise.all([
    fetch(`${POKEMON_API_BASE}/${id}`),
    fetch(`${POKEMON_SPECIES_API_BASE}/${id}`),
  ]);

  if (!pokemonResponse.ok) {
    throw new Error(`pokemon-http-${pokemonResponse.status}`);
  }

  if (!speciesResponse.ok) {
    throw new Error(`species-http-${speciesResponse.status}`);
  }

  const [data, speciesData] = await Promise.all([
    pokemonResponse.json(),
    speciesResponse.json(),
  ]);
  const types = [...(data.types || [])]
    .sort((a, b) => a.slot - b.slot)
    .map((entry) => entry.type?.name)
    .filter(Boolean);

  return {
    id,
    name: data.name,
    nameKo: getKoreanName(speciesData, data.name),
    generation: getGenerationFromId(id),
    types,
    eggGroups: getEggGroups(speciesData),
    eggGroupSource: "species",
    image: getOfficialArtworkUrl(data, id),
    cry: getCryUrl(id),
  };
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

async function main() {
  if (typeof fetch !== "function") {
    throw new Error("This script requires Node.js 18 or newer with global fetch support.");
  }

  const requestedIds = Array.from(
    { length: END_ID - START_ID + 1 },
    (_, index) => START_ID + index,
  );
  const existingMetaById = await readJsonIfExists(OUTPUT_PATH, {});
  const existingSkipped = await readJsonIfExists(SKIPPED_PATH, []);
  const ids = requestedIds.filter((id) => !existingMetaById[String(id)]);
  const metaById = {
    ...existingMetaById,
  };
  const skippedSet = new Set(existingSkipped);
  let completed = 0;

  console.log(
    `Building Pokemon meta ${START_ID}..${END_ID} with concurrency ${CONCURRENCY} (${ids.length} missing ids)`,
  );

  if (!ids.length) {
    const sortedMeta = applyPseudoEggGroups(metaById);
    await fs.writeFile(
      path.join(projectRoot, OUTPUT_PATH),
      `${JSON.stringify(sortedMeta, null, 2)}\n`,
      "utf8",
    );
    await fs.writeFile(
      path.join(projectRoot, SKIPPED_PATH),
      `${JSON.stringify([...skippedSet].sort((a, b) => a - b), null, 2)}\n`,
      "utf8",
    );

    console.log("No missing ids detected. Existing pokemonMeta.json kept and rebalanced.");
    return;
  }

  await runWithConcurrency(ids, CONCURRENCY, async (id, index) => {
    try {
      const meta = await fetchPokemonMeta(id);
      metaById[String(id)] = meta;
      completed += 1;
      console.log(`[${index + 1}/${ids.length}] fetched #${id} ${meta.name}`);
      return meta;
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

  const sortedMeta = applyPseudoEggGroups(
    Object.fromEntries(
    Object.entries(metaById).sort((a, b) => Number(a[0]) - Number(b[0])),
    ),
  );

  await fs.writeFile(
    path.join(projectRoot, OUTPUT_PATH),
    `${JSON.stringify(sortedMeta, null, 2)}\n`,
    "utf8",
  );
  await fs.writeFile(
    path.join(projectRoot, SKIPPED_PATH),
    `${JSON.stringify([...skippedSet].sort((a, b) => a - b), null, 2)}\n`,
    "utf8",
  );

  console.log("");
  console.log(`Saved ${Object.keys(sortedMeta).length} meta rows to ${OUTPUT_PATH}`);
  console.log(`Saved ${skippedSet.size} skipped ids to ${SKIPPED_PATH}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
