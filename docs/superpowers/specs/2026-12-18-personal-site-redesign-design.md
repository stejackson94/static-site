# Personal site redesign: Astro, sidebar layout, blog

Date: 2026-12-18
Status: draft, awaiting approval

## Intent

Restyle stejackson.com in the visual style of taniarascia.com (dark theme, fixed left
sidebar, large heading, monospace timeline, coral accent links) and turn it from a
one-page portfolio into a portfolio plus blog. Ste's Medium articles move onto the site,
and the site becomes the canonical home for them.

Audience is both: people evaluating Ste (recruiters, hiring managers) scanning CV and
projects, and engineers reading articles and how the site is built.

## Goals

- Multi-page static site with a persistent left sidebar: logo/name, theme toggle, short
  bio, nav, social icons, footer links.
- Home page led by a "brief timeline" of Ste's career, then latest posts and projects.
- Blog: list page plus one page per article, written in Markdown going forward.
- Ste's existing Medium article moved onto the site as Markdown, images stored locally.
- Site is canonical for articles (`rel=canonical` to stejackson.com).
- RSS feed and sitemap.
- Dark by default, light theme toggle, preference persisted.
- Deploy workflow builds the site and uses latest major versions of all actions.
- Local dev via `make local-personal` keeps working.

## Non-goals

- OIDC for the deploy workflow (keep current access-key secrets for now; flagged as a
  known security debt).
- Infra changes beyond the S3 website error document (see Infrastructure).
- Comments, search, analytics, newsletter signup.
- Automated Medium sync or an importer script (one post; converted by hand).
- "Shelves"/series concepts from the reference site.

## Anti-goals

- Cloning the reference site: no copying of Tania Rascia's illustration (ram mascot),
  wording, "tania.dev" branding, or source code/CSS. Only the general visual direction
  (layout, palette feel, type pairing) is borrowed. All content and assets are Ste's.
- Shipping client-side JS beyond the theme toggle.
- Breaking the existing deploy (bucket, CloudFront distribution, cache headers).

## Constraints

- Hosting: S3 bucket `stejackson.com` behind CloudFront `E2K47EF7K7B2LH`. Origin is the
  S3 **website endpoint**, so `/blog/foo/` resolves to `/blog/foo/index.html` without
  any CloudFront function. Use Astro's default `build.format: 'directory'` and
  `trailingSlash: 'always'` to match.
- Node 22 (repo `.tool-versions`: `nodejs 22.14.0`).
- Deploy workflow: `.github/workflows/deploy-personal-site.yaml`, triggered on
  `personal-site/**`. HTML uploaded with `max-age=300`, other assets `max-age=3600`.

## Approaches considered

1. **Astro (chosen).** Markdown content collections with a typed frontmatter schema,
   zero JS by default, official `@astrojs/rss` and `@astrojs/sitemap`, layout written
   once as components, hashed asset filenames. Cost: `package.json` and a framework.
2. **Eleventy.** Same Markdown flow, templates closer to plain HTML, lighter tooling.
   Rejected: no content schema, more hand-built glue (RSS, images).
3. **Hand-written HTML, blog links out to Medium.** No build change. Rejected: articles
   would not live on the site, which is the point of the blog.

Hugo also considered and dropped: fiddly templating, adds a Go toolchain next to Node.

Ste picked Astro.

## Design

### Repo layout

Astro project replaces `personal-site/web-code/`:

```
personal-site/
  site/                      # Astro project (replaces web-code/)
    astro.config.mjs
    package.json / package-lock.json
    src/
      content.config.ts      # blog collection schema
      content/blog/*.md      # articles (imported + new)
      layouts/BaseLayout.astro, PostLayout.astro
      components/Sidebar.astro, ThemeToggle.astro, Timeline.astro, PostList.astro, ProjectCard.astro
      pages/index.astro, blog/index.astro, blog/[...slug].astro,
            projects.astro, cv.astro, architecture.astro, about.astro, rss.xml.js, 404.astro
      styles/global.css
    public/                  # images, favicon, robots.txt, architecture diagram
  Dockerfile                 # multi-stage: node build -> nginx
  infrastructure/            # unchanged
```

Old `web-code/` removed in the same PR (git history keeps it). HTML5 UP attribution
file goes with it since the template is no longer used.

### Pages and content mapping

| Route | Source content |
|---|---|
| `/` | Hero ("Hey, I'm Ste!" + one-line role), brief timeline (from CV experience), "Also:" interests line (from Outside Work), dog photo in the illustration slot, Latest posts (4) with "All posts" link, featured projects |
| `/blog/` | All posts, newest first, grouped by year, with tags |
| `/blog/<slug>/` | Article; title, date, reading time, tags, "Originally published on Medium" note for imported posts |
| `/projects/` | The four existing project case studies as cards |
| `/cv/` | Key achievements, experience, education, skills (current Skills section merges here) |
| `/architecture/` | Current Architecture + Build sections, diagram |
| `/about/` | About Me, What I Focus On, Outside Work, socials |
| `/rss.xml`, `/sitemap-index.xml`, `/404.html` | generated |

Template demo section `#elements` dropped.

### Visual style

- Dark default: near-black blue-grey background, off-white text, muted grey secondary
  text, coral accent for links (underlined) and the status dot. Light theme inverts to
  off-white background with the same accent darkened for contrast (WCAG AA).
- Type: geometric sans for headings (e.g. Outfit), neutral sans for body (e.g. Inter),
  monospace for dates, logo and code (e.g. JetBrains Mono). Self-hosted via
  `@fontsource` packages, no Google Fonts call.
- Sidebar fixed on desktop with a vertical divider; collapses to a top bar with a
  menu button below ~900px.
- Theme toggle: inline script in `<head>` reads `localStorage` / `prefers-color-scheme`
  before paint to avoid flash; sets `data-theme` on `<html>`.
- Code blocks styled with Astro's built-in Shiki, dual light/dark themes.
- Nav icons: simple emoji or small SVGs, Ste's own pick, not copied icon art.

### Blog content model

Frontmatter schema (`src/content.config.ts`, Zod):

```
title: string
description: string
date: date
updated?: date
tags: string[]
draft: boolean = false
mediumUrl?: url        # original Medium URL for imported posts
heroImage?: image
```

Drafts excluded from build output, RSS and sitemap. Canonical URL is always the
stejackson.com URL.

### Medium import

One published post today ("Giving an LLM Security Work Without Giving It the Keys"),
so no importer script: hand-convert it to `src/content/blog/llm-security-work/index.md`
from Ste's PDF copy (`~/Downloads/Giving an LLM Security Work Without Giving It the
Keys.pdf`). Its three diagrams (architecture overview, routing flow, stages flow) are
extracted from the PDF (builder's call; Ste may swap in originals later) and stored
alongside it with descriptive alt text. Post is on Ste's own Medium profile:
`mediumUrl: https://medium.com/@ste-jackson/giving-an-llm-security-work-without-giving-it-the-keys-6bfe28a449c4`.

Manual follow-up for Ste: on the Medium post, set "Customize canonical link" to the
stejackson.com URL.

### Infrastructure

S3 website config exists but was set in the console and has no error document (S3
returns raw XML for missing pages). Add to `personal-site/infrastructure/main.tf`:

- `aws_s3_bucket_website_configuration` for `stejackson.com`: `index_document =
  "index.html"`, `error_document = "404.html"`.
- `import` block adopting the existing website configuration (id: `stejackson.com`).

Expected plan: 1 import, 1 in-place update (error document added), 0 destroy/replace.
Plan output shown to Ste before apply. Bucket policy, public access block and state
locking stay out of scope (state backend has no lock table; single writer, low risk).

### Deploy workflow

`.github/workflows/deploy-personal-site.yaml` changes:

- All actions bumped to latest major versions at build time (`actions/checkout`,
  `actions/setup-node`, `hashicorp/setup-terraform`, `aws-actions/configure-aws-credentials`);
  confirm versions from each action's releases when implementing.
- Website job: `setup-node` (from `.tool-versions`, npm cache) → `npm ci` →
  `npm run build` in `personal-site/site/` → sync `dist/`.
- Remove `__ASSET_VERSION__` injection (Astro hashes asset names).
- S3 upload: `/_astro/*` hashed assets get `public,max-age=31536000,immutable`; other
  non-HTML assets keep `max-age=3600`; HTML keeps `max-age=300`.
- Fix stale HTML bug: today HTML is excluded from `sync --delete`, so removed pages
  linger. Use a sync with `--delete` for HTML too (`--exclude "*" --include "*.html"`).
- Deploy only from `main` (Ste's decision). Pushes to `main` touching
  `personal-site/**`: build, deploy, and `terraform apply` when infra changed. Pull
  requests: build only, plus `terraform plan` when infra changed; no S3 sync, no
  invalidation, no apply. Today any branch push deploys to prod, and with `--delete`
  on HTML that would let a half-finished branch remove live pages.
- `check` job bug fix: today Terraform runs only when *every* changed file is under
  `infrastructure/`, so mixed PRs (like this one) skip it silently. Change to *any*
  infra file changed.
- `check` job's `git diff HEAD^ HEAD` replaced with a diff against the PR base on
  pull requests (e.g. `dorny/paths-filter` or `git diff origin/${base}...HEAD`).
- Keep access-key auth (OIDC out of scope).

### Local dev

- `npm run dev` in `personal-site/site/` for authoring (hot reload).
- Dockerfile becomes multi-stage: `node:22-alpine` runs `npm ci && npm run build`,
  `nginx:alpine` serves `dist/`. `.dockerignore` updated. `make local-personal`
  unchanged.

### Docs

Update `personal-site/README.md` (stack, local dev, writing a post, Medium import) and
root `README.md` where it references `web-code`.

## Rollback

Roll forward, don't revert. Reverting the merge would bring back the old workflow,
which excludes HTML from `--delete` (new pages stay live), deletes `_astro/` (those
pages lose their CSS), and runs Terraform only when *every* changed file is infra, so
the revert skips Terraform and the next infra-only commit would plan to **destroy**
`aws_s3_bucket_website_configuration`, switching off website hosting behind CloudFront.

To undo a bad site change: revert or fix the offending commit on `main` (the new
workflow stays), or re-run the deploy for an earlier good commit. If the Astro site
itself must go, replace it in a new PR that keeps this workflow; never remove the
website configuration resource without a `removed { from = ... lifecycle { destroy =
false } }` block.

## Left to the builder

- Exact colour values, font choices within the stated direction, spacing.
- Component breakdown beyond the list above.
- Test approach: build succeeds, `astro check` passes, link check over `dist/`
  (e.g. lychee or a small script), frontmatter schema enforced by Astro at build.
