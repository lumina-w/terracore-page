# Roadmap

Pending work on this repository. Each item says what is missing and who it depends on; a closed item is deleted (its history stays in git and the pull requests).

## Contents

<!-- toc -->

- [Landing chatbot (pending)](#landing-chatbot-pending)
- [Owner operations](#owner-operations)
- [Brand icons](#brand-icons)
- [Engineering standards adoption (audit 2026-12-07)](#engineering-standards-adoption-audit-2026-12-07)
  - [Repo settings and metadata](#repo-settings-and-metadata)
  - [1. Agent and git flow text](#1-agent-and-git-flow-text)
  - [2. Enforcement layers](#2-enforcement-layers)
  - [3. Path standard](#3-path-standard)
  - [4. Pull request flow into dev](#4-pull-request-flow-into-dev)
  - [5. Promotion and release](#5-promotion-and-release)
  - [6. Delivery](#6-delivery)
  - [7. Container dependencies](#7-container-dependencies)
  - [8. AI agents](#8-ai-agents)
  - [10. Environment](#10-environment)
  - [Documentation standard](#documentation-standard)
  - [Security testing](#security-testing)

<!-- tocstop -->

## Landing chatbot (pending)

Commercial chatbot of the landing, without RAG, from the TerraCore AI assistants proposal. Not implemented; do not announce publicly as available. Product-wide decisions live in `terracore-back`, `docs/roadmap.md`, "Product".

- **Scope**: prices, plans, frequently asked questions and handoff to support or WhatsApp. Nothing about the app or the usage guide.
- **Model**: Anthropic API, Claude Haiku 5.5 (`claude-haiku-5-5`), with a system prompt that carries the commercial content of the landing. The key lives only in the Vercel environment variables, never in the client or the repository. No access to customer data.
- **Implementation**: Vercel Function `api/chat.ts` with no npm dependencies, only `fetch` (the same pattern as the former `api/lead.ts`, removed in `6be9c22`). Widget: an Astro component with vanilla JS.
- **Security**:
  - Rate limiting per IP. The proposal used a counter in the shared Supabase, which this landing no longer uses (`6be9c22`): pick the store when implementing.
  - Validate the input length.
  - Update the CSP in `vercel.json`.
  - System prompt instructions against prompt injection and to stay on topic.
- **Proposed limits** (adjustable after measuring the real cost): 10 messages per session, 30 per IP per hour, input of at most 500 characters, answer of at most 500 tokens. On reaching a limit answer 429 with a clear message; monthly spend limit set in the Anthropic console, with an alert at 80%.

## Owner operations

- [ ] **Required checks**: confirm that branch protection on `dev`, `stg` and `main` requires the `ci / ...` check names of `ci.yml` (it uses `shared-ci-astro.yml`; exact job names not verified) and `pr-title / PR title (Conventional Commits)`; with the old bare names the check never resolves. Not verified (needs the owner's admin access). Depends on: the owner.

## Brand icons

- [ ] **PWA icons and favicons**: `site.webmanifest` has no maskable icon. Add `icon-maskable-512.png` (logo inside the safe zone) with `purpose: maskable`, and regenerate `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `favicon-16x16.png`, `favicon-32x32.png` and `logo.ico` (today 16 px only; make it 16, 32 and 48 px) from the brand master. Add the square brand logo (`terracore-logo.png` and `.webp`). The change is on the branch `chore/refresh-brand-icons` (pushed, no pull request yet). Depends on: the owner.

## Engineering standards adoption (audit 2026-12-07)

Read-only audit of this repository against engineering-standards v1.14.1, taken on 2026-12-08 (UTC), rechecked on 2026-12-09 against `origin/dev`. Each item is a gap to close, normally through the repository's `Adopt engineering-standards` issue. Branch protection details (reviews, admins, push allowlist) could not be read and are not listed.

### Repo settings and metadata

- [ ] **License**: LICENSE says "Lumina W", internal-use text, not the template.

### 1. Agent and git flow text

- [ ] **AGENTS.md**: Missing.
- [ ] **CLAUDE.md imports**: only `@.claude/shared-git-flow.md`; also says CI runs on `[self-hosted, build, terracore]` while every caller uses `ubuntu-latest` (stale).

### 2. Enforcement layers

- [ ] **Layer 1**: No dev-standards package, no devcontainer.

### 3. Path standard

- [ ] **no-parent-paths caller**: Missing (agent PR #263 "adopt the path standard" open).
- [ ] **`@/` mapping + lint**: `tsconfig.json` uses `@components/*`, `@atoms/*`...; no `@/*`, no `no-restricted-imports`; 33 files with relative imports.

### 4. Pull request flow into dev

- [ ] **commitlint config**: `dev-standards-ref: v0.6.0`.
- [ ] **validate-pr-base**: No `auto_merge_enabled`.
- [ ] **Claude Code Review**: Fails on promotion PR (cross-cutting 1).

### 5. Promotion and release

- [ ] **Promotion merging**: Runs `47944773182` and `47685181429` failed; PR #200 still open since 2026-12-06; main last updated 2026-11-25.
- [ ] **stg/main workflows**: stg `@v0.14.0`, main `agents@v4`; `dependabot.yml` on stg/main.
- [ ] **release.yml**: Missing; no tags.

### 6. Delivery

- [ ] **Vercel prebuilt from `build` stage**: No Dockerfile; Vercel builds itself (container standard rule 7).

### 7. Container dependencies

- [ ] **Dockerfile with four stages, `.dockerignore`**: Neither exists.
- [ ] **devcontainer**: Missing.

### 8. AI agents

- [ ] **Adopt issue**: #253, 7 sections pending; PR #244 and #190 stale and still open.

### 10. Environment

- [ ] **Ports**: `astro.config.mjs` sets no port (Astro default 4321; standard page port 4323); `preview:e2e` serves 4321.

### Documentation standard

- [ ] **README**: `# terracore-page`, Spanish, not template.
- [ ] **AGENTS.md / CHANGELOG.md / root CONTRIBUTING.md**: Missing (CONTRIBUTING only under `docs/`).
- [ ] **CONTRIBUTING "Branches and commits" unchanged**: `docs/CONTRIBUTING.md` section has the same rows but Prettier-padded tables, not byte-identical to template.
- [ ] **SECURITY.md**: Exists but Spanish and not the template (no Supported versions, response times, Safe harbor).
- [ ] **Table of contents**: 24 files missing at audit time, incl. CLAUDE.md, README.md, SECURITY.md, docs/GOVERNANCE.md and 19 files under `.agents/skills/`.

### Security testing

- [ ] **DAST baseline after deploy + weekly**: No caller.
