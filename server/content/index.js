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

// The order here is the order on the site.
export const tracks = [
  python, java, javascript, sql,
  machineLearning, deepLearning, nlp, transformers, agenticAi,
  dataScience, dataAnalysis,
  systemDesign,
].map((t) => ({
  ...t,
  resources: t.resources.map(([kind, title, by, url, why]) => ({ kind, title, by, url, why })),
}));
