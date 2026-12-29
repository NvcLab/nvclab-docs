# NvcLab Docs (`docs.nvclab.com`)

Unified, versioned, multi-project documentation portal for NvcLab projects.

## URL Structure

- `/` — Project directory & search
- `/<project>/` — Redirects to latest version
- `/<project>/<version>/<slug>` — Versioned documentation page (e.g. `/idwick/0.8.0/overview`)
- `/<project>/<version>/<slug>.md` — Raw Markdown source for LLM/agent consumption
- `/llms.txt` — Machine-readable index of all projects and pages
- `/llms-full.txt` — Concatenated Markdown for latest versions

## Local Development

```bash
npm ci
npm run dev
npm run check
npm run build
```

See [AGENTS.md](./AGENTS.md) for AI authoring workflows (adding pages, versions, and projects).
