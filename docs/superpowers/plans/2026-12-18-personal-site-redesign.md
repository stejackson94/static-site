# Personal Site Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the HTML5 UP one-pager in `personal-site/web-code/` with an Astro multi-page site (sidebar layout, blog, dark/light theme), fix the S3 error document via Terraform, and update the deploy workflow.

**Architecture:** Astro static build in `personal-site/site/`, output `dist/` synced to the existing S3 website bucket behind CloudFront. Content pages are `.astro` files; blog posts are a Markdown content collection. A Node verification script asserts the built `dist/` (routes, canonicals, drafts, links) and acts as the test suite.

**Tech Stack:** Astro 7.5.x, `@astrojs/rss` 4.x, `@astrojs/sitemap` 3.x, `@astrojs/check`, `@fontsource-variable/{outfit,inter,jetbrains-mono}`, Node 22.14.0, Terraform (aws provider `~> 5.0`), GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-18-personal-site-redesign-design.md`

## Global Constraints

- Work on branch `feat/astro-redesign`; never commit to `main` directly.
- Site URL `https://stejackson.com`; `trailingSlash: 'always'`, `build.format: 'directory'`.
- Node 22 (`.tool-versions`: `nodejs 22.14.0`).
- No client JS except the theme toggle inline script.
- No content, illustration, wording, branding or CSS copied from taniarascia.com. Visual direction only.
- All site copy comes from `personal-site/web-code/index.html` (or the article PDF); no invented achievements.
- Canonical URL on every page is the stejackson.com URL.
- Light theme contrast: WCAG AA (≥ 4.5:1 body text, ≥ 3:1 large text) for text and accent links, both themes.
- Action versions (confirmed 2026-12-18 via GitHub releases): `actions/checkout@v7`, `actions/setup-node@v7`, `hashicorp/setup-terraform@v4`, `aws-actions/configure-aws-credentials@v6`, `dorny/paths-filter@v4`, `lycheeverse/lychee-action@v2`, `actions/upload-artifact@v7`, `actions/download-artifact@v8`.
- Deploy/apply/sync/invalidate only on `push` to `main`. PRs: build, verify, `terraform plan` only.
- Keep access-key auth (secrets `TF_VAR_ACCESS_KEY` / `TF_VAR_SECRET_KEY`); no OIDC.
- Cache headers: HTML `public,max-age=300,must-revalidate`; `_astro/*` `public,max-age=31536000,immutable`; everything else `public,max-age=3600,must-revalidate`.
- Do not run `terraform apply` locally. Show `terraform plan` output to Ste; flag any destroy/replace.

## Review Focus

1. **Theme flash / no-JS:** with JS disabled, page renders in dark theme and is fully readable; with stored `light`, no dark flash on load. Test: verify-dist asserts inline theme script is in `<head>` before any stylesheet `<link>`, and `html` default styles are dark (Task 1).
2. **Narrow viewports:** at 375px wide the sidebar collapses to a top bar and nothing scrolls horizontally. Test: manual check in Task 2 Step 6 at 375px and 900px; verify-dist asserts the menu button has `aria-controls` + `aria-expanded` (Task 1).
3. **Unknown URLs:** `/nope/` and `/blog/nope/` show the styled 404, not S3 XML. Test: `dist/404.html` exists (Task 1) and S3 error document set (Task 5); post-deploy `curl -s -o /dev/null -w '%{http_code}' https://stejackson.com/nope/` returns `404` with HTML body (Task 6).
4. **Drafts leaking:** a `draft: true` post appears nowhere (no page, not in `/blog/`, RSS or sitemap). Test: fixture draft in Task 3.
5. **Stale pages after delete:** a page removed from the build is removed from S3. Test: workflow uses `sync --delete` covering HTML (Task 6); dry-run check `aws s3 sync dist/ s3://stejackson.com --delete --dryrun` lists old `assets/`/`images/` keys as deletions on first deploy.

---

### Task 1: Astro scaffold, base layout, sidebar, theme, verify script

**Files:**
- Create: `personal-site/site/package.json`, `package-lock.json`, `astro.config.mjs`, `tsconfig.json`, `.gitignore` (`node_modules/`, `dist/`, `.astro/`)
- Create: `personal-site/site/src/layouts/BaseLayout.astro`
- Create: `personal-site/site/src/components/Sidebar.astro`, `ThemeToggle.astro`
- Create: `personal-site/site/src/styles/global.css`
- Create: `personal-site/site/src/pages/index.astro` (placeholder "Hey, I'm Ste!"), `src/pages/404.astro`
- Create: `personal-site/site/public/robots.txt` (copy from `web-code/robots.txt`, sitemap line → `https://stejackson.com/sitemap-index.xml`), `public/favicon.svg`
- Test: `personal-site/site/scripts/verify-dist.mjs`

**Interfaces:**
- Produces: `BaseLayout` props `{ title: string; description: string; canonicalPath?: string }` (canonical = `new URL(canonicalPath ?? Astro.url.pathname, Astro.site)`); renders `<Sidebar />` + `<main><slot /></main>`.
- Produces: `Sidebar` nav items, in order: Blog `/blog/`, Projects `/projects/`, CV `/cv/`, Architecture `/architecture/`, About `/about/`; social links: email (`mailto:` only if present in web-code; else omit), GitHub, LinkedIn (URLs from `web-code/index.html` Socials section), RSS `/rss.xml`.
- Produces: CSS custom properties on `:root` / `[data-theme="light"]`: `--bg`, `--bg-elevated`, `--text`, `--text-muted`, `--accent`, `--border`, `--font-heading`, `--font-body`, `--font-mono`.
- Produces: npm scripts `dev`, `build` (`astro build`), `check` (`astro check`), `verify` (`node scripts/verify-dist.mjs`), `test` (`npm run check && npm run build && npm run verify`).
- Produces: `verify-dist.mjs` exports nothing; reads `dist/`, collects failures, prints each, exits 1 if any. Structured as a list of named checks so later tasks append to `REQUIRED_ROUTES` and add checks.

- [ ] **Step 1: Create branch** — `git switch -c feat/astro-redesign`

- [ ] **Step 2: Scaffold** — in `personal-site/`, `npm create astro@latest site -- --template minimal --no-install --no-git --typescript strict`, then `npm i` and add `@astrojs/check typescript @fontsource-variable/outfit @fontsource-variable/inter @fontsource-variable/jetbrains-mono`. Set `astro.config.mjs`: `site: 'https://stejackson.com'`, `trailingSlash: 'always'`, `build: { format: 'directory' }`.

- [ ] **Step 3: Write `scripts/verify-dist.mjs` with these checks (failing first)**

```
REQUIRED_ROUTES = ['index.html', '404.html']
check: every REQUIRED_ROUTES file exists in dist/
check: every dist/**/*.html (except 404.html) has exactly one
       <link rel="canonical" href="https://stejackson.com/<route>/"> matching its path
check: every page's <head> contains the theme inline script
       (marker: data-theme-init) and it appears before the first <link rel="stylesheet">
check: menu button has aria-controls and aria-expanded attributes
check: no <script src=...> anywhere in dist html (zero client JS bundles)
check: every internal href/src (starts with "/") resolves to a file in dist/
       ("/x/" → dist/x/index.html; "/x.ext" → dist/x.ext); external links skipped
check: no "taniarascia" or "tania.dev" string in any dist file
```

- [ ] **Step 4: Run** `npm run build && npm run verify` — Expected: FAIL (missing canonical, theme script, 404).

- [ ] **Step 5: Implement layout, sidebar, toggle, styles, 404**
  - Theme init: inline `<script is:inline data-theme-init>` in `<head>`: read `localStorage.theme`, else `prefers-color-scheme`, default dark; set `document.documentElement.dataset.theme`. Toggle button flips and stores it.
  - Dark palette direction: background ~`#1f2027`, elevated ~`#27282f`, text ~`#ededed`, muted ~`#a1a1aa`, accent coral ~`#e8807a`. Light: background ~`#fafafa`, text ~`#1f2027`, accent darkened until AA on light bg. Exact values are the builder's; verify contrast with a checker and note ratios in the commit message.
  - Fonts: Outfit (headings), Inter (body), JetBrains Mono (`--font-mono`: dates, logo, code) via `@fontsource-variable` imports in `BaseLayout`.
  - Layout: sidebar fixed ~300px with right border on ≥900px; below 900px a top bar with logo + menu button toggling the nav (button uses the same inline-script approach; menu must still be reachable without JS: nav visible by default, hidden by a `.js` class set by the init script).
  - Sidebar logo text: `stejackson` in mono; one-line bio from the web-code header ("Product Infrastructure Engineer | DevOps Specialist", "Building reliable, scalable infrastructure with code").
  - 404 page: "Page not found", link home, uses `BaseLayout`.

- [ ] **Step 6: Run** `npm test` — Expected: PASS, 0 errors from `astro check`.

- [ ] **Step 7: Commit** — `git add personal-site/site && git commit -m "feat(site): scaffold Astro site with sidebar layout and theme toggle"`

---

### Task 2: Content pages ported from web-code

**Files:**
- Modify: `personal-site/site/src/pages/index.astro`
- Create: `src/pages/projects.astro`, `cv.astro`, `architecture.astro`, `about.astro`
- Create: `src/components/Timeline.astro`, `ProjectCard.astro`
- Create: `src/data/projects.ts`, `src/data/experience.ts`
- Copy: `web-code/images/alvin.jpeg` → `src/assets/alvin.jpeg`; `web-code/images/personal-website.drawio.drawio.png` → `src/assets/architecture.png`
- Test: `scripts/verify-dist.mjs` (extend)

**Interfaces:**
- Consumes: `BaseLayout` (Task 1).
- Produces: `projects: { title: string; tagline: string; summary: string; highlights: string[]; featured: boolean }[]` (the four web-code projects; first two `featured`).
- Produces: `experience: { company: string; role: string; start: string; end: string; points: string[] }[]` (all CV roles incl. education separately as `education`).
- Produces: `Timeline` props `{ entries: { years: string; label: string; text: string }[] }`; years rendered in `--font-mono`.
- Produces: `ProjectCard` props = one `projects` item.

- [ ] **Step 1: Extend verify-dist** — add to `REQUIRED_ROUTES`: `projects/index.html`, `cv/index.html`, `architecture/index.html`, `about/index.html`. Add checks: `index.html` contains `<h1>` text `Hey, I'm Ste!`; `cv/index.html` contains `Twenty First Group` and `Sky Betting & Gaming`; `projects/index.html` contains all four titles (`PHP 7.4 to 8.1 Major Upgrade`, `Project Pipeline Optimization`, `ECS Migration from EKS`, `Personal Website & CI/CD`); every `<img>` in dist has non-empty `alt`.

- [ ] **Step 2: Run** `npm test` — Expected: FAIL on the new routes.

- [ ] **Step 3: Implement pages** — copy text verbatim from `web-code/index.html` (fix obvious typos only: "i" → "I", "isnt" → "isn't", "ive" → "I've", "to" → "too" in the Build section).
  - `/`: h1 `Hey, I'm Ste!`; subtitle `Product Infrastructure Engineer`; "A brief timeline" from `experience` (years `2021–2023`, `2023–2025`, `2025–now`, plus earlier roles if in CV); "Also:" line from Outside Work; `alvin.jpeg` beside timeline on ≥1200px with caption (Ste's dog, name from alt text in web-code); "Latest" section placeholder (filled in Task 3); featured projects as `ProjectCard`s with link to `/projects/`.
  - `/projects/`: all four `ProjectCard`s.
  - `/cv/`: Key Achievements, Experience, Education, then Skills & Technologies (moved from the Skills article).
  - `/architecture/`: Build narrative, then Architecture & Tech Stack, components, deployment flow (update flow text to: build with Astro → deploy from `main` only), `architecture.png` via `astro:assets` `<Image>`.
  - `/about/`: About Me, What I Focus On, Outside Work, Socials (LinkedIn/GitHub cards).
  - Drop the `#elements` demo and the skillicons.dev external image.

- [ ] **Step 4: Run** `npm test` — Expected: PASS.

- [ ] **Step 5: Manual visual check** — `npm run dev`; check `/`, `/cv/`, `/projects/` in both themes at 1440px, 900px and 375px: no horizontal scroll, sidebar collapses, timeline years align, image doesn't overlap text.

- [ ] **Step 6: Commit** — `git commit -m "feat(site): port about, projects, CV and architecture content"`

---

### Task 3: Blog collection, article, RSS, sitemap

**Files:**
- Create: `src/content.config.ts`
- Create: `src/content/blog/llm-security-work/index.md` + `architecture.png`, `routing.png`, `stages.png`
- Create: `src/content/blog/_fixtures/draft-fixture.md` (`draft: true`)
- Create: `src/pages/blog/index.astro`, `src/pages/blog/[...slug].astro`, `src/pages/rss.xml.js`
- Create: `src/layouts/PostLayout.astro`, `src/components/PostList.astro`
- Create: `src/lib/posts.ts`
- Modify: `astro.config.mjs` (add `@astrojs/sitemap` with `filter` excluding `/404/`), `src/pages/index.astro` (Latest section), `src/components/Sidebar.astro` (already links RSS)
- Test: `scripts/verify-dist.mjs` (extend)

**Interfaces:**
- Produces: collection `blog`, `glob({ pattern: '**/index.md', base: './src/content/blog' })` plus fixture pattern `_fixtures/*.md`, schema:
  `{ title: string; description: string; date: Date (z.coerce.date()); updated?: Date; tags: string[]; draft: boolean = false; mediumUrl?: string (url); heroImage?: image() }`
- Produces: `getPublishedPosts(): Promise<CollectionEntry<'blog'>[]>` in `src/lib/posts.ts` — excludes `draft`, sorted by `date` desc. Every consumer (blog index, post routes, RSS, home Latest) uses this; nothing calls `getCollection('blog')` directly.
- Produces: post URL `/blog/<id>/` where id = folder name (`llm-security-work`).
- Produces: `PostList` props `{ posts: CollectionEntry<'blog'>[]; groupByYear?: boolean }`.

- [ ] **Step 1: Extend verify-dist** — add `blog/index.html`, `blog/llm-security-work/index.html`, `rss.xml`, `sitemap-index.xml` to `REQUIRED_ROUTES`. Checks:
  - `blog/llm-security-work/index.html` has `<h1>` `Giving an LLM Security Work Without Giving It the Keys`, canonical `https://stejackson.com/blog/llm-security-work/`, contains link to `https://medium.com/@ste-jackson/giving-an-llm-security-work-without-giving-it-the-keys-6bfe28a449c4`, and 3 `<img>` with non-empty alt.
  - No file under `dist/` contains `draft-fixture` or the fixture's title `DRAFT FIXTURE DO NOT PUBLISH` (checks pages, `rss.xml`, sitemaps).
  - `rss.xml` contains `<link>https://stejackson.com/blog/llm-security-work/</link>`.
  - `index.html` contains a link to `/blog/llm-security-work/` (Latest section).

- [ ] **Step 2: Create draft fixture** with title `DRAFT FIXTURE DO NOT PUBLISH`, `draft: true`. Run `npm test` — Expected: FAIL on missing blog routes.

- [ ] **Step 3: Convert the article** from `~/Downloads/Giving an LLM Security Work Without Giving It the Keys.pdf` into `index.md`, text verbatim (headings: Routing is the hard part, How it works, Guardrails with its three sub-headings, Impact, What's next; bold caveat paragraph kept bold; bullet lists kept). Frontmatter: `date` = Medium publish date (read from the Medium page; if unavailable ask Ste), `description` = first paragraph's first sentence, `tags: [aws, security, ai, terraform]`, `mediumUrl` as above. Extract the three diagrams: `uvx --from pymupdf python -c` script (or `brew install poppler` + `pdfimages -png`) into the post folder; place each at its original position in the text. Footer note in `PostLayout` when `mediumUrl` set: "Originally published on Medium" linking to it.

- [ ] **Step 4: Implement** `posts.ts`, `PostList`, `/blog/` (grouped by year, date in mono, tags), `[...slug].astro` (`getStaticPaths` from `getPublishedPosts()`), `PostLayout` (title, date, reading time = `Math.ceil(words / 200)` min, tags, body, Medium note), `rss.xml.js` (`@astrojs/rss`, items from `getPublishedPosts()`), home Latest (4 newest + "All posts" link), sitemap integration. Code blocks: `markdown.shikiConfig.themes { light, dark }` keyed off `[data-theme]`.

- [ ] **Step 5: Run** `npm test` — Expected: PASS.

- [ ] **Step 6: Manual check** — read the post in both themes; diagrams legible, lists intact, no PDF artefacts (hyphenation, page-break joins like "non-engineers").

- [ ] **Step 7: Commit** — `git commit -m "feat(site): add blog with first article, RSS and sitemap"`

---

### Task 4: Docker, Makefile, remove web-code, docs

**Files:**
- Modify: `personal-site/Dockerfile`, `personal-site/.dockerignore`
- Delete: `personal-site/web-code/` (whole directory)
- Modify: `personal-site/README.md`, root `README.md`
- Create: `personal-site/site/README.md` (short: dev, writing a post, frontmatter fields)

**Interfaces:**
- Consumes: `npm run build` → `personal-site/site/dist/`.

- [ ] **Step 1: Dockerfile** — stage `build`: `node:22-alpine`, `WORKDIR /app`, copy `site/package*.json`, `npm ci`, copy `site/`, `npm run build`. Stage 2: `nginx:alpine`, `COPY --from=build /app/dist/ /usr/share/nginx/html/`, `EXPOSE 80`. `.dockerignore`: allow `Dockerfile`, `site/**`; exclude `site/node_modules`, `site/dist`, `site/.astro`.

- [ ] **Step 2: Verify** — from repo root `make local-personal`; `curl -s localhost:8080/blog/llm-security-work/ | grep -c "Giving an LLM"` → ≥1; `curl -s -o /dev/null -w '%{http_code}' localhost:8080/cv/` → `200`. Stop the container you started.

- [ ] **Step 3: Delete** `personal-site/web-code/` (`git rm -r`). Grep repo for `web-code` and fix remaining references (READMEs, workflow handled in Task 6).

- [ ] **Step 4: Docs** — `personal-site/README.md`: replace HTML5 UP template text with Astro stack, local dev (`npm run dev` / `make local-personal`), writing a post (folder + `index.md` + frontmatter), deploy-from-main note, Medium canonical follow-up. Root README: unchanged commands, mention build step.

- [ ] **Step 5: Run** `cd personal-site/site && npm test` — Expected: PASS.

- [ ] **Step 6: Commit** — `git commit -m "chore(site): multi-stage Dockerfile, remove HTML5 UP template, update docs"`

---

### Task 5: Terraform S3 website error document

**Files:**
- Modify: `personal-site/infrastructure/main.tf`

**Interfaces:**
- Produces: `aws_s3_bucket_website_configuration.website` (bucket `aws_s3_bucket.websiteBucket.id`, `index_document { suffix = "index.html" }`, `error_document { key = "404.html" }`) plus `import { to = aws_s3_bucket_website_configuration.website  id = "stejackson.com" }`.

- [ ] **Step 1: Add resource + import block** after the bucket resource.

- [ ] **Step 2: Validate** — `cd personal-site/infrastructure && terraform fmt -check && terraform init -input=false && terraform validate`. Expected: Success. (Requires Ste's personal AWS creds for init against `personalwebsitestate`; if unavailable, run `terraform init -backend=false` for validate and leave plan to the PR workflow.)

- [ ] **Step 3: Plan** — `terraform plan -no-color` if creds available, else from the PR workflow run in Task 6. Expected exactly: `1 to import, 0 to add, 1 to change, 0 to destroy`, change = `error_document` added. Show the plan to Ste. Any destroy/replace: stop and report.

- [ ] **Step 4: Commit** — `git commit -m "feat(infra): manage S3 website config and set 404 error document"`

---

### Task 6: Deploy workflow

**Files:**
- Modify: `.github/workflows/deploy-personal-site.yaml`

**Interfaces:**
- Consumes: `personal-site/site` npm `test` script; `personal-site/infrastructure`.

- [ ] **Step 1: Rewrite workflow** with:
  - Triggers: `push` (branches `[main]`, paths `personal-site/**`, `.github/workflows/deploy-personal-site.yaml`), `pull_request` (same paths), `workflow_dispatch`.
  - `permissions: contents: read`; `concurrency: group: deploy-personal-site-${{ github.ref }}`, `cancel-in-progress: false` for main.
  - Job `changes`: `dorny/paths-filter@v4` outputs `infra` (`personal-site/infrastructure/**`) and `site` (`personal-site/site/**`, workflow file). Replaces the `all_in_infra` loop (fixes mixed-change skip).
  - Job `build`: `actions/checkout@v7`; `actions/setup-node@v7` (`node-version-file: .tool-versions`, `cache: npm`, `cache-dependency-path: personal-site/site/package-lock.json`); `npm ci`; `npm test`; `lycheeverse/lychee-action@v2` offline over `personal-site/site/dist` (`--offline --root-dir`); upload `dist` with `actions/upload-artifact@v7`.
  - Job `terraform` (if `changes.outputs.infra == 'true'`): `hashicorp/setup-terraform@v4`, init, validate, plan; `apply -auto-approve` step gated `if: github.event_name == 'push' && github.ref == 'refs/heads/main'`.
  - Job `deploy` (needs `build`, `terraform` (allow skipped); download via `actions/download-artifact@v8`; `if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main' && !failure() && !cancelled()`): download artifact; `aws-actions/configure-aws-credentials@v6` (eu-west-2, existing secrets); then in order:
    1. `aws s3 sync dist/_astro s3://stejackson.com/_astro --cache-control "public,max-age=31536000,immutable"`
    2. `aws s3 sync dist/ s3://stejackson.com --delete --exclude "*.html" --exclude "_astro/*" --cache-control "public,max-age=3600,must-revalidate"`
    3. `aws s3 sync dist/ s3://stejackson.com --delete --exclude "*" --include "*.html" --cache-control "public,max-age=300,must-revalidate" --content-type "text/html"`
    4. `aws s3 sync dist/_astro s3://stejackson.com/_astro --delete` (prunes old hashed assets after HTML points at new ones)
    5. `aws cloudfront create-invalidation --distribution-id E2K47EF7K7B2LH --paths "/*"`
  - Remove `__ASSET_VERSION__` injection and the top-level `env` access-key block (credentials come only from the configure step).
  - Note: `workflow_dispatch` on a non-main ref builds but does not deploy.

- [ ] **Step 2: Lint** — `actionlint .github/workflows/deploy-personal-site.yaml` (install via `brew install actionlint` if missing). Expected: no errors.

- [ ] **Step 3: Commit and push branch, open PR** — `git commit -m "ci(site): build Astro site, deploy only from main, bump actions"`; push `feat/astro-redesign`; open PR (follow version-control-conventions skill). Expected on PR: `changes`, `build` pass; `terraform` shows plan (`1 to import, 1 to change, 0 to destroy`); `deploy` skipped. Show plan to Ste.

- [ ] **Step 4: Post-merge verification (after Ste merges)** — workflow on `main` green; `curl -sI https://stejackson.com/blog/llm-security-work/` → 200; `curl -s -o /dev/null -w '%{http_code}' https://stejackson.com/nope/` → `404` and body contains `Page not found`; `curl -sI https://stejackson.com/_astro/<any>.css | grep -i cache-control` → `immutable`; old `https://stejackson.com/assets/css/main.css` → 404 (proves `--delete`).

- [ ] **Step 5: Remind Ste** — set Medium "Customize canonical link" to `https://stejackson.com/blog/llm-security-work/`.
