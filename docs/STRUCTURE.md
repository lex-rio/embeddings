# Project Structure

```
embeddings/
├── src/
│   ├── cli.ts              # Entry point — Commander CLI with add/search/list commands
│   ├── embeddings.ts       # Embedding generation + resource stats collection
│   └── db.ts               # PostgreSQL connection pool, pgvector operations
├── docs/
│   ├── ARCHITECTURE.md     # Data flow, model details, DB schema, metrics
│   ├── STRUCTURE.md        # This file — project layout and module docs
│   ├── USECASES.md         # Runnable use case examples
│   └── MAINTENANCE.md      # Documentation update checklist
├── docker-compose.yml      # PostgreSQL + pgvector container
├── .env.example            # Environment variable template
├── .env                    # Local environment (not in git)
├── package.json            # Dependencies and npm scripts
├── tsconfig.json           # TypeScript config (type-checking only, no compilation)
└── README.md               # Quick start and usage guide
```

## Modules

### `src/cli.ts`

- Application entry point, parses arguments via `commander`
- Six commands: `add`, `search`, `list`, `delete`, `inspect`, `reindex`
- Wraps each command in try/catch/finally, always closes DB connection
- Formats and prints embedding stats after `add` and `search`

### `src/embeddings.ts`

- **Exports**: `generateEmbedding()`, `formatStats()`, `EMBEDDING_DIMENSIONS`
- Lazy-loads the ML model — downloaded on first call, cached in memory for subsequent calls
- `generateEmbedding(text)` returns `{ embedding, stats }`:
  - `embedding` — `number[]` vector of size 384
  - `stats` — timing, memory, input/output metadata (see ARCHITECTURE.md)
- `formatStats(stats)` — renders stats as a formatted terminal block

### `src/db.ts`

- **Exports**: `initDb()`, `insertDocument()`, `searchDocuments()`, `listDocuments()`, `getAllDocuments()`, `getDocumentsWithEmbeddings()`, `updateEmbedding()`, `deleteDocument()`, `closeDb()`
- Lazy pool creation — instantiated on first call, reads `DATABASE_URL` from env
- `initDb()` — creates pgvector extension + documents table (idempotent, safe to call repeatedly)
- Vectors are serialized via `pgvector.toSql()` for insert/query parameters

## Design decisions

| Decision | Rationale |
|----------|-----------|
| No dotenv | Node.js 20.6+ supports `--env-file` natively |
| No compilation step | Node.js 22.6+ supports `--experimental-strip-types` |
| Docker for DB | Eliminates pgvector installation differences across OS |
| Lazy model loading | `list` command doesn't load the ML model |
| `toSql()` over `registerTypes()` | Simpler — no need to register types on every pool connection |
| Cosine distance (`<=>`) | Standard metric for normalized embeddings, supported by pgvector index |
