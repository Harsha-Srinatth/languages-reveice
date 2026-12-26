import { useState } from 'react';
import sqlTables from '../../../server/content/sql-data.js';
import daxTables from '../../../server/content/dax-data.js';

const WORDS = {
  python: 'and as assert async await break class continue def del elif else except finally for from global if import in is lambda None not or pass raise return True False try while with yield',
  javascript: 'async await break case catch class const continue default delete else export extends false finally for from function get if import in instanceof let new null of return static switch this throw true try typeof undefined var while yield',
  java: 'boolean break case catch char class default do double else enum extends false final finally for if implements import instanceof int interface long new null private protected public record return static super switch synchronized this throw throws true try var void volatile while',
  sql: 'all and as asc avg begin between by case check commit constraint count create date delete desc distinct drop else end foreign from group having in index inner insert interval into is join key left like limit max min not null nullif on or order over partition power preceding primary recursive references returning round rows select set sum table then time union unique update values view when where with',
  bash: 'case cd COPY CMD do docker done echo elif else ENTRYPOINT ENV esac EXPOSE exit export fi for FROM function git if in kubectl local return RUN sudo then USER while WORKDIR',
};
WORDS.typescript = `${WORDS.javascript} abstract any as asserts boolean declare enum implements infer interface is keyof namespace never number private protected public readonly satisfies string symbol type unknown void`;
WORDS.jsx = WORDS.javascript;

const SLASHES = '\\/\\/.*|\\/\\*[\\s\\S]*?\\*\\/';
const COMMENT = { python: '#.*', javascript: SLASHES, typescript: SLASHES, jsx: SLASHES, java: SLASHES, sql: '--.*', bash: '(?<!\\S)#.*', html: '<!--[\\s\\S]*?-->', css: '\\/\\*[\\s\\S]*?\\*\\/', excel: '(?!)', dax: '\\/\\/.*|--.*' };
const QUOTED = `"(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*'|\`[^\`]*\``;
// In these languages the place of a word matters, not the word: tag names, property names before a colon, and functions before a bracket.
const PLACES = { html: '(?<=<\\/?)[A-Za-z][\\w-]*', css: '@[\\w-]+|[\\w-]+(?=:\\s)', excel: '[A-Z][A-Z0-9.]*(?=\\()', dax: '[A-Z][A-Z0-9.]*(?=\\s*\\()|\\b(?:VAR|RETURN|EVALUATE)\\b' };

function colour(code, lang) {
  if (!COMMENT[lang]) return code;
  const words = new Set(WORDS[lang]?.split(' '));
  const text = lang === 'html' ? '"[^"\\n]*"' : QUOTED; // page text is full of single apostrophes
  const re = new RegExp(`(${COMMENT[lang]})|(${text})|(\\b\\d[\\d_.]*\\b)|(${PLACES[lang] ?? '[A-Za-z_]\\w*'})`, 'g');
  const out = [];
  let last = 0;
  for (const m of code.matchAll(re)) {
    const isWord = m[4] && (PLACES[lang] || words.has(lang === 'sql' ? m[4].toLowerCase() : m[4]));
    const kind = m[1] ? 'c-note' : m[2] ? 'c-text' : m[3] ? 'c-num' : isWord ? 'c-word' : null;
    if (!kind) continue;
    out.push(code.slice(last, m.index), <span key={m.index} className={kind}>{m[0]}</span>);
    last = m.index + m[0].length;
  }
  return [...out, code.slice(last)];
}

const NAMES = { python: 'Python', javascript: 'JavaScript', typescript: 'TypeScript', jsx: 'React', java: 'Java', sql: 'SQL', html: 'HTML', css: 'CSS', bash: 'Terminal', excel: 'Excel', dax: 'DAX' };

function SampleTables({ code, lang }) {
  const used = lang === 'dax' ? Object.entries(daxTables)
    : Object.entries(sqlTables).filter(([name]) => new RegExp(`(from|join|update)\\s+${name}\\b`, 'i').test(code));
  if (!used.length) return null;
  return (
    <details className="sample-tables">
      <summary>See the {used.length === 1 ? 'table' : 'tables'} this {lang === 'dax' ? 'model has' : 'query reads'}</summary>
      <div>{used.map(([name, t]) => (
        <div className="v-scroll" key={name} tabIndex={0} role="region" aria-label={`${name} table`}>
          <table className="v-table"><caption>{name}</caption>
            <thead><tr>{t.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
            <tbody>{(t.shown ?? t.rows).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c ?? <em>null</em>}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ))}</div>
    </details>
  );
}

/** Excel samples are written as "A1: tea | 12", the first cell of a row and then its values. */
function readSheet(code) {
  const cells = {};
  let width = 0, height = 0;
  for (const line of code.split('\n')) {
    const [, col, row, rest] = line.match(/^([A-Z])(\d+): (.*)$/);
    (rest.startsWith('=') ? [rest] : rest.split(' | ')).forEach((v, i) => {
      const c = col.charCodeAt(0) - 65 + i;
      cells[`${c},${row}`] = v.startsWith("'") ? v : v.trim(); // an apostrophe means text, with all its spaces
      width = Math.max(width, c + 1); height = Math.max(height, Number(row));
    });
  }
  return Array.from({ length: height }, (_, r) => Array.from({ length: width }, (_, c) => cells[`${c},${r + 1}`] ?? ''));
}
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function Sheet({ rows }) {
  const formulas = rows.flatMap((r, i) => r.flatMap((v, c) => (v.startsWith('=') ? [[`${LETTERS[c]}${i + 1}`, v]] : [])));
  return (
    <>
      <div className="v-scroll sheet" tabIndex={0} role="region" aria-label="The sheet">
        <table>
          <thead><tr><td />{rows[0].map((_, c) => <th key={c} scope="col">{LETTERS[c]}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => (
            <tr key={i}><th scope="row">{i + 1}</th>
              {r.map((v, c) => <td key={c} className={v.startsWith('=') ? 'is-formula' : undefined}>{v.startsWith('=') ? '= …' : v.replace(/^'/, '')}</td>)}
            </tr>))}</tbody>
        </table>
      </div>
      <pre tabIndex={0}><code>{formulas.map(([cell, f], i) => <span key={cell}>{i > 0 && '\n'}<span className="c-note">{cell}</span>  {colour(f, 'excel')}</span>)}</code></pre>
    </>
  );
}

export default function Code({ code, output, lang }) {
  const [copied, setCopied] = useState(false);
  const rows = lang === 'excel' ? readSheet(code) : null;
  const copy = async () => {
    // Cells with tabs between them can be pasted straight into a sheet. Only typing understands the apostrophe, so text gets a formula.
    const cell = (v) => (v.startsWith("'") ? `="${v.slice(1)}"` : v);
    try { await navigator.clipboard.writeText(rows ? rows.map((r) => r.map(cell).join('\t')).join('\n') : code); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked: the text can still be selected */ }
  };
  return (
    <div className="code">
      <div className="code-head"><span>{NAMES[lang] ?? 'Example'}</span><button type="button" onClick={copy}>{copied ? (rows ? 'Copied. Paste into cell A1' : 'Copied') : (rows ? 'Copy the sheet' : 'Copy')}</button></div>
      {rows ? <Sheet rows={rows} /> : <pre tabIndex={0}><code>{colour(code, lang)}</code></pre>}
      {output != null && <div className="code-out"><span>{lang === 'sql' || lang === 'dax' || rows ? 'Result' : 'Prints'}</span><pre>{output}</pre></div>}
      {(lang === 'sql' || (lang === 'dax' && output != null)) && <SampleTables code={code} lang={lang} />}
    </div>
  );
}
