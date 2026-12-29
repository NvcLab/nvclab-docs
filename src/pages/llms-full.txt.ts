import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { PROJECTS, parseDocId } from '@/config/projects';

export const GET: APIRoute = async () => {
  const docs = await getCollection('docs', ({ data }) => !data.draft);
  const chunks: string[] = ['# NvcLab Docs — Full Export', ''];

  for (const project of PROJECTS) {
    chunks.push(`# Project: ${project.name} (v${project.latestVersion})`);
    chunks.push('');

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
      chunks.push(`---`);
      chunks.push(`URL: https://docs.nvclab.com/${parsed.project}/${parsed.version}/${parsed.slug}`);
      chunks.push(`Title: ${doc.data.title}`);
      chunks.push(`---`);
      chunks.push('');
      chunks.push(doc.body ?? '');
      chunks.push('');
    }
  }

  return new Response(chunks.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
