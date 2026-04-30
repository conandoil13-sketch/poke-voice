import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const START_ID = 1;
const END_ID = 649;
const CONCURRENCY = 8;
const OUTPUT_PATH = "data/pokemonMeta.json";
const SKIPPED_PATH = "data/pokemonMeta.skipped.json";
const POKEMON_API_BASE = "https://pokeapi.co/api/v2/pokemon";
const POKEMON_SPECIES_API_BASE = "https://pokeapi.co/api/v2/pokemon-species";
const CRY_URL_BASE =
  "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

function getGenerationFromId(id) {
  if (id >= 1 && id <= 151) return 1;
  if (id >= 152 && id <= 251) return 2;
  if (id >= 252 && id <= 386) return 3;
  if (id >= 387 && id <= 493) return 4;
  return 5;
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

async function main() {
  if (typeof fetch !== "function") {
    throw new Error("This script requires Node.js 18 or newer with global fetch support.");
  }

  const ids = Array.from({ length: END_ID - START_ID + 1 }, (_, index) => START_ID + index);
  const metaById = {};
  const skipped = [];
  let completed = 0;

  console.log(`Building Pokemon meta ${START_ID}..${END_ID} with concurrency ${CONCURRENCY}`);

  await runWithConcurrency(ids, CONCURRENCY, async (id, index) => {
    try {
      const meta = await fetchPokemonMeta(id);
      metaById[String(id)] = meta;
      completed += 1;
      console.log(`[${index + 1}/${ids.length}] fetched #${id} ${meta.name}`);
      return meta;
    } catch (error) {
      skipped.push(id);
      completed += 1;
      console.warn(`[${index + 1}/${ids.length}] skipped #${id}: ${error.message}`);
      return null;
    } finally {
      if (completed === ids.length || completed % 25 === 0) {
        console.log(`Progress: ${completed}/${ids.length} processed, skipped ${skipped.length}`);
      }
    }
  });

  const sortedMeta = Object.fromEntries(
    Object.entries(metaById).sort((a, b) => Number(a[0]) - Number(b[0])),
  );

  await fs.writeFile(
    path.join(projectRoot, OUTPUT_PATH),
    `${JSON.stringify(sortedMeta, null, 2)}\n`,
    "utf8",
  );
  await fs.writeFile(
    path.join(projectRoot, SKIPPED_PATH),
    `${JSON.stringify(skipped, null, 2)}\n`,
    "utf8",
  );

  console.log("");
  console.log(`Saved ${Object.keys(sortedMeta).length} meta rows to ${OUTPUT_PATH}`);
  console.log(`Saved ${skipped.length} skipped ids to ${SKIPPED_PATH}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
