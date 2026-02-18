# Documentation Maintenance

Use this checklist after every code change to keep docs in sync.

## Code-to-docs mapping

Each source file has corresponding documentation sections. When you change a file, check the linked sections.

| Source file          | Docs to check                                                    |
|----------------------|------------------------------------------------------------------|
| `src/cli.ts`         | README.md (CLI commands, example output), STRUCTURE.md (cli.ts section) |
| `src/embeddings.ts`  | ARCHITECTURE.md (embedding model, resource tracking), STRUCTURE.md (embeddings.ts section) |
| `src/db.ts`          | ARCHITECTURE.md (database, schema), STRUCTURE.md (db.ts section) |
| `docker-compose.yml` | README.md (db management), ARCHITECTURE.md (database image)      |
| `package.json`       | README.md (quick start, scripts), STRUCTURE.md (design decisions)|
| `tsconfig.json`      | STRUCTURE.md (design decisions)                                  |
| `.env.example`       | README.md (quick start)                                         |

## Post-change checklist

After modifying code, go through the applicable items:

### CLI changes (`src/cli.ts`)
- [ ] Are all commands listed in README.md "CLI commands" section?
- [ ] Does "Example output" in README.md match actual output format?
- [ ] Is the command signature (arguments, options) documented correctly?
- [ ] Are new commands added to STRUCTURE.md cli.ts section?
- [ ] Do USECASES.md examples still use correct command syntax?

### Embedding changes (`src/embeddings.ts`)
- [ ] Is the model name correct in ARCHITECTURE.md?
- [ ] Is the vector dimension (384) still correct everywhere?
- [ ] Are all stats fields documented in ARCHITECTURE.md "Resource tracking" table?
- [ ] Are exports listed correctly in STRUCTURE.md?
- [ ] Does `formatStats()` output match README.md example?

### Database changes (`src/db.ts`)
- [ ] Is the SQL schema in ARCHITECTURE.md up to date?
- [ ] Are all exported functions listed in STRUCTURE.md?
- [ ] If the table structure changed, is `EMBEDDING_DIMENSIONS` still correct?
- [ ] Are new query patterns documented in ARCHITECTURE.md?

### Infrastructure changes
- [ ] Does `docker-compose.yml` image match ARCHITECTURE.md "Database" section?
- [ ] Are all `npm run` scripts documented in README.md?
- [ ] Does `.env.example` match what the code actually reads?
- [ ] Is the Node.js version requirement still correct in README.md?

### Dependency changes (`package.json`)
- [ ] Is the tech stack table in README.md current?
- [ ] Are new dependencies mentioned in ARCHITECTURE.md if architecturally relevant?
- [ ] Is STRUCTURE.md "Design decisions" table still accurate?

### New files
- [ ] Is the file tree in STRUCTURE.md updated?
- [ ] Does the new file have a section in STRUCTURE.md "Modules"?
- [ ] Is this MAINTENANCE.md "Code-to-docs mapping" table updated?
- [ ] If it adds a new CLI command, is there a use case in USECASES.md?

## When to skip

- Typo fixes, comment changes, internal refactors that don't change behavior or public API — no docs update needed.
