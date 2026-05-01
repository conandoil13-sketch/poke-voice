# poke-cry-analyzer

## Pokemon Meta Build

`scripts/build-pokemon-meta.js` fetches Pokemon metadata for dex numbers `1` through `721`
from PokéAPI and writes the result to:

- `data/pokemonMeta.json`
- `data/pokemonMeta.skipped.json`

It uses `pokemon/{id}` for base metadata and `pokemon-species/{id}` for the Korean display name.
If `data/pokemonMeta.json` already exists, the script fetches only missing IDs in the requested range
and merges them into the existing file.

Stored fields:

- `id`
- `name`
- `nameKo`
- `generation`
- `types`
- `eggGroups`
- `eggGroupSource`
- `image`
- `cry`

## Cry Feature Analysis

`scripts/analyze-cries.js` downloads Pokemon cry OGG files for dex numbers `1` through `721`,
decodes them, extracts normalized audio features, and writes the result to:

- `data/pokemonCryFeatures.json`
- `data/pokemonCryFeatures.raw.json`
- `data/pokemonCryFeatures.stats.json`
- `data/pokemonCryFeatures.skipped.json`

It keeps a raw feature cache so later expansions can analyze only missing IDs and then rebuild the
normalized output from the combined raw dataset.

### Requirements

- Node.js `18+`

### Install

```bash
npm install
```

### Run

```bash
npm run build:pokemon-meta
npm run analyze:cries
```

You can also run the scripts directly:

```bash
node scripts/build-pokemon-meta.js
node scripts/analyze-cries.js
```

### Incremental range example

To append only Kalos dex numbers after an existing cache:

```bash
START_ID=650 END_ID=721 node scripts/build-pokemon-meta.js
START_ID=650 END_ID=721 node scripts/analyze-cries.js
```

The metadata script merges missing IDs into `pokemonMeta.json`.
The cry analysis script stores raw entries in `pokemonCryFeatures.raw.json`, analyzes only missing
IDs, and then rebuilds the normalized `pokemonCryFeatures.json` for the requested full range.

If you are migrating from an older setup that only has `pokemonCryFeatures.json`, run a one-time
bootstrap first:

```bash
START_ID=1 END_ID=721 node scripts/analyze-cries.js
```

### Output format

`data/pokemonCryFeatures.json` is saved as an array:

```json
[
  {
    "id": 25,
    "duration": 0.42,
    "rms": 0.68,
    "peak": 0.91,
    "attack": 0.86,
    "brightness": 0.82,
    "roughness": 0.38,
    "zeroCrossing": 0.74,
    "centroid": 0.79,
    "dynamicRange": 0.66
  }
]
```

If some cries fail to download or decode, their IDs are written to
`data/pokemonCryFeatures.skipped.json` and the script continues.
