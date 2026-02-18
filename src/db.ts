import pg from 'pg';
import { toSql } from 'pgvector';
import { EMBEDDING_DIMENSIONS } from './embeddings.ts';

let pool: pg.Pool | null = null;

function getPool(): pg.Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error(
        'DATABASE_URL is not set. Create a .env file (see .env.example) or set the variable directly.',
      );
    }
    pool = new pg.Pool({ connectionString });
  }
  return pool;
}

export async function initDb(): Promise<void> {
  const client = await getPool().connect();
  try {
    await client.query('CREATE EXTENSION IF NOT EXISTS vector');
    await client.query(`
      CREATE TABLE IF NOT EXISTS documents (
        id SERIAL PRIMARY KEY,
        content TEXT NOT NULL,
        embedding vector(${EMBEDDING_DIMENSIONS}),
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
  } finally {
    client.release();
  }
}

export async function insertDocument(content: string, embedding: number[]): Promise<number> {
  const result = await getPool().query(
    'INSERT INTO documents (content, embedding) VALUES ($1, $2) RETURNING id',
    [content, toSql(embedding)],
  );
  return result.rows[0].id;
}

export async function searchDocuments(
  embedding: number[],
  limit: number = 5,
): Promise<{ id: number; content: string; similarity: number; created_at: string }[]> {
  const result = await getPool().query(
    `SELECT id, content, created_at,
            1 - (embedding <=> $1) AS similarity
     FROM documents
     ORDER BY embedding <=> $1
     LIMIT $2`,
    [toSql(embedding), limit],
  );
  return result.rows;
}

export async function listDocuments(): Promise<
  { id: number; content: string; created_at: string }[]
> {
  const result = await getPool().query(
    'SELECT id, content, created_at FROM documents ORDER BY id',
  );
  return result.rows;
}

export async function getAllDocuments(): Promise<{ id: number; content: string }[]> {
  const result = await getPool().query('SELECT id, content FROM documents ORDER BY id');
  return result.rows;
}

export async function updateEmbedding(id: number, embedding: number[]): Promise<void> {
  await getPool().query('UPDATE documents SET embedding = $1 WHERE id = $2', [
    toSql(embedding),
    id,
  ]);
}

export async function getDocumentsWithEmbeddings(): Promise<
  { id: number; content: string; embedding: string | null; created_at: string }[]
> {
  const result = await getPool().query(
    'SELECT id, content, embedding::text, created_at FROM documents ORDER BY id',
  );
  return result.rows;
}

export async function deleteDocument(id: number): Promise<boolean> {
  const result = await getPool().query('DELETE FROM documents WHERE id = $1', [id]);
  return (result.rowCount ?? 0) > 0;
}

export async function closeDb(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
