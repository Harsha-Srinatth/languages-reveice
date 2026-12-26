import { useId, useLayoutEffect, useRef, useState } from 'react';

const pair = (s) => (Array.isArray(s) ? s : [s]);
const Arrow = () => (
  <svg className="v-arrow" viewBox="0 0 24 12" aria-hidden="true"><path d="M1 6h20M16 1.500 21.500 6 16 10.500" /></svg>
);

function Flow({ v }) {
  return (
    <ol className={`v-flow ${v.s.length > 4 ? 'is-long' : ''} ${v.t === 'loop' ? 'is-loop is-long' : ''}`}>
      {v.s.map((s, i) => {
        const [name, note] = pair(s);
        return (
          <li key={i}>
            <span className="v-box"><b>{name}</b>{note && <span>{note}</span>}</span>
            {i < v.s.length - 1 && <Arrow />}
          </li>
        );
      })}
      {v.t === 'loop' && <li className="v-return"><span className="sr">Then back to the first step.</span></li>}
    </ol>
  );
}

function Versus({ v }) {
  return (
    <div className="v-vs">
      {[v.a, v.b].map(([title, ...points], i) => (
        <div key={i}><b>{title}</b><ul>{points.map((p) => <li key={p}>{p}</li>)}</ul></div>
      ))}
    </div>
  );
}

function Table({ v }) {
  return (
    <div className="v-scroll" tabIndex={0} role="region" aria-label="Table">
      <table className="v-table">
        <thead><tr>{v.h.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>{v.r.map((r, i) => <tr key={i} className={v.hi?.includes(i) ? 'is-marked' : ''}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function Bars({ v }) {
  const max = Math.max(...v.d.map(([, n]) => n));
  return (
    <dl className="v-bars">
      {v.d.map(([label, n]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd><span className="v-bar" style={{ width: `${Math.max((n / max) * 100, 0.4)}%` }} /><span className="v-value">{n.toLocaleString('en-IN')}{v.u}</span></dd>
        </div>
      ))}
    </dl>
  );
}

function Cells({ v }) {
  return (
    <div className="v-scroll" tabIndex={0} role="region" aria-label="Diagram">
      <table className="v-cells"><tbody>
        {v.r.map(([label, cells, hi]) => (
          <tr key={label}><th scope="row">{label}</th>
            {cells.map((c, i) => <td key={i} className={`${hi?.includes(i) ? 'is-marked' : ''} ${String(c).trim() ? '' : 'is-empty'}`}>{c}</td>)}
          </tr>
        ))}
      </tbody></table>
    </div>
  );
}

function Heat({ v }) {
  return (
    <div className="v-scroll" tabIndex={0} role="region" aria-label="Heat map">
      <table className="v-heat">
        <thead><tr><td />{v.x.map((x) => <th key={x} scope="col">{x}</th>)}</tr></thead>
        <tbody>{v.v.map((row, i) => (
          <tr key={i}><th scope="row">{v.y[i]}</th>
            {row.map((n, j) => <td key={j} style={{ background: `color-mix(in oklab, var(--blue) ${n * 100}%, #fff)`, color: n > 0.8 ? '#fff' : 'var(--ink)' }}>{n}</td>)}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

const Layers = ({ v }) => (
  <ol className="v-layers">{v.s.map(([name, note], i) => <li key={i}><b>{name}</b>{note && <span>{note}</span>}</li>)}</ol>
);

function Node({ node }) {
  const [label, ...rest] = [node].flat();
  const note = rest.find((x) => typeof x === 'string'), children = rest.find(Array.isArray) ?? [];
  return <li><span>{label}{note && <small>{note}</small>}</span>{children.length > 0 && <ul>{children.map((c, i) => <Node key={i} node={c} />)}</ul>}</li>;
}
const Tree = ({ v }) => <ul className="v-tree"><Node node={v.r} /></ul>;

function Steps({ v }) {
  const [at, setAt] = useState(0);
  const [line, note, state] = v.s[at];
  return (
    <div className="v-steps">
      <ol>{v.s.map(([l], i) => (
        <li key={i}><button type="button" className={i === at ? 'is-on' : i < at ? 'is-past' : ''} aria-current={i === at ? 'step' : undefined} onClick={() => setAt(i)}>{l}</button></li>
      ))}</ol>
      <div className="v-stage" aria-live="polite">
        <p className="sr">Step {at + 1}: {line}</p>
        <p className="v-state" key={at}>{state}</p>
        {note && <p>{note}</p>}
        <div className="v-steps-nav">
          <button type="button" className="btn btn-quiet" disabled={at === 0} onClick={() => setAt(at - 1)}>Back</button>
          <button type="button" className="btn btn-line" onClick={() => setAt((at + 1) % v.s.length)}>{at === v.s.length - 1 ? 'Start again' : 'Next step'}</button>
          <span>{at + 1} of {v.s.length}</span>
        </div>
      </div>
    </div>
  );
}

const INKS = ['var(--blue)', 'var(--red)', 'var(--amber)'];

function Plot({ v }) {
  const box = useRef(null);
  const id = useId();
  const [w, setW] = useState(600);
  const [hover, setHover] = useState(null);
  useLayoutEffect(() => {
    setW(box.current.clientWidth);
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  const wide = w > 520;
  const many = v.s.length > 1;
  const h = 250, top = 14, bottom = 34, left = 44;
  // Room for the longest line name at the end of its line.
  const right = wide && many ? Math.max(150, 34 + 8 * Math.max(...v.s.map(([name]) => name.length))) : 14;
  const all = v.s.flatMap(([, ys]) => ys);
  const max = Math.max(...all), min = Math.min(0, ...all);
  const n = v.s[0][1].length;
  const x = (i) => left + (i / (n - 1)) * (w - left - right);
  const y = (val) => top + (1 - (val - min) / (max - min || 1)) * (h - top - bottom);

  // Push end labels apart so they never overlap.
  const ends = v.s.map(([name, ys], i) => ({ name, i, y: y(ys.at(-1)) })).sort((a, b) => a.y - b.y);
  ends.forEach((e, k) => { if (k && e.y < ends[k - 1].y + 17) e.y = ends[k - 1].y + 17; });
  const over = (ends.at(-1)?.y ?? 0) - (h - bottom);
  if (over > 0) ends.forEach((e) => { e.y -= over; });

  const move = (e) => {
    const r = box.current.getBoundingClientRect();
    setHover(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left - left) / (w - left - right)) * (n - 1)))));
  };
  return (
    <div className="v-plot">
      {many && !wide && <ul className="v-legend">{v.s.map(([name], i) => <li key={name}><i style={{ background: INKS[i] }} />{name}</li>)}</ul>}
      <div ref={box} className="v-plot-box" onPointerMove={move} onPointerLeave={() => setHover(null)}>
        <svg width={w} height={h} role="img" aria-labelledby={id}>
          <title id={id}>{`${v.y} against ${v.x}: ${v.s.map(([name]) => name).join(', ')}`}</title>
          {[min, (min + max) / 2, max].map((t) => (
            <g key={t}><line x1={left} x2={w - right} y1={y(t)} y2={y(t)} className="v-grid" />
              <text x={left - 8} y={y(t) + 4} textAnchor="end">{+t.toPrecision(2)}</text></g>
          ))}
          <text x={left} y={h - 8}>{v.x}</text>
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={top} y2={h - bottom} className="v-cross" />}
          {v.s.map(([name, ys], i) => (
            <g key={name}>
              <path d={ys.map((val, k) => `${k ? 'L' : 'M'}${x(k)} ${y(val)}`).join('')} fill="none" stroke={INKS[i]} strokeWidth="2.500" strokeLinejoin="round" strokeLinecap="round" />
              {hover !== null && <circle cx={x(hover)} cy={y(ys[hover])} r="5" fill={INKS[i]} stroke="#fff" strokeWidth="2" />}
            </g>
          ))}
          {many && wide && ends.map((e) => (
            <g key={e.name}><circle cx={w - right + 14} cy={e.y} r="4" fill={INKS[e.i]} /><text x={w - right + 24} y={e.y + 4} className="v-end">{e.name}</text></g>
          ))}
        </svg>
        {hover !== null && (
          <div className="v-tip" style={x(hover) > w / 2 ? { right: w - x(hover) + 10 } : { left: x(hover) + 10 }}>
            {v.s.map(([name, ys], i) => <span key={name}><i style={{ background: INKS[i] }} />{many ? name : v.y}: <b>{ys[hover]}</b></span>)}
          </div>
        )}
      </div>
      <p className="v-axis">Up the side: {v.y}</p>
      <table className="sr"><caption>{v.y} against {v.x}</caption><tbody>{v.s.map(([name, ys]) => <tr key={name}><th scope="row">{name}</th>{ys.map((val, i) => <td key={i}>{val}</td>)}</tr>)}</tbody></table>
    </div>
  );
}

const KINDS = { flow: Flow, loop: Flow, vs: Versus, table: Table, bars: Bars, cells: Cells, heat: Heat, layers: Layers, tree: Tree, steps: Steps, plot: Plot };

export default function Visual({ v }) {
  const Kind = KINDS[v.t];
  return <figure className="visual"><Kind v={v} />{v.cap && <figcaption>{v.cap}</figcaption>}</figure>;
}
