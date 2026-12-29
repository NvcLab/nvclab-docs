import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { PROJECTS, parseDocId } from '@/config/projects';

export const GET: APIRoute = async () => {
  const docs = await getCollection('docs', ({ data }) => !data.draft);
  const lines: string[] = [
    '# NvcLab Docs',
    '',
    '> Versioned technical documentation for NvcLab projects (https://docs.nvclab.com).',
    '> Full concatenated text: https://docs.nvclab.com/llms-full.txt',
    '',
  ];

  for (const project of PROJECTS) {
    lines.push(`## ${project.name} (v${project.latestVersion})`);
    lines.push('');
    lines.push(project.tagline);
    lines.push('');

    const projectDocs = docs
      .map((doc) => ({ doc, parsed: parseDocId(doc.id) }))
      .filter(
        (item): item is { doc: (typeof docs)[number]; parsed: NonNullable<ReturnType<typeof parseDocId>> } =>
          item.parsed !== null &&
          item.parsed.project === project.id &&
          item.parsed.version === project.latestVersion,
      )
      .sort((a, b) => a.doc.data.order - b.doc.data.order);

    for (const { doc, parsed } of projectDocs) {
      const url = `https://docs.nvclab.com/${parsed.project}/${parsed.version}/${parsed.slug}.md`;
      lines.push(`- [${doc.data.title}](${url}): ${doc.data.description}`);
    }
    lines.push('');
  }

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
