// Practice that never runs out. After the written lessons, every day gets one new medium and one new hard question.
// A day's questions are the same for every learner and are stored the first time someone reaches that day.
import { toQuestion } from '../build.js';
import { Retry, random } from './kit.js';
import python from './python.js';
import java from './java.js';
import javascript from './javascript.js';
import sql from './sql.js';
import machineLearning from './machine-learning.js';
import deepLearning from './deep-learning.js';
import nlp from './nlp.js';
import transformers from './transformers.js';
import agenticAi from './agentic-ai.js';
import dataScience from './data-science.js';
import dataAnalysis from './data-analysis.js';
import systemDesign from './system-design.js';
import html from './html.js';
import css from './css.js';
import typescript from './typescript.js';
import react from './react.js';
import nodejs from './nodejs.js';
import git from './git.js';
import linux from './linux.js';
import docker from './docker.js';
import cloud from './cloud.js';
import dsa from './dsa.js';
import rag from './rag.js';
import vectorlessRag from './vectorless-rag.js';
import mcp from './mcp.js';
import guardrails from './guardrails.js';
import llmApps from './llm-apps.js';
import llmops from './llmops.js';
import fineTuning from './fine-tuning.js';
import excel from './excel.js';
import powerBi from './power-bi.js';
import testing from './testing.js';
import networking from './networking.js';
import cyberSecurity from './cyber-security.js';

export const practice = {
  python: { lang: 'python', makers: python },
  java: { lang: 'java', makers: java },
  javascript: { lang: 'javascript', makers: javascript },
  sql: { lang: 'sql', makers: sql },
  'machine-learning': { lang: 'python', makers: machineLearning },
  'deep-learning': { lang: 'python', makers: deepLearning },
  nlp: { lang: 'python', makers: nlp },
  transformers: { lang: 'python', makers: transformers },
  'agentic-ai': { lang: 'python', makers: agenticAi },
  'data-science': { lang: 'python', makers: dataScience },
  'data-analysis': { lang: 'sql', makers: dataAnalysis },
  'system-design': { lang: 'text', makers: systemDesign },
  html: { lang: 'html', makers: html },
  css: { lang: 'css', makers: css },
  typescript: { lang: 'typescript', makers: typescript },
  react: { lang: 'jsx', makers: react },
  nodejs: { lang: 'javascript', makers: nodejs },
  git: { lang: 'bash', makers: git },
  linux: { lang: 'bash', makers: linux },
  docker: { lang: 'bash', makers: docker },
  cloud: { lang: 'bash', makers: cloud },
  dsa: { lang: 'python', makers: dsa },
  rag: { lang: 'python', makers: rag },
  'vectorless-rag': { lang: 'python', makers: vectorlessRag },
  mcp: { lang: 'python', makers: mcp },
  guardrails: { lang: 'python', makers: guardrails },
  'llm-apps': { lang: 'python', makers: llmApps },
  llmops: { lang: 'python', makers: llmops },
  'fine-tuning': { lang: 'python', makers: fineTuning },
  excel: { lang: 'excel', makers: excel },
  'power-bi': { lang: 'dax', makers: powerBi },
  testing: { lang: 'python', makers: testing },
  networking: { lang: 'python', makers: networking },
  'cyber-security': { lang: 'python', makers: cyberSecurity },
};

const LEVELS = ['medium', 'hard'];
const TRIES = 400;

// Every maker gets a turn before any repeats. Hard ones move by one each round, so the daily pairs change.
const turn = (day, count, slot) => (day + slot * Math.floor(day / count)) % count;

function draw(maker, seed, seen) {
  let last;
  for (let i = 0; i < TRIES; i++) {
    try { last = maker.make(random(`${seed}/${i}`)); } catch (err) { if (err instanceof Retry) continue; throw err; }
    const key = `${last.k[0]}|${last.k[1]}`;
    if (!seen.has(key)) { seen.add(key); return last; }
  }
  if (!last) throw new Error(`No clear question for ${seed}`);
  return last;
}

/** What one maker gives on its first `turns` turns. Starting from the first one is how it avoids asking a check twice. */
export function questionsFrom(trackId, maker, turns) {
  const seen = new Set();
  return Array.from({ length: turns }, (_, i) => draw(maker, `${trackId}/${maker.id}/${i}`, seen));
}

/** The new questions for one day. */
export function practiceFor(trackId, day) {
  const { lang, makers } = practice[trackId];
  return LEVELS.map((level, slot) => {
    const group = makers.filter((m) => m.level === level);
    const at = turn(day, group.length, slot);
    let turns = 0;
    for (let d = 1; d <= day; d++) if (turn(d, group.length, slot) === at) turns++;
    const q = questionsFrom(trackId, group[at], turns).at(-1);
    return { ...toQuestion({ id: trackId, lang }, level, { ...q, id: `day${day}-${group[at].id}` }), day, slot: slot + 1 };
  });
}
