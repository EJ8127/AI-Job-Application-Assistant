/**
 * Production Seed Data for UC-140
 *
 * This file contains comprehensive seed data for production environment:
 * - Sample job postings
 * - Template resumes and cover letters
 * - Interview questions bank
 * - Getting started guide content
 *
 * This data helps new users understand the platform with realistic examples.
 */

/**
 * Sample Job Postings for Demonstration
 */
export const SAMPLE_JOB_POSTINGS = [
  {
    title: 'Senior Software Engineer',
    company: 'TechCorp Solutions',
    location: 'San Francisco, CA',
    workLocation: 'Hybrid',
    employmentType: 'Full-time',
    salaryRange: '$140,000 - $180,000',
    description: `TechCorp Solutions is seeking a Senior Software Engineer to join our platform team. You'll be working on building scalable microservices that power our enterprise SaaS platform.

**Responsibilities:**
- Design and implement scalable backend services using Node.js and TypeScript
- Collaborate with cross-functional teams to define and ship new features
- Mentor junior engineers and conduct code reviews
- Optimize application performance and reliability

**Requirements:**
- 5+ years of professional software development experience
- Strong proficiency in JavaScript/TypeScript and Node.js
- Experience with PostgreSQL and Redis
- Familiarity with AWS or similar cloud platforms
- Excellent problem-solving and communication skills`,
    requirements: [
      '5+ years of software development experience',
      'Node.js and TypeScript expertise',
      'PostgreSQL database experience',
      'Cloud platform knowledge (AWS/Azure/GCP)',
      'Strong system design skills',
    ],
    skills: ['JavaScript', 'TypeScript', 'Node.js', 'PostgreSQL', 'AWS', 'Microservices', 'REST APIs'],
    applicationDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    industry: 'Technology',
    experienceLevel: 'Senior Level',
    isActive: true,
  },
  {
    title: 'Frontend Developer',
    company: 'DesignHub Inc',
    location: 'Austin, TX',
    workLocation: 'Remote',
    employmentType: 'Full-time',
    salaryRange: '$90,000 - $120,000',
    description: `DesignHub is looking for a talented Frontend Developer to create beautiful, responsive web applications. Join our remote-first team!

**What You'll Do:**
- Build responsive, pixel-perfect UIs using React and TypeScript
- Collaborate with designers to implement design systems
- Optimize web applications for maximum speed and scalability
- Write clean, maintainable code with comprehensive tests

**What We're Looking For:**
- 3+ years of frontend development experience
- Expert knowledge of React, TypeScript, and modern CSS
- Experience with state management (Redux, Zustand, or similar)
- Strong attention to detail and design sensibility`,
    requirements: [
      '3+ years of frontend development',
      'React and TypeScript proficiency',
      'CSS and responsive design expertise',
      'State management experience',
      'Version control with Git',
    ],
    skills: ['React', 'TypeScript', 'HTML', 'CSS', 'Tailwind CSS', 'Redux', 'Next.js'],
    applicationDeadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    industry: 'Technology',
    experienceLevel: 'Mid Level',
    isActive: true,
  },
  {
    title: 'Data Scientist',
    company: 'Analytics Pro',
    location: 'New York, NY',
    workLocation: 'Hybrid',
    employmentType: 'Full-time',
    salaryRange: '$120,000 - $160,000',
    description: `Analytics Pro is hiring a Data Scientist to join our growing data team. You'll work on challenging problems using machine learning and statistical analysis.

**Key Responsibilities:**
- Develop and deploy machine learning models for business insights
- Analyze large datasets to identify trends and opportunities
- Create data visualizations and dashboards for stakeholders
- Collaborate with engineering teams to productionize models

**Qualifications:**
- Master's degree in Computer Science, Statistics, or related field
- 4+ years of experience in data science or machine learning
- Proficiency in Python and SQL
- Experience with ML frameworks (TensorFlow, PyTorch, scikit-learn)
- Strong communication skills to present findings to non-technical audiences`,
    requirements: [
      "Master's degree in relevant field",
      '4+ years of data science experience',
      'Python and SQL expertise',
      'Machine learning frameworks knowledge',
      'Statistical analysis skills',
    ],
    skills: ['Python', 'Machine Learning', 'Data Analysis', 'SQL', 'TensorFlow', 'Data Visualization'],
    applicationDeadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    industry: 'Technology',
    experienceLevel: 'Senior Level',
    isActive: true,
  },
  {
    title: 'Product Manager',
    company: 'InnovateTech',
    location: 'Seattle, WA',
    workLocation: 'Hybrid',
    employmentType: 'Full-time',
    salaryRange: '$130,000 - $170,000',
    description: `InnovateTech is seeking an experienced Product Manager to lead our B2B SaaS product development. You'll define product strategy and work closely with engineering and design teams.

**What You'll Do:**
- Define product vision and roadmap aligned with business goals
- Gather and prioritize product requirements from customers and stakeholders
- Work with engineering and design to deliver high-quality products
- Analyze metrics and user feedback to drive product decisions
- Present product updates to leadership and key stakeholders

**Requirements:**
- 5+ years of product management experience in B2B SaaS
- Proven track record of shipping successful products
- Strong analytical and problem-solving skills
- Excellent communication and stakeholder management abilities
- Technical background or strong technical acumen`,
    requirements: [
      '5+ years of product management',
      'B2B SaaS experience',
      'Strong analytical skills',
      'Excellent communication',
      'Technical background preferred',
    ],
    skills: ['Product Management', 'Agile', 'Data Analysis', 'Stakeholder Management', 'User Research'],
    applicationDeadline: new Date(Date.now() + 40 * 24 * 60 * 60 * 1000),
    industry: 'Technology',
    experienceLevel: 'Senior Level',
    isActive: true,
  },
  {
    title: 'DevOps Engineer',
    company: 'CloudScale Systems',
    location: 'Denver, CO',
    workLocation: 'Remote',
    employmentType: 'Full-time',
    salaryRange: '$110,000 - $150,000',
    description: `CloudScale is looking for a DevOps Engineer to build and maintain our infrastructure. You'll work on automation, CI/CD, and cloud infrastructure.

**Responsibilities:**
- Design and maintain CI/CD pipelines for multiple applications
- Manage AWS infrastructure using Infrastructure as Code (Terraform)
- Implement monitoring, logging, and alerting solutions
- Improve deployment processes and reduce deployment time
- Collaborate with development teams on infrastructure needs

**Qualifications:**
- 4+ years of DevOps or infrastructure engineering experience
- Strong experience with AWS, Docker, and Kubernetes
- Proficiency in Infrastructure as Code (Terraform or CloudFormation)
- Experience with CI/CD tools (GitHub Actions, Jenkins, CircleCI)
- Scripting skills in Python or Bash`,
    requirements: [
      '4+ years of DevOps experience',
      'AWS and Kubernetes expertise',
      'Terraform or IaC experience',
      'CI/CD pipeline knowledge',
      'Scripting proficiency',
    ],
    skills: ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'Python', 'Linux'],
    applicationDeadline: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000),
    industry: 'Technology',
    experienceLevel: 'Mid Level',
    isActive: true,
  },
  {
    title: 'UX Designer',
    company: 'Creative Studios',
    location: 'Los Angeles, CA',
    workLocation: 'On-site',
    employmentType: 'Full-time',
    salaryRange: '$85,000 - $115,000',
    description: `Creative Studios is hiring a UX Designer to create intuitive, user-centered designs for our mobile and web applications.

**What You'll Do:**
- Conduct user research and usability testing
- Create wireframes, prototypes, and high-fidelity designs
- Collaborate with product managers and engineers
- Develop and maintain design systems
- Advocate for users throughout the product development process

**Requirements:**
- 3+ years of UX design experience
- Proficiency in Figma, Sketch, or similar tools
- Strong portfolio demonstrating user-centered design
- Experience with user research methodologies
- Excellent visual design skills`,
    requirements: [
      '3+ years of UX design experience',
      'Figma or Sketch proficiency',
      'Strong portfolio required',
      'User research experience',
      'Visual design skills',
    ],
    skills: ['UX Design', 'Figma', 'User Research', 'Prototyping', 'Wireframing', 'Design Systems'],
    applicationDeadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
    industry: 'Technology',
    experienceLevel: 'Mid Level',
    isActive: true,
  },
  {
    title: 'Full Stack Developer',
    company: 'StartupXYZ',
    location: 'Boston, MA',
    workLocation: 'Hybrid',
    employmentType: 'Full-time',
    salaryRange: '$100,000 - $140,000',
    description: `StartupXYZ is looking for a Full Stack Developer to join our early-stage startup. You'll have significant impact on our product and technology decisions.

**Responsibilities:**
- Build features across the full stack (React, Node.js, PostgreSQL)
- Design and implement RESTful APIs
- Work directly with founders to shape product direction
- Write tests and maintain high code quality
- Participate in architecture and technology decisions

**Requirements:**
- 3+ years of full stack development experience
- Strong proficiency in JavaScript/TypeScript
- Experience with React and Node.js
- Database design and optimization skills
- Startup experience or entrepreneurial mindset`,
    requirements: [
      '3+ years of full stack experience',
      'JavaScript/TypeScript proficiency',
      'React and Node.js knowledge',
      'Database design skills',
      'Self-starter mentality',
    ],
    skills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'PostgreSQL', 'REST APIs', 'Git'],
    applicationDeadline: new Date(Date.now() + 50 * 24 * 60 * 60 * 1000),
    industry: 'Technology',
    experienceLevel: 'Mid Level',
    isActive: true,
  },
  {
    title: 'Machine Learning Engineer',
    company: 'AI Innovations',
    location: 'Palo Alto, CA',
    workLocation: 'Hybrid',
    employmentType: 'Full-time',
    salaryRange: '$150,000 - $200,000',
    description: `AI Innovations is seeking a Machine Learning Engineer to build production ML systems. You'll work on cutting-edge AI applications.

**What You'll Build:**
- Production machine learning pipelines and infrastructure
- ML models for computer vision and NLP applications
- Model monitoring and performance optimization systems
- Scalable data processing pipelines

**Requirements:**
- 5+ years of ML engineering experience
- Strong programming skills in Python
- Experience with TensorFlow, PyTorch, or JAX
- Understanding of MLOps and model deployment
- Experience with cloud platforms (AWS, GCP, Azure)`,
    requirements: [
      '5+ years of ML engineering',
      'Python expertise',
      'Deep learning frameworks',
      'MLOps experience',
      'Cloud platform knowledge',
    ],
    skills: ['Python', 'Machine Learning', 'TensorFlow', 'PyTorch', 'AWS', 'MLOps', 'Docker'],
    applicationDeadline: new Date(Date.now() + 55 * 24 * 60 * 60 * 1000),
    industry: 'Technology',
    experienceLevel: 'Senior Level',
    isActive: true,
  },
  {
    title: 'Mobile Developer (iOS)',
    company: 'AppWorks',
    location: 'Chicago, IL',
    workLocation: 'Remote',
    employmentType: 'Full-time',
    salaryRange: '$95,000 - $130,000',
    description: `AppWorks is hiring an iOS Developer to build our next-generation mobile app. Join our remote team of passionate mobile developers!

**Responsibilities:**
- Develop and maintain iOS applications using Swift
- Implement new features and improve existing functionality
- Collaborate with designers to create beautiful user interfaces
- Write unit and UI tests for iOS applications
- Optimize app performance and memory usage

**Qualifications:**
- 4+ years of iOS development experience
- Expert knowledge of Swift and iOS SDK
- Experience with SwiftUI and Combine
- Published apps in the App Store
- Strong understanding of iOS design patterns and best practices`,
    requirements: [
      '4+ years of iOS development',
      'Swift and iOS SDK expertise',
      'SwiftUI experience',
      'App Store published apps',
      'Strong design pattern knowledge',
    ],
    skills: ['Swift', 'iOS', 'SwiftUI', 'Xcode', 'REST APIs', 'Git'],
    applicationDeadline: new Date(Date.now() + 42 * 24 * 60 * 60 * 1000),
    industry: 'Technology',
    experienceLevel: 'Mid Level',
    isActive: true,
  },
  {
    title: 'Security Engineer',
    company: 'CyberGuard',
    location: 'Washington, DC',
    workLocation: 'Hybrid',
    employmentType: 'Full-time',
    salaryRange: '$130,000 - $170,000',
    description: `CyberGuard is looking for a Security Engineer to help protect our infrastructure and applications. You'll work on security architecture and incident response.

**Responsibilities:**
- Conduct security assessments and penetration testing
- Implement security controls and monitoring systems
- Respond to security incidents and perform forensic analysis
- Develop security policies and procedures
- Educate engineering teams on security best practices

**Requirements:**
- 5+ years of information security experience
- Strong knowledge of network security and cryptography
- Experience with security tools (SIEM, IDS/IPS, firewalls)
- Relevant certifications (CISSP, CEH, OSCP) preferred
- Scripting skills in Python or PowerShell`,
    requirements: [
      '5+ years of security experience',
      'Network security expertise',
      'Security tools knowledge',
      'Security certifications preferred',
      'Scripting proficiency',
    ],
    skills: ['Security', 'Penetration Testing', 'Network Security', 'Python', 'Linux', 'Cloud Security'],
    applicationDeadline: new Date(Date.now() + 38 * 24 * 60 * 60 * 1000),
    industry: 'Technology',
    experienceLevel: 'Senior Level',
    isActive: true,
  },
];

/**
 * Interview Questions Bank organized by category
 */
export const INTERVIEW_QUESTIONS_BANK = {
  behavioral: [
    {
      question: 'Tell me about a time when you had to deal with a difficult team member.',
      category: 'Teamwork',
      tips: 'Use the STAR method: Situation, Task, Action, Result. Focus on how you resolved the conflict professionally.',
    },
    {
      question: 'Describe a situation where you had to meet a tight deadline.',
      category: 'Time Management',
      tips: 'Highlight your prioritization skills, communication with stakeholders, and how you managed stress.',
    },
    {
      question: 'Give an example of a time when you failed. What did you learn?',
      category: 'Growth Mindset',
      tips: 'Choose a genuine failure, explain what went wrong, and emphasize the lessons learned and improvements made.',
    },
    {
      question: 'How do you handle disagreements with your manager?',
      category: 'Communication',
      tips: 'Show respect, willingness to understand different perspectives, and ability to find common ground.',
    },
    {
      question: 'Tell me about a time you went above and beyond your job responsibilities.',
      category: 'Initiative',
      tips: 'Demonstrate proactive problem-solving and commitment to team/company success.',
    },
    {
      question: 'Describe a situation where you had to adapt to significant changes.',
      category: 'Adaptability',
      tips: 'Show flexibility, positive attitude, and ability to thrive during change.',
    },
    {
      question: 'Give an example of a complex problem you solved.',
      category: 'Problem Solving',
      tips: 'Break down your approach, explain your thought process, and highlight the impact of your solution.',
    },
    {
      question: 'Tell me about a time you had to persuade someone to see things your way.',
      category: 'Influence',
      tips: 'Demonstrate empathy, data-driven arguments, and win-win outcomes.',
    },
    {
      question: 'Describe a situation where you received constructive criticism.',
      category: 'Feedback',
      tips: 'Show openness to feedback, self-awareness, and commitment to improvement.',
    },
    {
      question: 'How have you handled a situation with competing priorities?',
      category: 'Prioritization',
      tips: 'Explain your prioritization framework, stakeholder communication, and decision-making process.',
    },
  ],
  technical: [
    {
      question: 'Explain the difference between == and === in JavaScript.',
      category: 'JavaScript',
      tips: '== does type coercion, === checks both value and type. Provide examples.',
    },
    {
      question: 'What is the difference between SQL and NoSQL databases?',
      category: 'Databases',
      tips: 'Discuss structure, scalability, use cases, and ACID vs BASE properties.',
    },
    {
      question: 'Explain what REST API is and its principles.',
      category: 'APIs',
      tips: 'Cover statelessness, client-server architecture, HTTP methods, and resource-based URLs.',
    },
    {
      question: 'What is the purpose of Docker and containerization?',
      category: 'DevOps',
      tips: 'Discuss consistency, isolation, portability, and microservices architecture.',
    },
    {
      question: 'Explain the concept of Big O notation.',
      category: 'Algorithms',
      tips: 'Define time and space complexity, provide examples (O(1), O(n), O(log n), O(n²)).',
    },
    {
      question: 'What are React hooks and why are they useful?',
      category: 'React',
      tips: 'Explain useState, useEffect, custom hooks, and benefits over class components.',
    },
    {
      question: 'Describe the difference between authentication and authorization.',
      category: 'Security',
      tips: 'Authentication verifies identity, authorization determines access. Discuss JWT, OAuth.',
    },
    {
      question: 'What is CI/CD and why is it important?',
      category: 'DevOps',
      tips: 'Explain automated testing, continuous integration, deployment pipelines, and benefits.',
    },
    {
      question: 'Explain the concept of asynchronous programming.',
      category: 'Programming',
      tips: 'Discuss callbacks, promises, async/await, and when to use async patterns.',
    },
    {
      question: 'What is the difference between monolithic and microservices architecture?',
      category: 'Architecture',
      tips: 'Compare scalability, deployment, complexity, and when to use each approach.',
    },
  ],
  systemDesign: [
    {
      question: 'Design a URL shortening service like bit.ly.',
      category: 'System Design',
      tips: 'Discuss hashing, database schema, scalability, caching, and analytics.',
    },
    {
      question: 'How would you design a rate limiting system?',
      category: 'System Design',
      tips: 'Cover token bucket, sliding window algorithms, distributed systems, and Redis.',
    },
    {
      question: 'Design a notification system for a social media platform.',
      category: 'System Design',
      tips: 'Discuss push notifications, queues, fan-out strategies, and real-time updates.',
    },
    {
      question: 'How would you design a caching system?',
      category: 'System Design',
      tips: 'Explain cache eviction policies (LRU, LFU), cache invalidation, and distributed caching.',
    },
    {
      question: 'Design a search autocomplete system.',
      category: 'System Design',
      tips: 'Discuss trie data structure, caching popular queries, and latency optimization.',
    },
  ],
  situational: [
    {
      question: 'You discover a critical bug in production right before a major launch. What do you do?',
      category: 'Crisis Management',
      tips: 'Assess severity, communicate with stakeholders, consider rollback, and create action plan.',
    },
    {
      question: 'Your team is behind schedule on a project. How do you get back on track?',
      category: 'Project Management',
      tips: 'Analyze blockers, re-prioritize features, increase communication, consider asking for help.',
    },
    {
      question: 'You disagree with a technical decision made by a senior engineer. What do you do?',
      category: 'Communication',
      tips: 'Present data, be respectful, suggest alternatives, and ultimately support team decisions.',
    },
    {
      question: 'A stakeholder wants a feature that would compromise security. How do you respond?',
      category: 'Ethics',
      tips: 'Explain security risks, propose secure alternatives, escalate if necessary.',
    },
    {
      question: 'You receive vague requirements for a project. How do you proceed?',
      category: 'Clarification',
      tips: 'Ask clarifying questions, create prototypes, iterate with stakeholders.',
    },
  ],
};

/**
 * Template Resumes
 */
export const RESUME_TEMPLATES = [
  {
    name: 'Software Engineer - Modern',
    description: 'Clean, modern template perfect for software engineering roles',
    category: 'Technical',
    content: `# [Your Name]
[Your Email] | [Your Phone] | [LinkedIn] | [GitHub] | [Portfolio]

## Professional Summary
Results-driven Software Engineer with [X] years of experience building scalable web applications. Proficient in JavaScript, TypeScript, React, and Node.js. Strong problem-solver with a track record of delivering high-quality code in fast-paced environments.

## Technical Skills
**Languages:** JavaScript, TypeScript, Python, Java
**Frontend:** React, Next.js, HTML/CSS, Tailwind CSS
**Backend:** Node.js, Express.js, PostgreSQL, MongoDB
**Tools:** Git, Docker, AWS, CI/CD

## Professional Experience

### Senior Software Engineer | [Company Name]
*[Start Date] - Present | [Location]*
- Designed and implemented microservices architecture serving 1M+ daily active users
- Led migration from monolithic to microservices, reducing deployment time by 60%
- Mentored 3 junior engineers and conducted code reviews
- Improved API response time by 40% through optimization and caching strategies

### Software Engineer | [Previous Company]
*[Start Date] - [End Date] | [Location]*
- Developed RESTful APIs and frontend components using React and Node.js
- Collaborated with product team to define and ship new features
- Wrote comprehensive unit and integration tests (95% code coverage)
- Participated in on-call rotation and resolved production incidents

## Education

### Bachelor of Science in Computer Science
[University Name] | [Graduation Year]
GPA: [X.XX] | Relevant Coursework: Data Structures, Algorithms, Databases

## Projects

### Personal Portfolio Website
- Built responsive portfolio using Next.js, TypeScript, and Tailwind CSS
- Implemented blog with MDX and automatic sitemap generation
- Deployed on Vercel with CI/CD pipeline

### Open Source Contributions
- Contributed to [Project Name]: Added feature X, fixed bug Y
- Active maintainer of [Your Package]: 500+ weekly downloads`,
  },
  {
    name: 'Product Manager - Executive',
    description: 'Professional template for product management roles',
    category: 'Product',
    content: `# [Your Name]
[Your Email] | [Your Phone] | [LinkedIn]

## Professional Summary
Strategic Product Manager with [X] years of experience driving product vision and delivering customer-centric solutions. Proven track record of launching successful B2B SaaS products and increasing user engagement by [X]%.

## Core Competencies
• Product Strategy & Roadmap Planning
• User Research & Validation
• Agile/Scrum Methodologies
• Data-Driven Decision Making
• Stakeholder Management
• Go-to-Market Strategy

## Professional Experience

### Senior Product Manager | [Company Name]
*[Start Date] - Present | [Location]*
- Define product vision and roadmap for B2B SaaS platform serving 10,000+ customers
- Increased user engagement by 35% through data-driven feature prioritization
- Led cross-functional team of 12 engineers, designers, and marketers
- Launched 3 major features resulting in $2M ARR growth

**Key Achievements:**
- Achieved 95% customer satisfaction score through continuous feedback loops
- Reduced customer churn by 25% through improved onboarding experience
- Grew monthly active users from 50K to 150K in 18 months

### Product Manager | [Previous Company]
*[Start Date] - [End Date] | [Location]*
- Managed product lifecycle from ideation to launch for mobile application
- Conducted user interviews and usability testing with 100+ users
- Collaborated with engineering to define technical requirements and architecture
- Analyzed product metrics and KPIs to inform product decisions

## Education

### MBA, [Specialization]
[University Name] | [Graduation Year]

### Bachelor of Science in [Field]
[University Name] | [Graduation Year]

## Certifications
- Certified Scrum Product Owner (CSPO)
- Product Management Certificate - [Institution]`,
  },
  {
    name: 'Data Scientist - Research',
    description: 'Academic-focused template for data science positions',
    category: 'Data Science',
    content: `# [Your Name]
[Your Email] | [Your Phone] | [LinkedIn] | [GitHub]

## Professional Summary
Data Scientist with [X] years of experience applying machine learning and statistical analysis to solve complex business problems. Expert in Python, SQL, and ML frameworks. Published researcher with strong communication skills.

## Technical Skills
**Languages:** Python, R, SQL, Julia
**ML/AI:** TensorFlow, PyTorch, scikit-learn, Keras
**Data:** Pandas, NumPy, Spark, Airflow
**Visualization:** Matplotlib, Seaborn, Plotly, Tableau
**Cloud:** AWS (SageMaker, S3, EC2), GCP

## Professional Experience

### Senior Data Scientist | [Company Name]
*[Start Date] - Present | [Location]*
- Developed ML models for customer churn prediction with 85% accuracy
- Built recommendation system increasing conversion rate by 22%
- Created automated data pipelines processing 10TB+ data daily
- Presented insights to C-level executives influencing strategic decisions

### Data Scientist | [Previous Company]
*[Start Date] - [End Date] | [Location]*
- Conducted A/B tests and statistical analysis to optimize product features
- Implemented NLP models for sentiment analysis on customer feedback
- Collaborated with engineering to deploy models to production
- Reduced model inference time by 50% through optimization

## Education

### Master of Science in Data Science
[University Name] | [Graduation Year]
Thesis: "[Title]" - [Brief description]

### Bachelor of Science in Computer Science
[University Name] | [Graduation Year]

## Publications & Research
- [Author list]. "[Title]." *Conference/Journal*, [Year]
- [Author list]. "[Title]." *Conference/Journal*, [Year]

## Projects
- **Kaggle Competitions:** Top 5% in [Competition Name]
- **Research Project:** [Description of significant project]`,
  },
];

/**
 * Cover Letter Templates
 */
export const COVER_LETTER_TEMPLATES = [
  {
    name: 'General Application',
    description: 'Professional template for most job applications',
    category: 'General',
    content: `[Your Name]
[Your Address]
[City, State ZIP]
[Your Email]
[Your Phone]
[Date]

[Hiring Manager Name]
[Company Name]
[Company Address]
[City, State ZIP]

Dear [Hiring Manager Name],

I am writing to express my strong interest in the [Position Title] position at [Company Name]. With my [X years] of experience in [relevant field] and proven track record of [key achievement], I am confident I would be a valuable addition to your team.

At my current role at [Current Company], I have [describe relevant accomplishment with metrics]. This experience has given me expertise in [relevant skills] and a deep understanding of [relevant domain knowledge]. I am particularly drawn to [Company Name] because of [specific reason - values, mission, product, culture].

Some highlights of my qualifications include:
• [Key accomplishment with metric]
• [Relevant skill or experience]
• [Another relevant achievement]

What excites me most about this opportunity is [specific aspect of the job]. I believe my background in [relevant area] combined with my passion for [relevant interest] makes me an ideal fit for this role.

I would welcome the opportunity to discuss how my skills and experiences align with [Company Name]'s needs. Thank you for considering my application. I look forward to speaking with you soon.

Sincerely,
[Your Name]`,
  },
  {
    name: 'Career Change',
    description: 'Template for transitioning to a new field or role',
    category: 'Career Transition',
    content: `[Your Name]
[Your Contact Information]
[Date]

Dear Hiring Manager,

I am excited to apply for the [Position Title] role at [Company Name]. While my background is in [previous field], I am passionate about transitioning into [new field] and believe my transferable skills make me a strong candidate for this position.

During my [X years] in [previous field], I developed skills that directly translate to [new field]:
• [Transferable skill 1]: [Example of how you've demonstrated this]
• [Transferable skill 2]: [Specific achievement]
• [Transferable skill 3]: [Relevant project or accomplishment]

To prepare for this career change, I have:
• [Completed relevant coursework/certifications]
• [Built projects or gained hands-on experience]
• [Developed relevant skills through self-study]

I am particularly drawn to [Company Name] because [specific reason]. I am confident that my unique perspective from [previous field], combined with my newly developed skills in [new field], would bring fresh insights to your team.

I am excited about the opportunity to contribute to [Company Name] and grow in this new direction. Thank you for considering my application.

Best regards,
[Your Name]`,
  },
  {
    name: 'Internal Position',
    description: 'Template for applying to roles within your current company',
    category: 'Internal',
    content: `[Your Name]
[Current Department]
[Employee ID]
[Date]

Dear [Hiring Manager Name],

I am writing to express my interest in the [Position Title] position in [Department Name]. Having worked at [Company Name] for [X years] in [Current Role], I have developed a deep understanding of our company culture, values, and strategic goals, and I am excited about the opportunity to contribute in a new capacity.

In my current role, I have:
• [Key achievement relevant to new position]
• [Collaboration with the target team/department]
• [Skill development relevant to new role]

I believe this internal move would be mutually beneficial because:
• I already understand [Company]'s systems, processes, and culture
• My experience in [Current Department] provides valuable cross-functional perspective
• I have established relationships with key stakeholders across the organization

I am particularly excited about this opportunity because [specific reason related to new role]. I am confident that my institutional knowledge combined with my passion for [relevant area] would allow me to make immediate contributions to the team.

I would appreciate the opportunity to discuss how my experience and skills align with the needs of this role. Thank you for considering my application.

Sincerely,
[Your Name]`,
  },
];

/**
 * Getting Started Guide Content
 */
export const GETTING_STARTED_GUIDE = {
  title: 'Welcome to Your ATS - Getting Started Guide',
  sections: [
    {
      title: '1. Complete Your Profile',
      content: `Start by building a comprehensive profile that showcases your experience and skills.

**What to include:**
- Work experience with detailed descriptions and achievements
- Education history with relevant coursework
- Technical and soft skills
- Certifications and special projects
- Portfolio links and GitHub profile

**Pro tip:** Use action verbs and quantify your achievements with metrics wherever possible.`,
      order: 1,
    },
    {
      title: '2. Upload or Create Your Resume',
      content: `Your resume is your first impression. Make it count!

**Options:**
- Upload an existing resume (PDF or DOCX)
- Use our resume templates to create a new one
- Customize templates to match your personal brand

**Best practices:**
- Keep it concise (1-2 pages for most positions)
- Tailor your resume for each application
- Use our AI-powered resume analyzer for suggestions
- Regularly update with new skills and experiences`,
      order: 2,
    },
    {
      title: '3. Track Job Opportunities',
      content: `Stay organized by tracking all your job applications in one place.

**How to use the job tracker:**
- Add job postings you're interested in
- Set application deadlines and reminders
- Track application status (Applied, Interview, Offer, etc.)
- Add notes about each opportunity
- Upload job descriptions for AI matching

**Stay proactive:** Set up follow-up reminders for each application.`,
      order: 3,
    },
    {
      title: '4. Leverage AI Features',
      content: `Take advantage of our AI-powered tools to enhance your job search.

**Available AI features:**
- Resume optimization suggestions
- Cover letter generation
- Job match analysis
- Interview preparation tips
- Salary negotiation guidance

**Getting the most from AI:**
- Provide detailed context for better suggestions
- Review and personalize all AI-generated content
- Use AI as a starting point, not the final product`,
      order: 4,
    },
    {
      title: '5. Prepare for Interviews',
      content: `Use our interview preparation tools to practice and gain confidence.

**Interview prep features:**
- Common interview questions by role and industry
- STAR method templates for behavioral questions
- Technical interview practice
- Mock interview scheduler
- Interview feedback tracking

**Remember:** Practice makes perfect. Use our question bank regularly.`,
      order: 5,
    },
    {
      title: '6. Build Your Professional Network',
      content: `Networking is crucial for career success. Track your professional relationships.

**Networking features:**
- Professional contacts management
- Referral request tracking
- Networking event planning
- Relationship maintenance reminders
- Contact interaction history

**Networking tip:** Most jobs are filled through referrals. Build genuine relationships.`,
      order: 6,
    },
    {
      title: '7. Set Goals and Track Progress',
      content: `Stay motivated by setting goals and monitoring your progress.

**What to track:**
- Applications submitted per week
- Response rates and interview conversion
- Skills to develop
- Networking goals
- Timeline milestones

**Success metrics:** Review your dashboard weekly to stay on track.`,
      order: 7,
    },
  ],
  tips: [
    'Update your profile weekly with new skills and experiences',
    'Apply to 10-15 well-matched positions per week rather than mass applying',
    'Follow up with employers 1 week after applying and 3 days after interviews',
    'Tailor your resume and cover letter for each application',
    'Practice interview questions regularly, not just before interviews',
    'Keep detailed notes on each company and position',
    'Build genuine relationships, not just transactional networking',
    'Celebrate small wins - every interview is progress!',
  ],
  faqs: [
    {
      question: 'How often should I update my resume?',
      answer: 'Update your resume every time you learn a new skill, complete a significant project, or achieve a measurable result. At minimum, review and update quarterly.',
    },
    {
      question: 'Should I apply to jobs I\'m not 100% qualified for?',
      answer: 'Yes! If you meet 60-70% of the requirements, you should apply. Job descriptions often list "nice to have" skills alongside required ones. Focus on demonstrating how your transferable skills apply.',
    },
    {
      question: 'How long should I wait before following up on an application?',
      answer: 'Wait 1-2 weeks after applying, then send a polite follow-up email. After an interview, send a thank-you email within 24 hours and follow up after 3-5 days if you haven\'t heard back.',
    },
    {
      question: 'How can I stand out in a competitive job market?',
      answer: 'Build a portfolio of projects, contribute to open source, maintain an active professional network, get referrals, tailor your applications, and demonstrate genuine interest in each company.',
    },
    {
      question: 'What should I do if I\'m not getting interviews?',
      answer: 'Review your resume with our AI analyzer, expand your search criteria, apply to more positions, get referrals, improve your LinkedIn profile, and consider whether you need to develop additional skills.',
    },
  ],
};

/**
 * Terms of Service content
 */
export const TERMS_OF_SERVICE = `
# Terms of Service

**Last Updated:** ${new Date().toLocaleDateString()}

## 1. Acceptance of Terms
By accessing and using this Application Tracking System (ATS), you agree to be bound by these Terms of Service.

## 2. User Accounts
- You are responsible for maintaining the confidentiality of your account
- You must provide accurate and complete information
- You must be at least 16 years old to use this service

## 3. Acceptable Use
You agree not to:
- Use the service for any illegal purposes
- Attempt to gain unauthorized access to our systems
- Upload malicious code or viruses
- Harass, abuse, or harm other users
- Violate any applicable laws or regulations

## 4. User Content
- You retain ownership of all content you submit
- You grant us license to use your content to provide the service
- You are responsible for the accuracy of your content
- We may remove content that violates our policies

## 5. Privacy and Data Protection
- We collect and process data as described in our Privacy Policy
- We implement industry-standard security measures
- You can request deletion of your data at any time

## 6. AI-Generated Content
- AI-generated suggestions are for reference only
- You are responsible for reviewing and validating all AI content
- We do not guarantee accuracy of AI-generated content
- Always personalize AI-generated resumes and cover letters

## 7. Service Availability
- We strive for 99% uptime but cannot guarantee uninterrupted service
- We may perform maintenance that temporarily affects availability
- We are not liable for any damages from service interruptions

## 8. Termination
- You may delete your account at any time
- We may terminate accounts that violate these terms
- Upon termination, your data will be deleted per our retention policy

## 9. Disclaimer of Warranties
THE SERVICE IS PROVIDED "AS IS" WITHOUT WARRANTIES OF ANY KIND.

## 10. Limitation of Liability
WE ARE NOT LIABLE FOR ANY INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES.

## 11. Changes to Terms
We may update these terms at any time. Continued use constitutes acceptance of new terms.

## 12. Contact
For questions about these terms, contact us at [support email].
`;

/**
 * Privacy Policy content
 */
export const PRIVACY_POLICY = `
# Privacy Policy

**Last Updated:** ${new Date().toLocaleDateString()}

## 1. Information We Collect

### Personal Information
- Name, email address, phone number
- Resume and work history
- Education and skills
- Application tracking data

### Automatically Collected Information
- IP address and device information
- Browser type and version
- Usage patterns and analytics data
- Cookies and similar technologies

## 2. How We Use Your Information

We use your information to:
- Provide and improve our services
- Personalize your experience
- Generate AI-powered suggestions
- Send important updates and notifications
- Analyze usage patterns and optimize performance
- Comply with legal obligations

## 3. Information Sharing

We do NOT sell your personal information. We may share data with:
- Service providers (hosting, analytics, email)
- AI service providers (for resume optimization)
- Legal authorities when required by law

All third-party providers are contractually obligated to protect your data.

## 4. Data Security

We implement industry-standard security measures:
- Encryption in transit (HTTPS/TLS)
- Encryption at rest for sensitive data
- Regular security audits
- Access controls and authentication
- Secure backup procedures

## 5. Your Rights

You have the right to:
- Access your personal data
- Correct inaccurate data
- Delete your account and data
- Export your data
- Opt-out of marketing communications
- Withdraw consent at any time

## 6. Cookies

We use cookies for:
- Authentication and security
- Analytics and performance monitoring
- Personalization and preferences

You can control cookies through your browser settings.

## 7. Third-Party Services

We integrate with:
- Google Analytics (analytics)
- OpenAI/Anthropic (AI features)
- Email service providers
- Cloud hosting providers

Each has their own privacy policy.

## 8. Data Retention

- Active accounts: Data retained while account is active
- Deleted accounts: Data deleted within 30 days
- Backups: Retained for 90 days for disaster recovery
- Legal holds: Retained as required by law

## 9. Children's Privacy

Our service is not intended for users under 16. We do not knowingly collect data from children.

## 10. International Data Transfers

Your data may be processed in countries outside your residence. We ensure appropriate safeguards are in place.

## 11. Changes to Privacy Policy

We will notify you of material changes via email or in-app notification.

## 12. Contact Us

For privacy questions or to exercise your rights:
- Email: [privacy email]
- Address: [company address]

## 13. GDPR Compliance (EU Users)

If you are in the EU, you have additional rights under GDPR:
- Right to data portability
- Right to object to processing
- Right to restrict processing
- Right to lodge a complaint with supervisory authority

Our lawful basis for processing:
- Contract: To provide our services
- Legitimate interest: To improve and secure our platform
- Consent: For marketing communications
`;
