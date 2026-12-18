---
title: Giving an LLM Security Work Without Giving It the Keys
description: An agent that routes every AWS Security Hub finding to the team that owns it, by PR, issue or ticket, without ever writing to AWS.
date: 2026-12-18
tags: [cybersecurity, devsecops, ai, ai-development, devops]
mediumUrl: https://medium.com/@ste-jackson/giving-an-llm-security-work-without-giving-it-the-keys-6bfe28a449c4
---

![Architecture overview: AWS Container registries, Security Hub, Terraform state and IAM Access Analyzer feed the engineer's machine running the agent and Claude Code. Short-lived tokens, findings, IDs/ARNs/names only, and unused access evidence flow in. PRs, issues and plan comments go to service repos on GitHub, where people merge and GitHub Actions runs terraform plan and apply. Ticket text goes to ticket tracking software. CI applies the change back to AWS.](./architecture.png)

These days, keeping on top of security can be overwhelming and you sometimes feel like you can't keep up fast enough - CVEs rear their head every week and standards keep moving. Here's a potential solution.

**One caveat - nothing goes out without approval from a person, and the agent NEVER writes to AWS.**

I came up with the idea of an agent that looks at your AWS Security Hub and routes every finding to the team that owns it either by PR, issue or ticket - but how? A finding points to an ARN. You just need to find which repo that ARN lives in and then fix it.

## Routing is the hard part

Now you could use tags, however that requires a human to keep them up to date via code - one of the things that doesn't require a human and you get for free from Terraform is the state file. The ARN is in the state file, and every state file belongs to a repo - so that's your golden ticket to finding them.

When the "indexer" runs as part of the flow, it only keeps what it needs to map the ARN to the repo, the rest it forgets about. We also treat state as being sensitive info, no LLM ever reaches it - it's only ever read, never written. Not everything lives in Terraform - anything the index can't map gets raised in a ticket for a person to review.

![Routing flow: a security finding points at an ARN, Terraform state holds the ARN, the state file's repo is the owning repo, which gets a PR or issue for that team. If the ARN is not in state, a ticket is raised for a person to review.](./routing.png)

## How it works

So this whole thing as you will see in the diagram below has "stages" - each can be run individually if you like however, it's not often I do this and I generally run the entire flow in one go - one command. Here's how it flows:

![Stages: Index maps state files to repos, Plan bundles findings, Fix has Claude edit files, Checks run fmt, build and tests. Findings that need a person become an issue or ticket. If checks fail nothing is pushed; if they pass the change is approved, then raised as a PR.](./stages.png)

And a few that aren't in the diagram:

- Review - I approve every PR and issue before anything goes out.
- Review plans - each PR gets a plain-English summary of its CI plan.
- Report - one issue per repo for anything that needs a person, written so non-engineers can follow it: what's wrong, why it matters, what it costs.

Findings with the same cause in the same repo become one fix - e.g. one outdated base image, however many CVEs it causes. Not everything can be a PR though, so how does it decide?

PR = routine hygiene: patching container images, trimming unused IAM access, and a small set of Security Hub controls.

Issue = anything that needs a person to decide - usually because it costs money, or it's not safe for the agent to change on its own.

For Security Hub controls, if a fix is merged and the resource is still failing a week later, it comes back.

Each run is capped at 10 fixes - every fix costs a Claude run, and 10 PRs is something I can actually review. A whole backlog isn't.

It takes one fix from each category in turn, otherwise container CVEs - by far the biggest queue - would take every slot. Within each category, base image fixes go first (one bump clears CVEs across loads of services), then whichever fix clears the most findings. Up to 4 run at once, never two in the same repo.

Now I've mentioned a few times how it's read-only - that's enforced in the code today, there's no write path at all. The next step is dedicated read-only agent roles, so IAM enforces it too.

## Guardrails

I like to use AI as much as the next person, however we have all seen how it sometimes does what it wants and has a mind of its own so it was important I implemented some guardrails for this project.

### What the agent can't do

- Read-only in AWS - state access and the LLM's access are kept separate, and it won't even start if they're the same
- Claude only edits files - it can't commit, push or call AWS
- It only sees the repo it's fixing - never state, credentials or anything else

### How changes get checked

- We check the diff, never what the LLM says it did
- Every category has rules for what it's allowed to change, and checks that enforce them
- Those checks are allow-lists, not deny-lists - a deny-list only catches what you thought of
- We try to break our own guardrails before we trust them - every hole found becomes a new check with a test

### How a person signs off

- Dry run by default - I review every PR and issue on a local page first
- What gets published is exactly the diff I approved, checked by hash - no second LLM run
- Every PR gets a risk rating and a plain-English summary of its CI plan, which shouts if anything's being destroyed or replaced
- One config line turns PRs off
- Findings never get posted anywhere public
- People merge, always

## Impact

So what's it actually done? Every finding now has a route - a PR, an issue or a ticket - so it's either getting fixed or someone can pick it up.

99% of findings get matched to the repo that owns them automatically, no one has to triage them by hand - the only manual step is me approving the PR before it goes out. Over 90% of the PRs it's raised have been merged.

Every merged PR keeps our security posture moving in the right direction, standards stay up to date, and it doesn't take hours out of anyone's day.

## What's next

The approval page was there for the pilot - we wanted to prove the output was valid and useful before trusting it, as we know AI can hallucinate! Once it's consistently earned that trust, the next step is letting it run end to end on its own - pull the findings, work out the fix, raise the PRs. People still review and merge every one, that doesn't change.

Alongside that, dedicated read-only agent roles so IAM enforces what the code already does.

If you're drowning in findings too, start with your state files - the rest follows.
