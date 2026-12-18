# stejackson.com site

Astro static site. Output goes to `dist/` and is synced to S3 by CI.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload at http://localhost:4321/ |
| `npm test` | `astro check`, build, then `scripts/verify-dist.mjs` over `dist/` |
| `npm run preview` | Serve the last build |

## Writing a post

1. Create a folder named after the URL slug: `src/content/blog/my-post/`.
2. Add `index.md` and put any images next to it, referenced as `./image.png`.
3. Frontmatter:

```yaml
---
title: My post title
description: One sentence for listings, RSS and search results.
date: 2026-12-18
tags: [aws, terraform]
draft: true          # optional; drafts never reach the built site
updated: 2027-01-05  # optional
mediumUrl: https://medium.com/...  # optional; adds "Originally published on Medium"
---
```

The post appears at `/blog/my-post/`, on `/blog/`, in the home page's Latest list and in `/rss.xml`. Every image needs alt text; `npm test` fails without it.

`src/content/blog/_fixtures/draft-fixture.md` is a test fixture: it proves drafts stay out of the build. Leave it as `draft: true`.

## Where things live

- `src/layouts/BaseLayout.astro`: page shell, theme init script, meta and canonical tags
- `src/components/Sidebar.astro`: nav, bio and social links
- `src/data/`: CV, timeline and projects content
- `src/styles/global.css`: colours (both themes), fonts and shared styles
