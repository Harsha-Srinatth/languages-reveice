// Runs every code sample that shows an output and compares the two.
// Usage: node --env-file=.env scripts/check-content.js [trackId ...]
// Add --practice=20 to check the first 20 questions from each maker in server/content/practice instead.
import { execFile, spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { availableParallelism, tmpdir } from 'node:os';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import pg from 'pg';
import { tracks as all } from '../server/content/index.js';
import tables from '../server/content/sql-data.js';
import model, { daxQuery, relationships } from '../server/content/dax-data.js';
import { practice, questionsFrom } from '../server/content/practice/index.js';

const args = process.argv.slice(2);
const names = args.filter((a) => !a.startsWith('--'));
const turns = Number(args.find((a) => a.startsWith('--practice='))?.split('=')[1] ?? 0);
const tracks = all.filter((t) => !names.length || names.includes(t.id));

const exec = (cmd, args, cwd) => new Promise((resolve) => {
  execFile(cmd, args, { cwd, timeout: 30_000, env: { ...process.env, PYTHONIOENCODING: 'utf-8', NO_COLOR: '1' } },
    (err, stdout, stderr) => resolve(err ? `FAILED: ${stderr || err.message}` : stdout));
});

// Excel is started once and gets all samples one after the other. It needs Windows with Excel 2021 or newer.
let excel, dax;
function startExcel(script) {
  const child = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', fileURLToPath(new URL(script, import.meta.url))]);
  const waiting = [];
  let problem = 'Excel is needed for these samples';
  const stop = () => waiting.splice(0).forEach((done) => done(`FAILED: ${problem}`));
  child.stderr.on('data', (d) => { problem = String(d); });
  child.on('error', stop).on('exit', stop);
  createInterface({ input: child.stdout }).on('line', (l) => waiting.shift()?.(Buffer.from(l, 'base64').toString('utf8')));
  const send = (text) => child.stdin.write(`${Buffer.from(text).toString('base64')}\n`);
  return { child, send, ask: (code) => new Promise((done) => { waiting.push(done); send(code); }) };
}

const runners = {
  async excel(code) { return (excel ??= startExcel('./excel.ps1')).ask(code); },
  async dax(code) {
    if (!dax) {
      dax = startExcel('./dax.ps1');
      dax.send(JSON.stringify({ tables: Object.entries(model).map(([name, t]) => ({ name, columns: t.columns, rows: t.rows })), relationships }));
    }
    return dax.ask(daxQuery(code));
  },
  async typescript(code, dir) { await writeFile(join(dir, 'main.mts'), code); return exec('node', ['--no-warnings', '--experimental-transform-types', 'main.mts'], dir); },
  async python(code, dir) { await writeFile(join(dir, 'main.py'), code); return exec('python', ['main.py'], dir); },
  async javascript(code, dir) { await writeFile(join(dir, 'main.mjs'), code); return exec('node', ['main.mjs'], dir); },
  async bash(code, dir) { await writeFile(join(dir, '.main.sh'), `${code}\nexit 0`); return exec(process.env.BASH_PATH ?? 'bash', ['.main.sh'], dir); },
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

const questions = (t) => (turns
  ? practice[t.id].makers.flatMap((m) => questionsFrom(t.id, m, turns).map((q, i) => ({ ...q, id: `${m.id} ${i + 1}` })))
  : [...t.easy, ...t.medium, ...t.hard, ...t.advanced]);
const jobs = tracks.flatMap((t) => questions(t).filter((q) => q.c && q.o != null).map((q) => ({ t, q })));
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
for (const e of [excel, dax]) e?.child.stdin.end(); // closes Excel
console.log(`\n${jobs.length - bad} of ${jobs.length} code samples print exactly what the site shows.`);
process.exitCode = bad ? 1 : 0;
