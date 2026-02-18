import { Command } from "commander";
import {
  initDb,
  insertDocument,
  searchDocuments,
  listDocuments,
  getAllDocuments,
  getDocumentsWithEmbeddings,
  updateEmbedding,
  deleteDocument,
  closeDb,
} from "./db.ts";
import { generateEmbedding, formatStats } from "./embeddings.ts";

const program = new Command();

program
  .name("embeddings-demo")
  .description("Semantic search demo with embeddings + pgvector")
  .version("1.0.0");

// --- add -----------------------------------------------------------

program
  .command("add")
  .description("Add a document and generate its embedding")
  .argument("<text>", "Document text content")
  .action(async (text: string) => {
    try {
      await initDb();

      console.log(`\nAdding document: "${truncate(text, 80)}"`);
      const { embedding, stats } = await generateEmbedding(text);
      const id = await insertDocument(text, embedding);

      console.log(`Saved with id: ${id}`);
      console.log(formatStats(stats));
    } catch (err) {
      handleError(err);
    } finally {
      await closeDb();
    }
  });

// --- search --------------------------------------------------------

program
  .command("search")
  .description("Semantic search across stored documents")
  .argument("<query>", "Search query")
  .option("-l, --limit <number>", "Max results", "5")
  .action(async (query: string, opts: { limit: string }) => {
    try {
      await initDb();

      console.log(`\nSearching: "${query}"`);
      const { embedding, stats } = await generateEmbedding(query);
      const results = await searchDocuments(embedding, parseInt(opts.limit));

      console.log(formatStats(stats));

      if (results.length === 0) {
        console.log("No documents found. Add some first:\n");
        console.log('  npm run cli -- add "your text here"\n');
        return;
      }

      console.log(`\nResults (${results.length}):\n`);
      for (const row of results) {
        const sim = parseFloat(String(row.similarity)).toFixed(4);
        console.log(
          `  #${row.id}  [similarity: ${sim}]  ${truncate(row.content, 70)}`,
        );
      }
      console.log();
    } catch (err) {
      handleError(err);
    } finally {
      await closeDb();
    }
  });

// --- list ----------------------------------------------------------

program
  .command("list")
  .description("List all stored documents")
  .action(async () => {
    try {
      await initDb();

      const docs = await listDocuments();

      if (docs.length === 0) {
        console.log("\nNo documents found. Add some first:\n");
        console.log('  npm run cli -- add "your text here"\n');
        return;
      }

      console.log(`\nDocuments (${docs.length}):\n`);
      for (const doc of docs) {
        const date = new Date(doc.created_at).toLocaleString();
        console.log(`  #${doc.id}  [${date}]  ${truncate(doc.content, 60)}`);
      }
      console.log();
    } catch (err) {
      handleError(err);
    } finally {
      await closeDb();
    }
  });

// --- delete --------------------------------------------------------

program
  .command("delete")
  .description("Delete a document by id")
  .argument("<id>", "Document id")
  .action(async (rawId: string) => {
    try {
      await initDb();

      const id = parseInt(rawId);
      if (Number.isNaN(id)) {
        console.error(`\nInvalid id: "${rawId}". Must be a number.\n`);
        process.exitCode = 1;
        return;
      }

      const deleted = await deleteDocument(id);

      if (deleted) {
        console.log(`\nDocument #${id} deleted.\n`);
      } else {
        console.log(`\nDocument #${id} not found.\n`);
      }
    } catch (err) {
      handleError(err);
    } finally {
      await closeDb();
    }
  });

// --- reindex -------------------------------------------------------

program
  .command("reindex")
  .description("Regenerate embeddings for all documents")
  .action(async () => {
    try {
      await initDb();

      const docs = await getAllDocuments();

      if (docs.length === 0) {
        console.log("\nNo documents to reindex.\n");
        return;
      }

      console.log(`\nReindexing ${docs.length} documents...\n`);

      let totalInferenceMs = 0;

      for (const doc of docs) {
        const { embedding, stats } = await generateEmbedding(doc.content);
        await updateEmbedding(doc.id, embedding);
        totalInferenceMs += stats.inferenceMs;
        console.log(
          `  #${doc.id}  ${stats.inferenceMs.toFixed(2).padStart(10)} ms  ${truncate(doc.content, 60)}`,
        );
      }

      console.log(
        `\nDone. ${docs.length} documents reindexed in ${totalInferenceMs.toFixed(2)} ms total inference time.\n`,
      );
    } catch (err) {
      handleError(err);
    } finally {
      await closeDb();
    }
  });

// --- inspect -------------------------------------------------------

program
  .command("inspect")
  .description("Visualize stored embeddings: vector preview, stats, sparkline")
  .option("-i, --id <id>", "Inspect a single document by id")
  .action(async (opts: { id?: string }) => {
    try {
      await initDb();

      const docs = await getDocumentsWithEmbeddings();

      if (docs.length === 0) {
        console.log("\nNo documents found. Add some first:\n");
        console.log('  npm run cli -- add "your text here"\n');
        return;
      }

      const filtered = opts.id
        ? docs.filter((d) => d.id === parseInt(opts.id!))
        : docs;

      if (filtered.length === 0) {
        console.log(`\nDocument #${opts.id} not found.\n`);
        return;
      }

      console.log(`\nEmbeddings (${filtered.length} documents):\n`);

      for (const doc of filtered) {
        const vec = parseVector(doc.embedding);

        console.log(`--- #${doc.id} ${"-".repeat(56)}`);
        console.log(`  Content:     ${truncate(doc.content, 65)}`);

        if (!vec) {
          console.log("  Embedding:   (none)\n");
          continue;
        }

        const stats = vectorStats(vec);

        console.log(`  Dimensions:  ${vec.length}`);
        console.log(`  L2 norm:     ${stats.norm.toFixed(6)}`);
        console.log(
          `  Range:       [${stats.min.toFixed(6)}, ${stats.max.toFixed(6)}]`,
        );
        console.log(`  Mean:        ${stats.mean.toFixed(6)}`);
        console.log(`  Sparkline:   ${sparkline(vec, 60)}`);
        console.log(
          `  Preview:     [${vec
            .slice(0, 5)
            .map((v) => v.toFixed(4).padStart(8))
            .join(",")} , ... ,${vec
            .slice(-3)
            .map((v) => v.toFixed(4).padStart(8))
            .join(",")}  ]`,
        );
        console.log();
      }
    } catch (err) {
      console.error("\nError:", (err as Error).message);
      process.exitCode = 1;
    } finally {
      await closeDb();
    }
  });

// --- helpers -------------------------------------------------------

function parseVector(raw: string | null): number[] | null {
  if (!raw) return null;
  return raw.replace(/[[\]]/g, "").split(",").map(Number);
}

function vectorStats(vec: number[]) {
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  let sumSq = 0;

  for (const v of vec) {
    if (v < min) min = v;
    if (v > max) max = v;
    sum += v;
    sumSq += v * v;
  }

  return {
    min,
    max,
    mean: sum / vec.length,
    norm: Math.sqrt(sumSq),
  };
}

function handleError(e: unknown) {
  const message =
    e instanceof AggregateError ? e.errors : e instanceof Error ? e.message : e;
  console.error("\nError:", message);
  process.exitCode = 1;
}

function sparkline(vec: number[], width: number): string {
  const blocks = " ▁▂▃▄▅▆▇█";
  const stats = vectorStats(vec);
  const range = stats.max - stats.min || 1;

  const step = Math.max(1, Math.floor(vec.length / width));
  let result = "";

  for (let i = 0; i < vec.length && result.length < width; i += step) {
    const normalized = (vec[i] - stats.min) / range;
    const idx = Math.round(normalized * (blocks.length - 1));
    result += blocks[idx];
  }

  return result;
}

const truncate = (text: string, max: number) =>
  text.length > max ? text.slice(0, max - 3) + "..." : text;

program.parse();
