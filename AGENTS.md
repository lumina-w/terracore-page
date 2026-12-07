# AGENTS.md: terracore-page

Instructions for any AI coding agent working in this repository.

## Contents

<!-- prettier-ignore-start -->
<!-- toc -->
- [Mandatory standard](#mandatory-standard)
- [Project](#project)
- [Commands](#commands)
- [Constraints](#constraints)
<!-- tocstop -->
<!-- prettier-ignore-end -->

## Mandatory standard

Before any change, read `.agents/agent-standard.md` and follow it. It is the
Lúmina W agent standard, a byte-for-byte copy of `docs/agent-standard.md` in
`lumina-w/engineering-standards`: branches, commits, verification, collision
checks, pull requests, merging limits and documentation. Never edit the copy
here; change the canonical file and recopy it. This file and `CLAUDE.md` add
only what is specific to this repository and win over the standard where they
overlap.

The git flow of this repo is in `.claude/shared-git-flow.md`.

## Project

TerraCore Landing Page: the static Astro marketing site of the TerraCore farm
management platform (product TerraCore, kind landing). Architecture, sections,
styling, testing and deploy are described in `CLAUDE.md`, which is the
detailed guide for every agent, not only Claude Code.

## Commands

| Task               | Command                                                     |
| ------------------ | ----------------------------------------------------------- |
| Install            | `pnpm install`                                              |
| Test (full suite)  | `pnpm run test`                                             |
| E2E                | `pnpm run test:e2e`                                         |
| Typecheck          | `pnpm run typecheck`                                        |
| Lint               | `pnpm run lint`                                             |
| Format             | `pnpm run format:check`                                     |
| Build              | `pnpm run build`                                            |
| Run locally        | `pnpm run dev`                                              |
| Tables of contents | `python3 <engineering-standards>/scripts/docs_toc.py --fix` |

## Constraints

- Language of end-user-facing text: Spanish (Colombia).
- Never use the em-dash in UI copy or anywhere else.
- No React and no client-side framework: interactivity is vanilla JS in Astro
  `<script>` blocks.
- Never add a script or form that posts anywhere without checking the CSP in
  `vercel.json`.
