// What a learner can aim for, and the subjects it needs, in the order to learn them.
// `also` holds other names people search for. Used by the server and by the pages, so keep this file plain data.
const ai = [
  { id: 'ai-engineer', name: 'AI Engineer', blurb: 'Build apps and agents on top of language models.', also: 'artificial intelligence developer',
    subjects: ['python', 'git', 'llm-apps', 'machine-learning', 'deep-learning', 'nlp', 'transformers', 'rag', 'vectorless-rag', 'mcp', 'agentic-ai', 'guardrails', 'llmops', 'docker', 'cloud'] },
  { id: 'genai-engineer', name: 'Generative AI Engineer', blurb: 'Put language models into real products: prompts, search, tools and safety.', also: 'genai gen ai developer chatgpt',
    subjects: ['python', 'llm-apps', 'nlp', 'transformers', 'rag', 'vectorless-rag', 'mcp', 'agentic-ai', 'fine-tuning', 'guardrails', 'llmops'] },
  { id: 'agent-engineer', name: 'AI Agent Engineer', blurb: 'Build agents that plan, use tools and finish tasks safely.', also: 'agentic automation',
    subjects: ['python', 'git', 'llm-apps', 'mcp', 'agentic-ai', 'rag', 'vectorless-rag', 'guardrails', 'llmops', 'docker'] },
  { id: 'rag-engineer', name: 'RAG Engineer', blurb: 'Make a model answer from the documents of a company, with and without vectors.', also: 'retrieval search vector',
    subjects: ['python', 'sql', 'llm-apps', 'nlp', 'transformers', 'rag', 'vectorless-rag', 'guardrails', 'llmops', 'docker'] },
  { id: 'prompt-engineer', name: 'Prompt Engineer', blurb: 'Get reliable answers from a model, and prove it with tests.', also: 'chatgpt prompting',
    subjects: ['llm-apps', 'transformers', 'rag', 'mcp', 'agentic-ai', 'guardrails', 'llmops', 'python'] },
  { id: 'llm-engineer', name: 'LLM Engineer', blurb: 'Understand, train and adapt language models.', also: 'large language model',
    subjects: ['python', 'machine-learning', 'deep-learning', 'nlp', 'transformers', 'fine-tuning', 'rag', 'llmops', 'git', 'docker', 'cloud'] },
  { id: 'ml-engineer', name: 'Machine Learning Engineer', blurb: 'Train models and run them for real users.', also: 'ml developer',
    subjects: ['python', 'machine-learning', 'sql', 'git', 'deep-learning', 'dsa', 'transformers', 'fine-tuning', 'llmops', 'docker', 'cloud', 'system-design'] },
  { id: 'nlp-engineer', name: 'NLP Engineer', blurb: 'Teach computers to read, sort and search text.', also: 'natural language processing',
    subjects: ['python', 'machine-learning', 'nlp', 'deep-learning', 'transformers', 'fine-tuning', 'rag', 'vectorless-rag', 'git', 'docker'] },
  { id: 'mlops-engineer', name: 'MLOps and LLMOps Engineer', blurb: 'Test, release and watch models, so that they keep working.', also: 'machine learning operations',
    subjects: ['python', 'git', 'linux', 'docker', 'cloud', 'machine-learning', 'llm-apps', 'llmops', 'guardrails', 'system-design'] },
  { id: 'ai-security', name: 'AI Security Engineer', blurb: 'Protect AI apps and agents from attacks and mistakes.', also: 'ai safety red team',
    subjects: ['python', 'linux', 'cyber-security', 'llm-apps', 'rag', 'mcp', 'agentic-ai', 'guardrails', 'llmops', 'cloud'] },
  { id: 'ai-full-stack', name: 'Full-Stack AI Developer', blurb: 'Build whole web apps with AI inside.', also: 'fullstack',
    subjects: ['html', 'css', 'javascript', 'git', 'react', 'nodejs', 'sql', 'typescript', 'llm-apps', 'rag', 'mcp', 'agentic-ai', 'guardrails', 'docker'] },
  { id: 'ai-product-manager', name: 'AI Product Manager', blurb: 'Decide what to build with AI, and measure if it works.', also: 'pm product owner',
    subjects: ['llm-apps', 'rag', 'agentic-ai', 'guardrails', 'llmops', 'data-analysis', 'excel'] },
];

const data = [
  { id: 'data-analyst', name: 'Data Analyst', blurb: 'Answer business questions with data.', also: 'reporting mis analytics',
    subjects: ['excel', 'sql', 'data-analysis', 'power-bi', 'python', 'data-science'] },
  { id: 'business-analyst', name: 'Business Analyst', blurb: 'Find out what a company needs, and support it with numbers.', also: 'ba mis',
    subjects: ['excel', 'data-analysis', 'sql', 'power-bi'] },
  { id: 'bi-developer', name: 'Power BI Developer', blurb: 'Build the reports and data models that a whole company uses.', also: 'business intelligence dashboard tableau',
    subjects: ['excel', 'sql', 'power-bi', 'data-analysis', 'python', 'git', 'cloud'] },
  { id: 'product-analyst', name: 'Product Analyst', blurb: 'Find out what people do in an app, and test what makes it better.', also: 'growth experiments ab test marketing analyst',
    subjects: ['sql', 'data-analysis', 'excel', 'python', 'data-science', 'power-bi'] },
  { id: 'data-scientist', name: 'Data Scientist', blurb: 'Find patterns in data and predict what comes next.', also: 'statistics research',
    subjects: ['python', 'sql', 'data-science', 'data-analysis', 'machine-learning', 'git', 'deep-learning'] },
  { id: 'data-engineer', name: 'Data Engineer', blurb: 'Move, clean and store large amounts of data.', also: 'etl pipeline big data',
    subjects: ['sql', 'python', 'linux', 'git', 'docker', 'cloud', 'system-design'] },
  { id: 'analytics-engineer', name: 'Analytics Engineer', blurb: 'Turn raw tables into clean ones that every report can trust.', also: 'dbt data modeling warehouse',
    subjects: ['sql', 'data-analysis', 'python', 'git', 'power-bi', 'cloud'] },
  { id: 'database-developer', name: 'Database Developer', blurb: 'Design tables, write fast queries and keep data safe.', also: 'dba administrator sql developer postgres mysql',
    subjects: ['sql', 'linux', 'python', 'git', 'docker', 'cloud', 'system-design'] },
];

const web = [
  { id: 'web-developer', name: 'Web Developer', blurb: 'Build your first websites. A good start without any experience.', also: 'website designer beginner',
    subjects: ['html', 'css', 'javascript', 'git', 'react'] },
  { id: 'frontend', name: 'Frontend Developer', blurb: 'Build what people see and use in the browser.', also: 'react developer ui developer',
    subjects: ['html', 'css', 'javascript', 'git', 'react', 'typescript', 'dsa'] },
  { id: 'full-stack', name: 'Full-Stack Developer', blurb: 'Build whole websites, from the page to the database.', also: 'fullstack',
    subjects: ['html', 'css', 'javascript', 'git', 'react', 'nodejs', 'sql', 'typescript', 'testing', 'docker', 'system-design'] },
  { id: 'mern', name: 'MERN Stack Developer', blurb: 'Build whole apps with JavaScript only: React in front, Node.js behind.', also: 'mongodb express fullstack full stack',
    subjects: ['html', 'css', 'javascript', 'react', 'nodejs', 'git', 'typescript', 'dsa', 'docker'] },
  { id: 'java-full-stack', name: 'Java Full-Stack Developer', blurb: 'Build the page in React and the service in Java.', also: 'fullstack spring',
    subjects: ['java', 'sql', 'html', 'css', 'javascript', 'git', 'react', 'dsa', 'docker', 'system-design'] },
  { id: 'python-full-stack', name: 'Python Full-Stack Developer', blurb: 'Build the page in React and the service in Python.', also: 'fullstack django flask fastapi',
    subjects: ['python', 'sql', 'html', 'css', 'javascript', 'git', 'react', 'dsa', 'docker', 'system-design'] },
];

const software = [
  { id: 'software-engineer', name: 'Software Engineer', blurb: 'Prepare for coding rounds and system design interviews.', also: 'sde software developer programmer',
    subjects: ['python', 'dsa', 'sql', 'git', 'linux', 'testing', 'system-design'] },
  { id: 'java-backend', name: 'Java Backend Developer', blurb: 'Build the services behind banks, shops and large companies.', also: 'spring core java developer',
    subjects: ['java', 'sql', 'git', 'dsa', 'testing', 'linux', 'docker', 'system-design', 'cloud'] },
  { id: 'python-backend', name: 'Python Backend Developer', blurb: 'Build the services behind websites and apps, in Python.', also: 'python developer django flask fastapi',
    subjects: ['python', 'sql', 'git', 'dsa', 'testing', 'linux', 'docker', 'system-design', 'cloud'] },
  { id: 'nodejs-backend', name: 'Node.js Backend Developer', blurb: 'Build the services behind websites and apps, in JavaScript.', also: 'node express javascript developer api',
    subjects: ['javascript', 'nodejs', 'sql', 'git', 'typescript', 'dsa', 'testing', 'linux', 'docker', 'system-design', 'cloud'] },
  { id: 'qa-engineer', name: 'QA Engineer (Software Tester)', blurb: 'Find mistakes before users do. A good way into tech without much code.', also: 'quality assurance manual tester testing',
    subjects: ['testing', 'sql', 'git', 'python', 'linux'] },
  { id: 'test-automation', name: 'Test Automation Engineer', blurb: 'Write programs that test other programs, on every change.', also: 'sdet selenium playwright automation tester qa',
    subjects: ['python', 'testing', 'git', 'sql', 'javascript', 'dsa', 'linux', 'docker'] },
  { id: 'solutions-architect', name: 'Solutions Architect', blurb: 'Plan how the parts of a large system work together.', also: 'cloud architect technical lead',
    subjects: ['system-design', 'networking', 'cloud', 'docker', 'linux', 'sql', 'git', 'python'] },
];

const cloud = [
  { id: 'security-analyst', name: 'Cyber Security Analyst', blurb: 'Watch for attacks, find out what happened, and stop it.', also: 'soc analyst information security cybersecurity infosec siem',
    subjects: ['networking', 'cyber-security', 'linux', 'python', 'sql', 'cloud'] },
  { id: 'ethical-hacker', name: 'Ethical Hacker (Penetration Tester)', blurb: 'Test systems with permission, and show how to repair them.', also: 'pentester pen test bug bounty red team offensive security ceh cybersecurity',
    subjects: ['networking', 'linux', 'cyber-security', 'python', 'html', 'javascript', 'sql', 'nodejs', 'cloud'] },
  { id: 'devsecops', name: 'DevSecOps Engineer', blurb: 'Build security into every release, without slowing the team down.', also: 'application security appsec cloud security cybersecurity',
    subjects: ['linux', 'git', 'networking', 'cyber-security', 'docker', 'cloud', 'python', 'testing', 'system-design'] },
  { id: 'devops', name: 'DevOps Engineer', blurb: 'Release software safely and keep it running.', also: 'ci cd kubernetes release',
    subjects: ['linux', 'git', 'networking', 'docker', 'cloud', 'python', 'sql', 'system-design'] },
  { id: 'cloud-engineer', name: 'Cloud Engineer', blurb: 'Set up servers, storage and networks in the cloud.', also: 'aws azure gcp',
    subjects: ['linux', 'networking', 'cloud', 'docker', 'git', 'python', 'system-design'] },
  { id: 'sre', name: 'Site Reliability Engineer', blurb: 'Keep large systems running, and find out quickly why one stopped.', also: 'sre platform engineer production',
    subjects: ['linux', 'networking', 'python', 'docker', 'cloud', 'system-design', 'git', 'sql'] },
  { id: 'network-engineer', name: 'Network Engineer', blurb: 'Connect offices, servers and the cloud, and find out why something does not arrive.', also: 'ccna cisco routing switching noc administrator',
    subjects: ['networking', 'linux', 'cyber-security', 'python', 'cloud', 'git'] },
  { id: 'support-engineer', name: 'IT Support Engineer', blurb: 'Help people when their computer, account or network does not work.', also: 'technical support help desk desktop system administrator',
    subjects: ['networking', 'linux', 'excel', 'sql', 'python'] },
];

/** The goals under the tabs of the goals page. */
export const areas = [
  { id: 'ai', name: 'AI', roles: ai }, { id: 'data', name: 'Data', roles: data }, { id: 'web', name: 'Web', roles: web },
  { id: 'software', name: 'Software', roles: software }, { id: 'cloud', name: 'Cloud and security', roles: cloud },
];
export const roles = areas.flatMap((a) => a.roles);
export const roleById = (id) => roles.find((r) => r.id === id);

/** Shown first, on the home page and the goals page. */
export const popular = ['ai-engineer', 'data-analyst', 'full-stack', 'software-engineer', 'genai-engineer', 'java-full-stack', 'data-scientist', 'devops'].map(roleById);

const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** Goals that fit what somebody typed. A fitting name comes before a fitting subject, and popular goals come first. */
export function findRoles(text) {
  const words = plain(text).split(' ').filter(Boolean);
  if (!words.length) return [];
  const hits = (where) => words.every((w) => ` ${plain(where)}`.includes(` ${w}`));
  const rank = (r) => (hits(r.name) ? 0 : hits(`${r.name} ${r.also}`) ? 1 : hits(`${r.name} ${r.also} ${r.subjects.join(' ')}`) ? 2 : 3);
  return [...new Set([...popular, ...roles])].map((r) => [rank(r), r]).filter(([n]) => n < 3).sort((a, b) => a[0] - b[0]).map(([, r]) => r);
}
