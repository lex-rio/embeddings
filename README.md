# Embeddings Demo

Semantic search demo: turn text into vector embeddings, store them in PostgreSQL with pgvector, and find similar documents by meaning rather than keywords.

## Tech stack

| Layer          | Technology                                                        |
|----------------|-------------------------------------------------------------------|
| Runtime        | Node.js >= 22.6 (native TypeScript via `--experimental-strip-types`) |
| Embeddings     | `@huggingface/transformers` — runs `sentence-transformers/all-MiniLM-L6-v2` locally via ONNX Runtime |
| Vector DB      | PostgreSQL 17 + [pgvector](https://github.com/pgvector/pgvector) extension |
| DB hosting     | Docker (via `pgvector/pgvector:pg17` image)                       |
| CLI framework  | `commander`                                                       |
| Language       | TypeScript (ESM, strict mode)                                     |

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Start the database
npm run db:up

# 3. Create .env
cp .env.example .env

# 4. Use the CLI
npm run cli -- add "TypeScript is a typed superset of JavaScript"
npm run cli -- add "Python is great for data science and machine learning"
npm run cli -- add "PostgreSQL is a powerful relational database"
npm run cli -- add "Rust provides memory safety without garbage collection"

npm run cli -- search "programming language"
npm run cli -- list
```

## CLI commands

```bash
# Add a document (generates embedding and stores it)
npm run cli -- add "your text here"

# Semantic search (finds documents closest in meaning)
npm run cli -- search "your query" --limit 3

# List all stored documents
npm run cli -- list

# Delete a document by id
npm run cli -- delete 3

# Visualize embeddings: vector stats, sparkline, value preview
npm run cli -- inspect
npm run cli -- inspect --id 1

# Regenerate all embeddings (useful after model change)
npm run cli -- reindex
```

You can also run directly via node:

```bash
node --env-file=.env --experimental-strip-types src/cli.ts add "text"
```

## Database management

```bash
npm run db:up      # Start PostgreSQL container
npm run db:down    # Stop container (data preserved)
npm run db:reset   # Stop, delete data, start fresh
```

## Example output

```
Searching: "programming language"

--- Embedding Stats ------------------------------------
  Model:        sentence-transformers/all-MiniLM-L6-v2
  Model load:      2345.67 ms
  Inference:         45.23 ms
  Total:           2390.90 ms
  RSS delta:      +156.30 MB
  Heap delta:      +89.45 MB
  Input:        20 chars, 2 words
  Output:       384 dimensions
--------------------------------------------------------

Results (3):

  #1  [similarity: 0.6234]  TypeScript is a typed superset of JavaScript
  #2  [similarity: 0.5891]  Rust provides memory safety without garbage collection
  #3  [similarity: 0.4567]  Python is great for data science and machine learning
```

## Project docs

- [docs/USECASES.md](docs/USECASES.md) — runnable use cases: semantic vs keyword search, FAQ bot, resource costs, paraphrasing
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — data flow, embedding model, database schema, resource tracking
- [docs/STRUCTURE.md](docs/STRUCTURE.md) — file layout, module responsibilities, design decisions
- [docs/MAINTENANCE.md](docs/MAINTENANCE.md) — documentation update checklist (use after code changes)
