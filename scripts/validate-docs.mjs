import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const docsDir = path.join(rootDir, 'src', 'content', 'docs');

function walk(dir, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'sdk-reference') continue;
      walk(full, acc);
    } else if (entry.name.endsWith('.md')) {
      acc.push(full);
    }
  }
  return acc;
}

if (!existsSync(docsDir)) {
  console.error('Missing src/content/docs directory');
  process.exit(1);
}

const files = walk(docsDir);
if (files.length === 0) {
  console.error('No markdown documentation files found.');
  process.exit(1);
}

const errors = [];
for (const file of files) {
  const rel = path.relative(docsDir, file).replace(/\\/g, '/');
  const parts = rel.split('/');
  if (parts.length < 3) {
    errors.push(`Invalid path (expected <project>/<version>/<slug>.md): ${rel}`);
    continue;
  }
  const content = readFileSync(file, 'utf8');
  if (!content.startsWith('---\n')) {
    errors.push(`Missing YAML frontmatter in ${rel}`);
    continue;
  }
  const endIdx = content.indexOf('\n---\n', 4);
  if (endIdx < 0) {
    errors.push(`Unterminated YAML frontmatter in ${rel}`);
    continue;
  }
  const fm = content.slice(4, endIdx);
  for (const field of ['title:', 'description:']) {
    if (!fm.includes(field)) {
      errors.push(`Missing required frontmatter field "${field}" in ${rel}`);
    }
  }
}

if (errors.length > 0) {
  console.error('Docs validation failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}

console.log(`Docs validation passed: ${files.length} Markdown files checked.`);
