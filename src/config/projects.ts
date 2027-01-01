export interface ProjectDocConfig {
  id: string;
  name: string;
  tagline: string;
  siteUrl: string;
  repoUrl: string;
  latestVersion: string;
  versions: string[];
  defaultSlug: string;
  accent: 'amber' | 'emerald' | 'indigo';
  status: 'live' | 'pre1';
}

export const PROJECTS: ProjectDocConfig[] = [
  {
    id: 'idwick',
    name: 'idwick',
    tagline: 'Self-hosted OIDC 1.0 & OAuth 2.1 Identity Provider in Rust (~18 MB RAM).',
    siteUrl: 'https://idwick.nvclab.com',
    repoUrl: 'https://github.com/NvcLab/idwick',
    latestVersion: '1.1.0',
    versions: ['1.1.0', '1.0.0', '0.9.0', '0.8.0'],
    defaultSlug: 'overview',
    accent: 'amber',
    status: 'live',
  },
];

export function getProject(projectId: string): ProjectDocConfig | undefined {
  return PROJECTS.find((p) => p.id === projectId);
}

export function parseDocId(id: string): {
  project: string;
  version: string;
  slug: string;
} | null {
  const clean = id.replace(/\.md$/, '');
  const parts = clean.split('/');
  if (parts.length < 3) return null;
  const [project, version, ...rest] = parts;
  return {
    project,
    version,
    slug: rest.join('/'),
  };
}
