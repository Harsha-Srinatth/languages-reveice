// What a learner can aim for, and the subjects it needs, in the order to learn them.
// Used by the server and by the pages, so keep this file plain data.
const ai = [
  { id: 'ai-engineer', name: 'AI Engineer', blurb: 'Build apps and agents on top of language models.',
    subjects: ['python', 'git', 'llm-apps', 'machine-learning', 'deep-learning', 'nlp', 'transformers', 'rag', 'vectorless-rag', 'mcp', 'agentic-ai', 'guardrails', 'llmops', 'docker', 'cloud'] },
  { id: 'genai-engineer', name: 'Generative AI Engineer', blurb: 'Put language models into real products: prompts, search, tools and safety.',
    subjects: ['python', 'llm-apps', 'nlp', 'transformers', 'rag', 'vectorless-rag', 'mcp', 'agentic-ai', 'fine-tuning', 'guardrails', 'llmops'] },
  { id: 'agent-engineer', name: 'AI Agent Engineer', blurb: 'Build agents that plan, use tools and finish tasks safely.',
    subjects: ['python', 'git', 'llm-apps', 'mcp', 'agentic-ai', 'rag', 'vectorless-rag', 'guardrails', 'llmops', 'docker'] },
  { id: 'rag-engineer', name: 'RAG Engineer', blurb: 'Make a model answer from the documents of a company, with and without vectors.',
    subjects: ['python', 'sql', 'llm-apps', 'nlp', 'transformers', 'rag', 'vectorless-rag', 'guardrails', 'llmops', 'docker'] },
  { id: 'llm-engineer', name: 'LLM Engineer', blurb: 'Understand, train and adapt language models.',
    subjects: ['python', 'machine-learning', 'deep-learning', 'nlp', 'transformers', 'fine-tuning', 'rag', 'llmops', 'git', 'docker', 'cloud'] },
  { id: 'ml-engineer', name: 'Machine Learning Engineer', blurb: 'Train models and run them for real users.',
    subjects: ['python', 'machine-learning', 'sql', 'git', 'deep-learning', 'dsa', 'transformers', 'fine-tuning', 'llmops', 'docker', 'cloud', 'system-design'] },
  { id: 'mlops-engineer', name: 'MLOps and LLMOps Engineer', blurb: 'Test, release and watch models, so that they keep working.',
    subjects: ['python', 'git', 'linux', 'docker', 'cloud', 'machine-learning', 'llm-apps', 'llmops', 'guardrails', 'system-design'] },
  { id: 'ai-security', name: 'AI Security Engineer', blurb: 'Protect AI apps and agents from attacks and mistakes.',
    subjects: ['python', 'linux', 'llm-apps', 'rag', 'mcp', 'agentic-ai', 'guardrails', 'llmops', 'cloud'] },
  { id: 'ai-full-stack', name: 'Full-Stack AI Developer', blurb: 'Build whole web apps with AI inside.',
    subjects: ['html', 'css', 'javascript', 'git', 'react', 'nodejs', 'sql', 'typescript', 'llm-apps', 'rag', 'mcp', 'agentic-ai', 'guardrails', 'docker'] },
];

const data = [
  { id: 'data-analyst', name: 'Data Analyst', blurb: 'Answer business questions with data.',
    subjects: ['excel', 'sql', 'data-analysis', 'power-bi', 'python', 'data-science'] },
  { id: 'business-analyst', name: 'Business Analyst', blurb: 'Find out what a company needs, and support it with numbers.',
    subjects: ['excel', 'data-analysis', 'sql', 'power-bi'] },
  { id: 'bi-developer', name: 'Power BI Developer', blurb: 'Build the reports and data models that a whole company uses.',
    subjects: ['excel', 'sql', 'power-bi', 'data-analysis', 'python', 'git', 'cloud'] },
  { id: 'data-scientist', name: 'Data Scientist', blurb: 'Find patterns in data and predict what comes next.',
    subjects: ['python', 'sql', 'data-science', 'data-analysis', 'machine-learning', 'git', 'deep-learning'] },
  { id: 'data-engineer', name: 'Data Engineer', blurb: 'Move, clean and store large amounts of data.',
    subjects: ['sql', 'python', 'linux', 'git', 'docker', 'cloud', 'system-design'] },
];

const software = [
  { id: 'full-stack', name: 'Full-Stack Developer', blurb: 'Build whole websites, from the page to the database.',
    subjects: ['html', 'css', 'javascript', 'git', 'react', 'nodejs', 'sql', 'typescript', 'docker', 'system-design'] },
  { id: 'frontend', name: 'Frontend Developer', blurb: 'Build what people see and use in the browser.',
    subjects: ['html', 'css', 'javascript', 'git', 'react', 'typescript', 'dsa'] },
  { id: 'java-backend', name: 'Java Backend Developer', blurb: 'Build the services behind banks, shops and large companies.',
    subjects: ['java', 'sql', 'git', 'dsa', 'linux', 'docker', 'system-design', 'cloud'] },
  { id: 'python-backend', name: 'Python Backend Developer', blurb: 'Build the services behind websites and apps, in Python.',
    subjects: ['python', 'sql', 'git', 'dsa', 'linux', 'docker', 'system-design', 'cloud'] },
  { id: 'software-engineer', name: 'Software Engineer', blurb: 'Prepare for coding rounds and system design interviews.',
    subjects: ['python', 'dsa', 'sql', 'git', 'linux', 'system-design'] },
  { id: 'devops', name: 'DevOps Engineer', blurb: 'Release software safely and keep it running.',
    subjects: ['linux', 'git', 'docker', 'cloud', 'python', 'sql', 'system-design'] },
];

/** The goals under the headings on the pages. */
export const areas = [{ name: 'AI', roles: ai }, { name: 'Data', roles: data }, { name: 'Software', roles: software }];
export const roles = areas.flatMap((a) => a.roles);

export const roleById = (id) => roles.find((r) => r.id === id);
