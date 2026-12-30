import type { APIRoute } from 'astro';
import { PROJECTS } from '@/config/projects';

export const GET: APIRoute = () => {
  const map: Record<string, { latestVersion: string; defaultSlug: string; versions: string[] }> = {};
  for (const project of PROJECTS) {
    map[project.id] = {
      latestVersion: project.latestVersion,
      defaultSlug: project.defaultSlug,
      versions: project.versions,
    };
  }
  return new Response(JSON.stringify(map, null, 2) + '\n', {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
