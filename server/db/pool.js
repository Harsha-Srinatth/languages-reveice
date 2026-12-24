import pg from 'pg';

// Keep DATE columns as 'YYYY-MM-DD' strings. A JS Date would shift them by timezone.
pg.types.setTypeParser(1082, (v) => v);

export function createPool(url = process.env.DATABASE_URL, options = {}) {
  if (!url) throw new Error('DATABASE_URL is missing. Copy .env.example to .env and fill it in.');
  const pool = new pg.Pool({ connectionString: url, max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 15_000, ...options });
  // Neon closes idle connections when it sleeps; without this handler that would crash the process.
  pool.on('error', (err) => console.error('Idle database connection dropped:', err.message));
  return pool;
}

export async function tx(pool, fn) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    const out = await fn(client);
    await client.query('commit');
    return out;
  } catch (err) {
    await client.query('rollback').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
