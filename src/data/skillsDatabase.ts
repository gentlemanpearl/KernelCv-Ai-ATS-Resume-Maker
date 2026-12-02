import type { SelectedSkills } from '@/types'

export interface SkillCategory {
  id: string
  name: string
  description: string
  skills: string[]
}

export interface Domain {
  id: string
  name: string
  icon: string
  color: string
  categories: SkillCategory[]
}

export const skillsDatabase: Domain[] = [
  {
    id: 'technology',
    name: 'Technology',
    icon: '/icons/Technology.png',
    color: 'blue',
    categories: [
      {
        id: 'languages',
        name: 'Languages',
        description: 'Programming and scripting languages',
        skills: ['JavaScript', 'TypeScript', 'Python', 'Java', 'C#', 'C++', 'Go', 'Rust', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Scala', 'Dart', 'Elixir', 'Haskell', 'Perl', 'R', 'Shell/Bash', 'Objective-C']
      },
      {
        id: 'frontend',
        name: 'Frontend',
        description: 'Frontend frameworks and libraries',
        skills: ['React', 'Angular', 'Vue.js', 'Svelte', 'Next.js', 'Nuxt.js', 'Gatsby', 'Remix', 'Astro', 'jQuery', 'Bootstrap', 'Tailwind CSS', 'Material-UI', 'Ant Design', 'Chakra UI', 'Styled Components', 'Sass/SCSS', 'Less', 'HTML5', 'CSS3', 'Redux', 'Webpack', 'Vite', 'Parcel']
      },
      {
        id: 'backend',
        name: 'Backend',
        description: 'Backend frameworks and tools',
        skills: ['Node.js', 'Express', 'NestJS', 'Django', 'Flask', 'FastAPI', 'Spring Boot', 'ASP.NET Core', 'Ruby on Rails', 'Laravel', 'Symfony', 'Phoenix', 'Gin', 'Echo', 'Actix']
      },
      {
        id: 'mobile',
        name: 'Mobile',
        description: 'Mobile development frameworks',
        skills: ['React Native', 'Flutter', 'Swift/iOS', 'Kotlin/Android', 'Ionic', 'Xamarin', 'Capacitor', 'Cordova']
      },
      {
        id: 'databases',
        name: 'Databases',
        description: 'Database systems and tools',
        skills: ['MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'Elasticsearch', 'Cassandra', 'DynamoDB', 'Oracle', 'SQL Server', 'MariaDB', 'Neo4j', 'CouchDB', 'Firebase', 'Supabase', 'PlanetScale']
      },
      {
        id: 'devops',
        name: 'DevOps/Cloud',
        description: 'DevOps and cloud platforms',
        skills: ['AWS', 'Azure', 'Google Cloud', 'Docker', 'Kubernetes', 'Linux', 'CI/CD', 'Jenkins', 'GitLab CI/CD', 'GitHub Actions', 'Terraform', 'Ansible', 'CircleCI', 'Travis CI', 'Nginx', 'Apache', 'Vercel', 'Netlify', 'Heroku', 'Railway']
      },
      {
        id: 'tools',
        name: 'Tools',
        description: 'Development tools and IDEs',
        skills: ['Git', 'VS Code', 'IntelliJ', 'WebStorm', 'Postman', 'Insomnia', 'Figma', 'Slack', 'Jira', 'Confluence', 'Trello', 'Linear', 'Notion']
      },
      {
        id: 'testing',
        name: 'Testing',
        description: 'Testing frameworks and tools',
        skills: ['Jest', 'Mocha', 'Cypress', 'Selenium', 'Playwright', 'JUnit', 'PyTest', 'TestNG', 'Puppeteer', 'Vitest', 'React Testing Library']
      },
      {
        id: 'api',
        name: 'API',
        description: 'API technologies',
        skills: ['REST', 'REST APIs', 'GraphQL', 'gRPC', 'WebSocket', 'tRPC', 'OpenAPI/Swagger', 'Protobuf']
      },
      {
        id: 'architecture',
        name: 'Architecture',
        description: 'Software architecture patterns',
        skills: ['Microservices', 'Serverless', 'Event-Driven', 'Domain-Driven Design', 'CQRS', 'Clean Architecture', 'Hexagonal Architecture', 'MVC', 'MVVM', 'System Design']
      },
      {
        id: 'emerging',
        name: 'Emerging Tech',
        description: 'Emerging technologies',
        skills: ['WebAssembly', 'Edge Computing', 'Blockchain', 'Web3', 'AI/ML Integration', 'Quantum Computing', '5G', 'IoT']
      }
    ]
  },
  {
    id: 'cybersecurity',
    name: 'Cybersecurity',
    icon: '/icons/cyber-criminal.png',
    color: 'red',
    categories: [
      {
        id: 'tools',
        name: 'Tools',
        description: 'Security testing tools',
        skills: ['Nmap', 'Metasploit', 'Wireshark', 'Burp Suite', 'Kali Linux', 'Nessus', 'Snort', 'Splunk', 'QRadar']
      },
      {
        id: 'certifications',
        name: 'Certifications',
        description: 'Security certifications',
        skills: ['CISSP', 'CEH', 'OSCP', 'CompTIA Security+', 'CISM', 'GIAC', 'CISA']
      },
      {
        id: 'concepts',
        name: 'Concepts',
        description: 'Security concepts and practices',
        skills: ['Penetration Testing', 'Threat Analysis', 'Incident Response', 'Forensics', 'Vulnerability Assessment']
      },
      {
        id: 'frameworks',
        name: 'Frameworks',
        description: 'Security frameworks and standards',
        skills: ['NIST', 'ISO 27001', 'OWASP', 'Zero Trust', 'CIS Controls']
      }
    ]
  },
  {
    id: 'datascience',
    name: 'Data Science & AI',
    icon: '/icons/exploratory-analysis.png',
    color: 'purple',
    categories: [
      {
        id: 'languages',
        name: 'Languages',
        description: 'Data science languages',
        skills: ['Python', 'R', 'SQL', 'Julia', 'Scala', 'MATLAB']
      },
      {
        id: 'tools',
        name: 'Tools',
        description: 'Data analysis and visualization tools',
        skills: ['Jupyter', 'Pandas', 'NumPy', 'Matplotlib', 'Tableau', 'Power BI', 'Apache Spark', 'Hadoop']
      },
      {
        id: 'mlai',
        name: 'ML/AI',
        description: 'Machine learning and AI frameworks',
        skills: ['TensorFlow', 'PyTorch', 'Scikit-learn', 'Keras', 'OpenCV', 'Hugging Face', 'LangChain', 'LLMs', 'Prompt Engineering', 'OpenAI API']
      },
      {
        id: 'concepts',
        name: 'Concepts',
        description: 'Data science concepts',
        skills: ['Machine Learning', 'Deep Learning', 'NLP', 'Computer Vision', 'MLOps', 'Feature Engineering']
      }
    ]
  },
  {
    id: 'productmanagement',
    name: 'Product Management',
    icon: '/icons/offer.png',
    color: 'green',
    categories: [
      {
        id: 'tools',
        name: 'Tools',
        description: 'Product management tools',
        skills: ['Jira', 'Confluence', 'Miro', 'Figma', 'Productboard', 'Aha!', 'Mixpanel', 'Amplitude']
      },
      {
        id: 'methodologies',
        name: 'Methodologies',
        description: 'Product methodologies',
        skills: ['Agile', 'Scrum', 'Kanban', 'Lean', 'Design Thinking', 'Jobs-to-be-Done']
      },
      {
        id: 'skills',
        name: 'Skills',
        description: 'Core PM skills',
        skills: ['Roadmapping', 'User Research', 'A/B Testing', 'Analytics', 'Stakeholder Management', 'PRD Writing']
      },
      {
        id: 'metrics',
        name: 'Metrics',
        description: 'Product metrics',
        skills: ['KPIs', 'OKRs', 'NPS', 'CSAT', 'Retention', 'Churn', 'LTV', 'CAC']
      }
    ]
  },
  {
    id: 'design',
    name: 'Design (UI/UX)',
    icon: '/icons/designer.png',
    color: 'pink',
    categories: [
      {
        id: 'tools',
        name: 'Tools',
        description: 'Design tools',
        skills: ['Figma', 'Adobe XD', 'Sketch', 'Photoshop', 'Illustrator', 'InVision', 'Framer', 'Principle']
      },
      {
        id: 'concepts',
        name: 'Concepts',
        description: 'Design concepts',
        skills: ['User Research', 'Wireframing', 'Prototyping', 'Design Systems', 'Usability Testing']
      },
      {
        id: 'skills',
        name: 'Skills',
        description: 'Design skills',
        skills: ['Typography', 'Color Theory', 'Information Architecture', 'Accessibility', 'Visual Design']
      },
      {
        id: 'frameworks',
        name: 'Frameworks',
        description: 'Design frameworks',
        skills: ['Material Design', 'Atomic Design', 'Design Tokens', 'iOS HIG', 'Fluent Design']
      }
    ]
  },
  {
    id: 'architecture',
    name: 'Architecture',
    icon: '/icons/design.png',
    color: 'gray',
    categories: [
      {
        id: 'software',
        name: 'Software',
        description: 'Architecture software',
        skills: ['AutoCAD', 'Revit', 'SketchUp', 'Rhino', 'ArchiCAD', 'Lumion', '3ds Max', 'V-Ray']
      },
      {
        id: 'concepts',
        name: 'Concepts',
        description: 'Architecture concepts',
        skills: ['BIM', 'Sustainable Design', 'Urban Planning', '3D Modeling', 'LEED']
      },
      {
        id: 'skills',
        name: 'Skills',
        description: 'Architecture skills',
        skills: ['Rendering', 'Construction Documents', 'Building Codes', 'Site Analysis', 'Cost Estimation']
      },
      {
        id: 'emerging',
        name: 'Emerging',
        description: 'Emerging architecture tech',
        skills: ['Parametric Design', 'VR/AR', 'Digital Fabrication', 'Generative Design']
      }
    ]
  },
  {
    id: 'marketing',
    name: 'Marketing & SEO',
    icon: '/icons/social-media.png',
    color: 'orange',
    categories: [
      {
        id: 'tools',
        name: 'Tools',
        description: 'Marketing tools',
        skills: ['Google Analytics', 'Google Ads', 'Meta Ads', 'HubSpot', 'Mailchimp', 'SEMrush', 'Ahrefs', 'Moz']
      },
      {
        id: 'channels',
        name: 'Channels',
        description: 'Marketing channels',
        skills: ['SEO', 'SEM', 'Social Media', 'Email', 'Content', 'Influencer', 'Affiliate', 'Display']
      },
      {
        id: 'skills',
        name: 'Skills',
        description: 'Marketing skills',
        skills: ['Copywriting', 'A/B Testing', 'Conversion Optimization', 'Analytics', 'Campaign Management']
      },
      {
        id: 'concepts',
        name: 'Concepts',
        description: 'Marketing concepts',
        skills: ['Growth Hacking', 'Funnel Optimization', 'Marketing Automation', 'Attribution']
      }
    ]
  },
  {
    id: 'finance',
    name: 'Finance & Accounting',
    icon: '/icons/budget.png',
    color: 'yellow',
    categories: [
      {
        id: 'software',
        name: 'Software',
        description: 'Finance software',
        skills: ['Excel', 'SAP', 'QuickBooks', 'Tally', 'Oracle Financials', 'Power BI', 'Xero', 'FreshBooks']
      },
      {
        id: 'skills',
        name: 'Skills',
        description: 'Finance skills',
        skills: ['Financial Modeling', 'Budgeting', 'Forecasting', 'Auditing', 'Tax Planning', 'Valuation']
      },
      {
        id: 'concepts',
        name: 'Concepts',
        description: 'Finance concepts',
        skills: ['GAAP', 'IFRS', 'Financial Analysis', 'Risk Management', 'Treasury Management']
      },
      {
        id: 'certifications',
        name: 'Certifications',
        description: 'Finance certifications',
        skills: ['CPA', 'CFA', 'CMA', 'ACCA', 'FRM', 'CIA']
      }
    ]
  },
  {
    id: 'content',
    name: 'Content & Media',
    icon: '/icons/creative.png',
    color: 'indigo',
    categories: [
      {
        id: 'tools',
        name: 'Tools',
        description: 'Content creation tools',
        skills: ['WordPress', 'Adobe Suite', 'Final Cut Pro', 'Premiere Pro', 'Graphic Design Tools', 'DaVinci Resolve']
      },
      {
        id: 'skills',
        name: 'Skills',
        description: 'Content skills',
        skills: ['Content Writing', 'Video Editing', 'Podcasting', 'Social Media Management', 'Photography']
      },
      {
        id: 'seo',
        name: 'SEO',
        description: 'SEO skills',
        skills: ['Keyword Research', 'On-Page SEO', 'Link Building', 'Content Strategy', 'Technical SEO']
      },
      {
        id: 'platforms',
        name: 'Platforms',
        description: 'Content platforms',
        skills: ['YouTube', 'Medium', 'Substack', 'LinkedIn', 'Instagram', 'TikTok', 'Twitter/X']
      }
    ]
  },
  {
    id: 'education',
    name: 'Education & Training',
    icon: '/icons/book.png',
    color: 'teal',
    categories: [
      {
        id: 'platforms',
        name: 'Platforms',
        description: 'Education platforms',
        skills: ['Moodle', 'Instructure', 'Blackboard', 'Google Classroom', 'Zoom', 'Microsoft Teams']
      },
      {
        id: 'skills',
        name: 'Skills',
        description: 'Teaching skills',
        skills: ['Curriculum Design', 'Instructional Design', 'Assessment', 'Facilitation', 'E-Learning']
      },
      {
        id: 'tools',
        name: 'Tools',
        description: 'Education tools',
        skills: ['Kahoot', 'Mentimeter', 'Articulate', 'Camtasia', 'Screencast-O-Matic', 'Loom']
      },
      {
        id: 'concepts',
        name: 'Concepts',
        description: 'Education concepts',
        skills: ['Learning Theories', 'Differentiation', 'EdTech', 'Online Teaching', 'Gamification']
      }
    ]
  }
]

/** Curated ATS-required skills per domain (hiring-screen keywords, not every chip). */
export const requiredSkillsByDomain: Record<string, Record<string, string[]>> = {
  technology: {
    languages: ['JavaScript', 'TypeScript', 'Python'],
    frontend: ['React', 'Next.js', 'Tailwind CSS', 'HTML5', 'CSS3', 'Redux'],
    backend: ['Node.js', 'Express'],
    databases: ['PostgreSQL', 'MongoDB', 'Redis'],
    devops: ['AWS', 'Docker', 'Kubernetes', 'Linux', 'CI/CD', 'GitHub Actions', 'Terraform'],
    tools: ['Git', 'VS Code', 'Postman', 'Jira'],
    testing: ['Jest', 'Playwright', 'Cypress'],
    api: ['REST', 'REST APIs', 'GraphQL'],
    architecture: ['Microservices', 'Clean Architecture', 'System Design'],
  },
  cybersecurity: {
    tools: ['Wireshark', 'Burp Suite', 'Nmap', 'Metasploit', 'Splunk'],
    certifications: ['CompTIA Security+', 'CISSP'],
    concepts: ['Penetration Testing', 'Incident Response', 'Vulnerability Assessment'],
    frameworks: ['NIST', 'OWASP', 'Zero Trust'],
  },
  datascience: {
    languages: ['Python', 'SQL', 'R'],
    tools: ['Pandas', 'NumPy', 'Tableau', 'Power BI', 'Jupyter'],
    mlai: ['TensorFlow', 'PyTorch', 'Scikit-learn', 'LangChain', 'LLMs'],
    concepts: ['Machine Learning', 'NLP', 'MLOps'],
  },
  productmanagement: {
    tools: ['Jira', 'Figma', 'Mixpanel', 'Amplitude'],
    methodologies: ['Agile', 'Scrum', 'Kanban'],
    skills: ['Roadmapping', 'User Research', 'A/B Testing', 'Stakeholder Management'],
    metrics: ['KPIs', 'OKRs', 'Retention'],
  },
  design: {
    tools: ['Figma', 'Adobe XD', 'Photoshop', 'Illustrator'],
    concepts: ['User Research', 'Wireframing', 'Prototyping', 'Design Systems'],
    skills: ['Typography', 'Accessibility', 'Visual Design'],
    frameworks: ['Material Design', 'Atomic Design'],
  },
  architecture: {
    software: ['AutoCAD', 'Revit', 'SketchUp'],
    concepts: ['BIM', 'Sustainable Design', '3D Modeling'],
    skills: ['Rendering', 'Construction Documents', 'Building Codes'],
    emerging: ['Parametric Design', 'VR/AR'],
  },
  marketing: {
    tools: ['Google Analytics', 'Google Ads', 'HubSpot', 'SEMrush'],
    channels: ['SEO', 'SEM', 'Social Media', 'Email', 'Content'],
    skills: ['Copywriting', 'A/B Testing', 'Conversion Optimization'],
    concepts: ['Growth Hacking', 'Marketing Automation'],
  },
  finance: {
    software: ['Excel', 'SAP', 'QuickBooks', 'Power BI'],
    skills: ['Financial Modeling', 'Budgeting', 'Forecasting', 'Financial Analysis'],
    concepts: ['GAAP', 'IFRS', 'Risk Management'],
    certifications: ['CPA', 'CFA'],
  },
  content: {
    tools: ['WordPress', 'Adobe Suite', 'Premiere Pro'],
    skills: ['Content Writing', 'Video Editing', 'Social Media Management'],
    seo: ['Keyword Research', 'On-Page SEO', 'Content Strategy'],
    platforms: ['YouTube', 'LinkedIn', 'Instagram'],
  },
  education: {
    platforms: ['Google Classroom', 'Zoom', 'Microsoft Teams'],
    skills: ['Curriculum Design', 'Instructional Design', 'E-Learning'],
    tools: ['Kahoot', 'Articulate', 'Loom'],
    concepts: ['EdTech', 'Online Teaching', 'Gamification'],
  },
}

export function hasAnySelectedSkills(selected?: SelectedSkills): boolean {
  if (!selected) return false
  return Object.values(selected).some((domain) =>
    Object.values(domain).some(
      (category) => (category.predefined?.length || 0) + (category.custom?.length || 0) > 0
    )
  )
}

export function buildRequiredSelectedSkills(domainId: string = 'technology'): SelectedSkills {
  const required = requiredSkillsByDomain[domainId] || requiredSkillsByDomain.technology
  const domainSkills: SelectedSkills[string] = {}
  Object.entries(required).forEach(([categoryId, skills]) => {
    domainSkills[categoryId] = { predefined: [...skills], custom: [] }
  })
  return { [domainId]: domainSkills }
}

export function mergeSkillsIntoSelected(
  selected: SelectedSkills | undefined,
  skillNames: string[]
): SelectedSkills {
  const next: SelectedSkills = JSON.parse(JSON.stringify(selected || {}))

  skillNames.forEach((skillName) => {
    let placed = false
    for (const domain of skillsDatabase) {
      for (const category of domain.categories) {
        if (category.skills.some((s) => s.toLowerCase() === skillName.toLowerCase())) {
          if (!next[domain.id]) next[domain.id] = {}
          if (!next[domain.id][category.id]) {
            next[domain.id][category.id] = { predefined: [], custom: [] }
          }
          const bucket = next[domain.id][category.id]
          const already =
            bucket.predefined.some((s) => s.toLowerCase() === skillName.toLowerCase()) ||
            bucket.custom.some((s) => s.toLowerCase() === skillName.toLowerCase())
          if (!already) bucket.predefined.push(skillName)
          placed = true
          break
        }
      }
      if (placed) break
    }
    if (!placed) {
      if (!next.technology) next.technology = {}
      if (!next.technology.tools) next.technology.tools = { predefined: [], custom: [] }
      const bucket = next.technology.tools
      const already =
        bucket.predefined.some((s) => s.toLowerCase() === skillName.toLowerCase()) ||
        bucket.custom.some((s) => s.toLowerCase() === skillName.toLowerCase())
      if (!already) bucket.custom.push(skillName)
    }
  })

  return next
}

export const DEFAULT_REQUIRED_SKILL_NAMES = Object.values(
  requiredSkillsByDomain.technology
).flat()

