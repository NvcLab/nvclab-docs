import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { parseDocId } from '@/config/projects';

export async function getStaticPaths() {
  const docs = await getCollection('docs', ({ data }) => !data.draft);
  return docs
    .map((entry) => {
      const parsed = parseDocId(entry.id);
      if (!parsed) return null;
      return {
        params: {
          project: parsed.project,
          version: parsed.version,
          slug: parsed.slug,
        },
        props: { entry },
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}

export const GET: APIRoute = ({ props }) => {
  const { entry } = props;
  const md = `# ${entry.data.title}\n\n> ${entry.data.description}\n\n${entry.body ?? ''}\n`;
  return new Response(md, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  });
};
