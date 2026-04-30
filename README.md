# poke-cry-analyzer

## Pokemon Meta Build

`scripts/build-pokemon-meta.js` fetches Pokemon metadata for dex numbers `1` through `649`
from PokéAPI and writes the result to:

- `data/pokemonMeta.json`
- `data/pokemonMeta.skipped.json`

It uses `pokemon/{id}` for base metadata and `pokemon-species/{id}` for the Korean display name.

Stored fields:

- `id`
- `name`
- `nameKo`
- `generation`
- `types`
- `image`
- `cry`

## Cry Feature Analysis

`scripts/analyze-cries.js` downloads Pokemon cry OGG files for dex numbers `1` through `649`,
decodes them, extracts normalized audio features, and writes the result to:

- `data/pokemonCryFeatures.json`
- `data/pokemonCryFeatures.skipped.json`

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
