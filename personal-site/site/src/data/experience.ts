/** A CV bullet; the object form appends a link (e.g. to a blog post) after the text. */
export type Point = string | { text: string; href: string; label: string };

export interface Role {
  company: string;
  role: string;
  start: string;
  end: string;
  points: Point[];
}

export interface Education {
  level: string;
  school: string;
  dates: string;
  details: string[];
}

export interface Achievement {
  icon: string;
  title: string;
  detail: string;
}

export interface SkillGroup {
  name: string;
  skills: string[];
}

/** Newest first. */
export const experience: Role[] = [
  {
    company: 'Twenty First Group',
    role: 'Product Infrastructure Engineer',
    start: 'Oct 2025',
    end: 'Present',
    points: [
      'Part of the team driving agentic development across engineering: AI agents that keep codebases healthy, turned into a reusable agent template, and Claude Code skills that hand repetitive migrations to coding agents, with a build check before anything is pushed',
      {
        text: 'Built an AI security agent that maps AWS Security Hub findings to the repo that owns them by indexing Terraform state across the estate, then raises fix PRs or plain-English issues for a person to approve.',
        href: '/blog/llm-security-work/',
        label: 'Read how it works',
      },
      'Designed and built the production platform for a football player-ratings product: nine Lambda functions on one arm64 image, EventBridge Scheduler, an API Gateway management API with Keycloak JWT auth, and S3 Tables (Iceberg) with Athena instead of a dedicated RDS, about $2k a year cheaper. Terraform per environment, CloudWatch dashboards and alarms, a runbook, and a side-by-side cutover before retiring the old stack',
      'Built slim, tested base images for Python, Java and R and rolled them out across the business, wiping out thousands of container vulnerabilities',
      'Added ECR image scanning for every container image, and Bandit and OWASP security scanning plus code coverage to the shared CI, first in my team and then business-wide',
      'Rightsized over-provisioned AWS instances across five environments, checking real usage rather than taking recommendations blindly: about $12k a year saved',
      'Built a self-service pricing dashboard with Keycloak SSO, used by leadership and an external client, replacing a flaky Google Sheets export; it kicked off the company\'s identity provider strategy',
      'Built a local AWS development framework (ECS, RDS and more) now used by other engineers, and contributed CloudWatch log querying upstream to the open-source floci-dash emulator',
      'Created an MLflow/ONNX model deployment template that became the standard way to ship ONNX models on Lambda, plus template repos for Python and R projects',
      'Own SRE work and run the bi-weekly SRE call; technical contact for two external clients; onboard engineers onto on-call and built the technical question set for hiring panels',
      'Migrated main products from EKS to ECS and decommissioned the EKS cluster, saving about $20k a year',
      'Support CI/CD across multiple repos and cover the bi-weekly on-call rotation',
    ],
  },
  {
    company: 'Sky Betting & Gaming / Flutter',
    role: 'DevOps Engineer',
    start: 'May 2023',
    end: 'Sept 2025',
    points: [
      'Managed CI/CD pipelines across four tech stacks: Jenkins, GitHub Actions, GOCD',
      'Enablement function for teams with weekly support rotation',
      'EKS cluster management with Helm chart updates and config changes',
      'Infrastructure as Code: Ansible, Chef, Terraform',
      'Network management: Akamai, Cloudflare, On-prem',
      'Dual on-call rotations with operational oversight',
    ],
  },
  {
    company: 'Sky Betting & Gaming / Flutter',
    role: 'DevOps Engineer (Secondment)',
    start: 'Jan 2023',
    end: 'May 2023',
    points: [
      'Delivered tickets in DevOps squad with mentorship from senior engineers',
      '1-2 days per week focused technical learning and skill development',
    ],
  },
  {
    company: 'Sky Betting & Gaming',
    role: 'MarTech SysAdmin',
    start: 'March 2021',
    end: 'May 2023',
    points: [
      'Administration of marketing tech stack: tag management, audience tools, SMS/Email fulfillment',
      'System compliance and security: GDPR, Access Mgmt',
      'Led team for 6 months during vacancy, stakeholder representation',
      'Dashboard implementation and BI data flow facilitation',
    ],
  },
  {
    company: 'StepChange Debt Charity',
    role: 'Service Desk Team Lead',
    start: 'March 2019',
    end: 'March 2021',
    points: [
      'Led critical IT projects: Office 365 rollout, Papercut implementation, mass software updates',
      '2nd/3rd line escalation point with team mentoring responsibility',
      'Operational excellence through ITIL change management',
      'Recognition: two over-achieving appraisals, promotion from Service Support Engineer',
      'On-call operations including weekends and site visits',
    ],
  },
  {
    company: 'StepChange Debt Charity',
    role: 'Service Support Engineer',
    start: 'Oct 2016',
    end: 'March 2019',
    points: [
      '2nd line service desk and hardware/software troubleshooting',
      'Active Directory & GPO management, account administration',
    ],
  },
  {
    company: 'Various Roles',
    role: 'Pre-IT Career',
    start: '2012',
    end: '2016',
    points: [
      'Correspondence Advisor (StepChange)',
      'Recruitment Consultant (Manpower)',
      'Bar Staff (Tiger 10 / Parish)',
    ],
  },
];

export const education: Education[] = [
  {
    level: 'University',
    school: 'York St John University',
    dates: '2012 - 2015',
    details: ['BA (Hons) Physical Education & Sports Coaching'],
  },
  {
    level: 'Secondary',
    school: 'Hanson School & Sixth Form',
    dates: '2010 - 2012 (Sixth Form)',
    details: ['BTEC Sport - Triple Distinction*', '5 GCSEs A-C (incl. Maths & English)'],
  },
];

export const achievements: Achievement[] = [
  { icon: '🛡️', title: 'AI Security Findings Agent', detail: 'Routes AWS security findings to the owning repo and raises fix PRs' },
  { icon: '📦', title: 'Thousands of Vulnerabilities Removed', detail: 'Slim, tested base images for Python, Java and R' },
  { icon: '💰', title: '~$34k a Year Saved', detail: 'EKS decommission, AWS rightsizing and S3 Tables instead of a dedicated RDS' },
  { icon: '⚡', title: 'Serverless Ratings Platform', detail: 'Designed, built and run a production Lambda + S3 Tables platform' },
  { icon: '🖥️', title: '200+ Servers Upgraded', detail: 'PHP 7.4 to 8.1 major version migration' },
  { icon: '🚀', title: '5-50% Faster Pipelines', detail: 'Multi-stage Docker & GitHub Actions optimization' },
];

export const skills: SkillGroup[] = [
  { name: 'Cloud Platforms', skills: ['AWS', 'ECS/EKS', 'S3/CloudFront', 'Lambda'] },
  { name: 'Infrastructure as Code', skills: ['Terraform', 'Chef', 'Ansible'] },
  { name: 'CI/CD & Automation', skills: ['GitHub Actions', 'Jenkins', 'Docker'] },
  { name: 'Observability', skills: ['Prometheus', 'Grafana', 'CloudWatch'] },
  { name: 'Scripting Languages', skills: ['Bash', 'Python'] },
];

/** Condensed career timeline for the home page, oldest first. */
export const timeline = [
  {
    years: '2012–2016',
    label: 'Before IT',
    text: 'Correspondence advisor, recruitment consultant and bar staff, while finishing a BA at York St John University.',
  },
  {
    years: '2016–2021',
    label: 'Service desk',
    text: 'Service Support Engineer to Service Desk Team Lead at StepChange Debt Charity: Office 365 rollout, 2nd/3rd line escalation, ITIL change management.',
  },
  {
    years: '2021–2023',
    label: 'MarTech SysAdmin',
    text: 'Ran the marketing tech stack at Sky Betting & Gaming, and led the team for 6 months during a vacancy.',
  },
  {
    years: '2023–2025',
    label: 'DevOps Engineer',
    text: 'CI/CD across four tech stacks, EKS cluster management and dual on-call at Sky Betting & Gaming / Flutter.',
  },
  {
    years: '2025–now',
    label: 'Product Infrastructure Engineer',
    text: 'Twenty First Group: agentic development, an AI agent that fixes AWS security findings, a serverless ratings platform on Lambda and S3 Tables, and about $34k a year in AWS savings.',
  },
];
