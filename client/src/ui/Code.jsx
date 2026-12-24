import { useState } from 'react';
import tables from '../../../server/content/sql-data.js';

const WORDS = {
  python: 'and as assert async await break class continue def del elif else except finally for from global if import in is lambda None not or pass raise return True False try while with yield',
  javascript: 'async await break case catch class const continue default delete else export extends false finally for from function get if import in instanceof let new null of return static switch this throw true try typeof undefined var while yield',
  java: 'boolean break case catch char class default do double else enum extends false final finally for if implements import instanceof int interface long new null private protected public record return static super switch synchronized this throw throws true try var void volatile while',
  sql: 'all and as asc avg begin between by case check commit constraint count create date delete desc distinct drop else end foreign from group having in index inner insert interval into is join key left like limit max min not null nullif on or order over partition power preceding primary recursive references returning round rows select set sum table then time union unique update values view when where with',
};
const COMMENT = { python: '#.*', javascript: '\\/\\/.*', java: '\\/\\/.*', sql: '--.*' };

function colour(code, lang) {
  if (!WORDS[lang]) return code;
  const words = new Set(WORDS[lang].split(' '));
  const re = new RegExp(`(${COMMENT[lang]})|("(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*'|\`[^\`]*\`)|(\\b\\d[\\d_.]*\\b)|([A-Za-z_]\\w*)`, 'g');
  const out = [];
  let last = 0;
  for (const m of code.matchAll(re)) {
    const isWord = m[4] && words.has(lang === 'sql' ? m[4].toLowerCase() : m[4]);
    const kind = m[1] ? 'c-note' : m[2] ? 'c-text' : m[3] ? 'c-num' : isWord ? 'c-word' : null;
    if (!kind) continue;
    out.push(code.slice(last, m.index), <span key={m.index} className={kind}>{m[0]}</span>);
    last = m.index + m[0].length;
  }
  return [...out, code.slice(last)];
}

const NAMES = { python: 'Python', javascript: 'JavaScript', java: 'Java', sql: 'SQL' };

function SampleTables({ code }) {
  const used = Object.entries(tables).filter(([name]) => new RegExp(`(from|join|update)\\s+${name}\\b`, 'i').test(code));
  if (!used.length) return null;
  return (
    <details className="sample-tables">
      <summary>See the {used.length === 1 ? 'table' : 'tables'} this query reads</summary>
      <div>{used.map(([name, t]) => (
        <div className="v-scroll" key={name} tabIndex={0} role="region" aria-label={`${name} table`}>
          <table className="v-table"><caption>{name}</caption>
            <thead><tr>{t.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
            <tbody>{t.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c ?? <em>null</em>}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ))}</div>
    </details>
  );
}

export default function Code({ code, output, lang }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked: the text can still be selected */ }
  };
  return (
    <div className="code">
      <div className="code-head"><span>{NAMES[lang] ?? 'Example'}</span><button type="button" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button></div>
      <pre tabIndex={0}><code>{colour(code, lang)}</code></pre>
      {output != null && <div className="code-out"><span>{lang === 'sql' ? 'Result' : 'Prints'}</span><pre>{output}</pre></div>}
      {lang === 'sql' && <SampleTables code={code} />}
    </div>
  );
}
