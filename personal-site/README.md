# Personal Website
## Overview

This holds the code used to build and deploy my personal website, [stejackson.com](https://stejackson.com).

- `site/`: the website, built with [Astro](https://astro.build). Pages, layout and styles live in `site/src/`, blog posts in `site/src/content/blog/`. See [site/README.md](./site/README.md) for writing a post.
- `infrastructure/`: Terraform for the S3 bucket, its static website config, the CloudFront distribution and the ACM cert.
- `Dockerfile` + `nginx.conf`: build the site and serve it locally the same way S3 + CloudFront do.

The first version used an HTML5 UP template (still in git history). The core of my L&D here was around Cloudflare, Terraform and GitHub Actions.

The domain was purchased from [NameCheap](https://www.namecheap.com/) and then transferred to [Cloudflare](https://www.Cloudflare.com/en-gb/)

# Architecture
The architecture diagram lives on the site itself: [stejackson.com/architecture](https://stejackson.com/architecture/). Its source is [`site/src/components/ArchitectureDiagram.astro`](./site/src/components/ArchitectureDiagram.astro), an inline SVG, so update it in the same PR as any change to the workflow or `infrastructure/`.

In short:

- **Serving a request:** visitor → Cloudflare (DNS, WAF, DDoS protection) → CloudFront (ACM cert, security headers, caching) → S3 static website endpoint (including `404.html` for unknown URLs).
- **Shipping a change:** pull request (Astro build, tests, link check, `terraform plan`) → merge to `main` (`terraform apply` if infra changed) → upload to S3, delete stale files, invalidate CloudFront.

# Local Development
Needs Node 24 (pinned in the repo's `.tool-versions`) for the dev server, or just Docker for the production-style build.

While writing, run the dev server with hot reload from `personal-site/site/`:

```bash
npm ci
npm run dev        # http://localhost:4321/
npm test           # astro check + build + verify the built site (routes, canonicals, links, drafts)
```

To check the production build before merging, from the repo root run:

```bash
make local-personal
```

This builds the site in Docker and serves it with nginx at `http://localhost:8080/`, including the 404 page for unknown URLs. `scripts/smoke-docker.sh` does the same build and checks the key routes automatically.

You can also build and run directly using the Dockerfile in this folder.

From inside `personal-site/`:

```bash
docker build -t ste-personal-site-local .
docker run --rm -p 8080:80 ste-personal-site-local
```

Then open `http://localhost:8080/`.

If you are making changes, stop the running container and rebuild the image to pick up updates.

# Deployment Overview 
I did a large chunk of the site locally before committing to GitHub, then you should be able to see subsequent commits after that once i was set on the template. Once I did this I manually upladed the files to my s3 bucket as the backend for the site was already functioning as my old website is inside the folder old-personal-site in the root of the repo. 

## Adding a domain to Cloudflare
Plenty of guides around, the Cloudflare docs are great along side [this](https://mikefallows.com/posts/add-a-custom-url-to-cloudfront-with-cloudflare/) site I found with a blog post on but it was largely easy and self explanatory. 

##  Terraform
The terraform for this stands up the s3 bucket, the cloudfront distribution and the ACM cert. This was a unqiue scenario in that I had already created the infra in the console and just wanted to replicate it in code. I could have wrote this all out from fresh however I found two tools that helped me here. 
1. [This](https://developer.hashicorp.com/terraform/language/import/generating-configuration) allowed me to point at a resource I already had created and TF would generate the HCL for it 
2. [This](https://developer.hashicorp.com/terraform/cli/import/usage) allowed me to then import the resources in to my state which I set up in s3. 

This saved me a load of time and effort and was a good way of learning another side of TF. 

## GitHub Action
`.github/workflows/deploy-personal-site.yaml` runs on changes under `personal-site/**`:

- **Pull requests:** build and test the site, run an offline link check, and `terraform plan` when anything under `infrastructure/` changed. Nothing is deployed.
- **Push to `main`:** the same, then `terraform apply` (when infra changed), sync the built site to S3 and invalidate CloudFront. Only `main` ever deploys.
- **Manual (`workflow_dispatch`):** deploys only when run on `main`.

Cache headers set on upload:

| Files | Cache-Control |
|---|---|
| HTML | `public,max-age=300,must-revalidate` |
| `_astro/*` (content-hashed) | `public,max-age=31536000,immutable` |
| Everything else | `public,max-age=3600,must-revalidate` |

Everything is uploaded before anything is deleted, so the live site never points at missing files mid-deploy. A final `--delete` pass removes pages and files no longer in the build. Old hashed files under `_astro/` are kept, because visitors may still hold HTML that references them; they're small, so prune them by hand occasionally if you want.

## Rolling back
Roll forward rather than reverting this workflow: fix or revert the bad commit on `main` and let the current workflow deploy it. Reverting to the pre-Astro workflow would leave new pages live without CSS and could make a later Terraform run destroy the S3 website configuration (taking the site down). If the website configuration ever has to leave Terraform, use a `removed { ... lifecycle { destroy = false } }` block.

Manual runs (`workflow_dispatch`) only apply Terraform if the latest commit touched `infrastructure/`.

## Medium
Posts first published on Medium are canonical here. After publishing a post on the site, set "Customize canonical link" on the Medium post to its stejackson.com URL.
