# Various Static Sites

## Personal-Site
My personal website, CV and blog, built with Astro. See [personal-site/README.md](./personal-site/README.md).

## Wedding-Site
This will host our wedding website

## Deploy Workflows
Both site deploy workflows support manual runs from the GitHub Actions UI via `workflow_dispatch`:
1. `deploy-personal-site.yaml`
2. `deploy-wedding-site.yaml`

## Local Testing
From the repo root, use the Makefile targets below:

```bash
make local-personal
make local-wedding
```

`local-personal` builds the Astro site in Docker and serves it on `http://localhost:8080/`; `local-wedding` serves on `http://localhost:8081/`.
