# AGENTS.md — AI Authoring Guide for `docs.nvclab.com`

`nvclab-docs` is a docs-as-code portal powered by Astro 5 Content Collections. Every URL follows:

```text
https://docs.nvclab.com/<project>/<version>/<slug>
```

## 1. Add a new documentation page

Create a Markdown file at:

```text
src/content/docs/<project>/<version>/<slug>.md
```

Required YAML frontmatter:

```yaml
---
title: "Page title"
description: "One-line technical summary."
section: "Getting Started"
order: 10
---
```

Run `npm run check && npm run build` to validate frontmatter, TypeScript, static output, Pagefind index, `/llms.txt`, `/llms-full.txt`, and raw `.md` endpoints.

## 2. Snapshot a new version (e.g. `idwick` `0.9.0`)

1. Copy the previous version folder:
   ```bash
   cp -r src/content/docs/idwick/0.8.0 src/content/docs/idwick/0.9.0
   ```
2. Update `versions` and `latestVersion` in `src/config/projects.ts`.
3. Edit the changed pages in `src/content/docs/idwick/0.9.0/`.

## 3. Add a new project (e.g. `hubsupports` or `gamehub`)

1. Add an entry to `PROJECTS` in `src/config/projects.ts`.
2. Create `src/content/docs/<project>/<version>/<defaultSlug>.md`.
3. Run `npm run check && npm run build`.
