// Runs every code sample that shows an output and compares the two.
// Usage: node --env-file=.env scripts/check-content.js [trackId ...]
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import pg from 'pg';
import tables from '../server/content/sql-data.js';

const names = process.argv.slice(2);
const tracks = names.length
  ? await Promise.all(names.map((n) => import(`../server/content/${n}.js`).then((m) => m.default)))
  : (await import('../server/content/index.js')).tracks;

const exec = (cmd, args, cwd) => new Promise((resolve) => {
  execFile(cmd, args, { cwd, timeout: 30_000, env: { ...process.env, PYTHONIOENCODING: 'utf-8', NO_COLOR: '1' } },
    (err, stdout, stderr) => resolve(err ? `FAILED: ${stderr || err.message}` : stdout));
});

const runners = {
  async python(code, dir) { await writeFile(join(dir, 'main.py'), code); return exec('python', ['main.py'], dir); },
  async javascript(code, dir) { await writeFile(join(dir, 'main.mjs'), code); return exec('node', ['main.mjs'], dir); },
  async java(code, dir) {
    const src = /class Main\b/.test(code) ? code
      : `import java.util.*;\nimport java.util.function.*;\nimport java.util.stream.*;\nimport java.util.concurrent.*;\npublic class Main { public static void main(String[] args) throws Exception {\n${code}\n} }`;
    await writeFile(join(dir, 'Main.java'), src);
    return exec('java', ['-XX:TieredStopAtLevel=1', 'Main.java'], dir);
  },
  async sql(code) {
    const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await db.connect();
    try {
      await db.query('set search_path = pg_temp');
      for (const [name, t] of Object.entries(tables)) {
        await db.query(`create temp table ${name} (${t.columns.map((c, i) => `${c} ${t.types[i]}`).join(', ')})`);
        for (const row of t.rows) await db.query(`insert into ${name} values (${row.map((_, i) => `$${i + 1}`).join(', ')})`, row);
      }
      const res = [await db.query({ text: code, types: { getTypeParser: () => (v) => v } })].flat().at(-1);
      return [res.fields.map((f) => f.name), ...res.rows.map((r) => Object.values(r).map((v) => v ?? ''))]
        .map((r) => r.join(' | ')).join('\n');
    } catch (err) { return `FAILED: ${err.message}`; } finally { await db.end(); }
  },
};

const jobs = tracks.flatMap((t) => [...t.easy, ...t.medium, ...t.hard].filter((q) => q.c && q.o != null).map((q) => ({ t, q })));
const clean = (s) => s.replace(/\r/g, '').split('\n').map((l) => l.trimEnd()).join('\n').trim();
let bad = 0;
const work = [...jobs];
await Promise.all(Array.from({ length: Math.max(2, Math.min(6, availableParallelism() - 2)) }, async () => {
  for (let job; (job = work.shift());) {
    const dir = await mkdtemp(join(tmpdir(), 'roz-'));
    const got = clean(await runners[job.t.lang](job.q.c, dir));
    await rm(dir, { recursive: true, force: true });
    if (got !== clean(job.q.o)) { bad++; console.log(`\n✗ ${job.t.id}/${job.q.id}\n  shown: ${JSON.stringify(clean(job.q.o))}\n  real:  ${JSON.stringify(got.slice(0, 400))}`); }
  }
}));
console.log(`\n${jobs.length - bad} of ${jobs.length} code samples print exactly what the site shows.`);
process.exitCode = bad ? 1 : 0;
