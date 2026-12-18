export interface Project {
  title: string;
  tagline: string;
  summary: string;
  highlights: string[];
  stack: string[];
  link?: { href: string; label: string };
  featured: boolean;
}

/** Most relevant first; featured ones appear on the home page. */
export const projects: Project[] = [
  {
    title: 'AI Security Findings Agent',
    tagline: 'Security fixes raised as PRs, approved by a person',
    summary:
      'An agent that takes AWS Security Hub findings, works out which repo owns each affected resource from Terraform state, and raises fix PRs or plain-English issues for a person to approve. It never writes to AWS.',
    highlights: [
      'Indexes Terraform state across the estate to route each finding to the repo that owns it',
      'Claude Code edits files with a restricted toolset; checks run on the diff, never on what the model says it did',
      'Every PR gets a risk rating and a plain-English summary of its Terraform plan',
      'Dry run by default: I approve each batch on a local review page before anything is published',
    ],
    stack: ['Python', 'Claude Code', 'AWS Security Hub', 'Inspector', 'Terraform', 'GitHub'],
    link: { href: '/blog/llm-security-work/', label: 'Read how it works' },
    featured: true,
  },
  {
    title: 'Serverless Football Ratings Platform',
    tagline: 'Designed, built and run in production',
    summary:
      'Took a football player-ratings pipeline from code to production: chose the hosting approach, built all the infrastructure, and ran the old and new stacks side by side before retiring the old one.',
    highlights: [
      'Nine Lambda functions sharing one arm64 container image, each sized from measured memory and runtime',
      'S3 Tables (Iceberg) and Athena instead of a dedicated RDS instance, about $2k a year cheaper',
      'EventBridge Scheduler for timed runs, plus an API Gateway management API with Keycloak JWT auth',
      'Terraform per environment, CloudWatch dashboards and alarms, a runbook and a local harness',
    ],
    stack: ['AWS Lambda', 'S3 Tables', 'Athena', 'EventBridge', 'API Gateway', 'Keycloak', 'Terraform'],
    featured: true,
  },
  {
    title: 'Hardened Base Images',
    tagline: 'Thousands of vulnerabilities removed',
    summary:
      'Shared, tested base images for Python, Java and R that replaced images built from scratch in each repo, rolled out across the business.',
    highlights: [
      'Moved to slim images, wiping out thousands of container vulnerabilities',
      'Common packages built in, so engineers and data scientists stop re-adding them',
      'Wrote a Claude Code skill that migrates a repo onto the right base image and must pass a local docker build first',
      'Backed by ECR image scanning on every push, plus Bandit and OWASP scanning in shared CI',
    ],
    stack: ['Docker', 'Amazon ECR', 'GitHub Actions', 'Claude Code'],
    featured: false,
  },
  {
    title: 'EKS to ECS Migration',
    tagline: 'About $20k a year saved',
    summary:
      'Moved the main products off Kubernetes (EKS) onto Amazon ECS, then decommissioned the EKS cluster, for simpler operations and a lower bill.',
    highlights: [
      'Service configuration, load balancing and networking on ECS',
      'Monitoring and observability carried across',
      'EKS cluster decommissioned once traffic was off it',
      'Alongside AWS rightsizing across five environments, saving about $12k a year more',
    ],
    stack: ['Amazon ECS', 'EKS', 'Terraform', 'CloudWatch'],
    featured: false,
  },
  {
    title: 'Local AWS Development Framework',
    tagline: 'Adopted by other engineers | upstream open-source fix',
    summary:
      'A framework for running AWS-based services on a laptop, started for one product and generalised so other teams can use it.',
    highlights: [
      'Covers ECS, RDS and other architecture types we run',
      'Contributed CloudWatch log querying upstream to the open-source floci-dash AWS emulator',
      'Onboarded engineers onto it and set up their environments',
    ],
    stack: ['Docker', 'AWS emulation', 'ECS', 'RDS', 'CloudWatch'],
    featured: false,
  },
  {
    title: 'This Website',
    tagline: 'Astro, Terraform and GitHub Actions',
    summary:
      'Rebuilt with Astro and deployed to S3 and CloudFront behind Cloudflare. Every change goes through a pull request that builds, tests and plans; only main deploys.',
    highlights: [
      'Terraform plan on pull requests, apply on main, S3 website config imported into state',
      'Deploy uploads before deleting, so the live site never points at missing files',
      'Build fails on broken links, leaked drafts or missing alt text',
    ],
    stack: ['Astro', 'AWS S3', 'CloudFront', 'Cloudflare', 'Terraform', 'GitHub Actions'],
    link: { href: '/architecture/', label: 'See the architecture' },
    featured: false,
  },
];
