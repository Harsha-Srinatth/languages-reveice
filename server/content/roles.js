// What a learner can aim for, and the subjects it needs, in the order to learn them.
// Used by the server and by the pages, so keep this file plain data.
export const roles = [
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
  { id: 'data-analyst', name: 'Data Analyst', blurb: 'Answer business questions with data.',
    subjects: ['excel', 'sql', 'data-analysis', 'power-bi', 'python', 'data-science'] },
  { id: 'data-scientist', name: 'Data Scientist', blurb: 'Find patterns in data and predict what comes next.',
    subjects: ['python', 'sql', 'data-science', 'data-analysis', 'machine-learning', 'git', 'deep-learning'] },
  { id: 'data-engineer', name: 'Data Engineer', blurb: 'Move, clean and store large amounts of data.',
    subjects: ['sql', 'python', 'linux', 'git', 'docker', 'cloud', 'system-design'] },
  { id: 'ml-engineer', name: 'Machine Learning Engineer', blurb: 'Train models and run them for real users.',
    subjects: ['python', 'machine-learning', 'sql', 'git', 'deep-learning', 'dsa', 'transformers', 'fine-tuning', 'llmops', 'docker', 'cloud', 'system-design'] },
  { id: 'ai-engineer', name: 'AI Engineer', blurb: 'Build apps and agents on top of language models.',
    subjects: ['python', 'git', 'llm-apps', 'machine-learning', 'deep-learning', 'nlp', 'transformers', 'rag', 'vectorless-rag', 'mcp', 'agentic-ai', 'guardrails', 'llmops', 'docker', 'cloud'] },
  { id: 'devops', name: 'DevOps Engineer', blurb: 'Release software safely and keep it running.',
    subjects: ['linux', 'git', 'docker', 'cloud', 'python', 'sql', 'system-design'] },
];

export const roleById = (id) => roles.find((r) => r.id === id);
