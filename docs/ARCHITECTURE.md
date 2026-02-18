# Architecture

## Overview

A CLI application that demonstrates semantic search. Text is converted into a vector (embedding), stored in PostgreSQL with the pgvector extension, and retrieved using cosine similarity.

## Data flow

```
User input (text)
      |
      v
  @huggingface/transformers
  model: sentence-transformers/all-MiniLM-L6-v2
      |
      v
  Float32Array[384]  <-- embedding vector
      |
      v
  PostgreSQL + pgvector
  table: documents (id, content, embedding vector(384), created_at)
```

### Add document

1. User provides text via CLI (`add "..."`)
2. `embeddings.ts` loads the model (lazy, cached in memory) and generates a vector
3. `db.ts` inserts the text + vector into the `documents` table
4. CLI prints the document id and generation stats

### Search

1. User provides a query via CLI (`search "..."`)
2. The query is converted to an embedding using the same model
3. PostgreSQL finds the nearest vectors using the `<=>` operator (cosine distance)
4. Returns `1 - cosine_distance` as a similarity score (0..1)
5. CLI prints results sorted by similarity

## Embedding model

| Property       | Value                                    |
|----------------|------------------------------------------|
| Model          | `sentence-transformers/all-MiniLM-L6-v2` |
| Dimensions     | 384                                      |
| Pooling        | Mean pooling                             |
| Normalization  | L2 normalize                             |
| Runtime        | ONNX Runtime (via `@huggingface/transformers`) |

The model is loaded on first call and cached in process memory. First invocation downloads the model files (~23 MB) from Hugging Face Hub.

### Alternative models

All models below work with `@huggingface/transformers` via the `feature-extraction` pipeline and run locally through ONNX Runtime.

#### Lightweight and fast (384 dimensions)

| Model | Params | Description |
|-------|--------|-------------|
| `sentence-transformers/all-MiniLM-L6-v2` | 22M | **Current default.** 6 layers, fastest. Good quality/speed balance for general purpose |
| `sentence-transformers/all-MiniLM-L12-v2` | 33M | 12 layers, more accurate than L6 at the same 384 dims. ~2x slower |
| `sentence-transformers/multi-qa-MiniLM-L6-cos-v1` | 22M | Optimized for question-answering retrieval. Better at matching "question → answer" pairs |
| `sentence-transformers/msmarco-MiniLM-L6-cos-v5` | 22M | Trained on MS MARCO (real Bing search queries). Best for search scenarios |
| `sentence-transformers/paraphrase-MiniLM-L6-v2` | 22M | Optimized for paraphrase detection and semantic similarity |
| `Xenova/bge-small-en-v1.5` | 33M | BAAI BGE family. High quality on MTEB benchmarks, competes with larger models |
| `Xenova/gte-small` | 33M | Alibaba GTE. Strong on classification and clustering tasks |

#### Medium (768 dimensions)

| Model | Params | Description |
|-------|--------|-------------|
| `sentence-transformers/all-mpnet-base-v2` | 109M | Highest quality general-purpose sentence-transformers model. MPNet architecture — better context understanding than BERT |
| `Xenova/bge-base-en-v1.5` | 109M | BGE base — one of the best on MTEB. Supports instruction prefix for better retrieval |
| `Xenova/gte-base` | 109M | GTE base. Strong on semantic textual similarity |
| `sentence-transformers/e5-base-v2` | 109M | Microsoft E5. Trained on a large corpus of text pairs, good for retrieval |

#### Multilingual (384 dimensions)

| Model | Params | Description |
|-------|--------|-------------|
| `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` | 118M | 50+ languages. Use when working with non-English text |
| `Xenova/multilingual-e5-small` | 118M | Microsoft E5 multilingual. Good for cross-lingual retrieval (query in one language, documents in another) |

#### Considerations when switching models

- **Dimensions** — update `EMBEDDING_DIMENSIONS` in `src/embeddings.ts` and the `vector(N)` column size will be recreated on next `initDb()`
- **Reindex** — after switching, run `reindex` to regenerate all embeddings (vectors from different models are incompatible)
- **ONNX weights** — models prefixed with `Xenova/` are guaranteed to have ONNX weights. For `sentence-transformers/` the library converts automatically, but first run will be slower
- **Memory** — 22M model uses ~90 MB RAM, 109M model uses ~440 MB RAM

## Resource tracking

`generateEmbedding()` returns a `stats` object alongside the vector:

| Metric       | What it measures                                              |
|--------------|---------------------------------------------------------------|
| modelLoadMs  | Time to load the model (first call: download + init; later: near-zero) |
| inferenceMs  | Time to generate the vector for the input text                |
| totalMs      | Wall-clock total (load + inference)                           |
| rssDeltaMb   | Change in process RSS memory                                  |
| heapDeltaMb  | Change in V8 heap memory                                      |
| inputChars   | Character count of input text                                 |
| inputWords   | Word count of input text                                      |
| dimensions   | Dimensionality of the output vector                           |

## Database

- **Image**: `pgvector/pgvector:pg17` (PostgreSQL 17 with pgvector pre-installed)
- **Extension**: enabled automatically via `CREATE EXTENSION IF NOT EXISTS vector`
- **Cosine distance operator**: `<=>` — lower value = more similar
- **Similarity formula**: `1 - (embedding <=> query)` — higher = more similar
- Table and extension are created automatically on first CLI command (idempotent)

### Schema

```sql
CREATE TABLE documents (
    id         SERIAL PRIMARY KEY,
    content    TEXT NOT NULL,
    embedding  vector(384),
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```
