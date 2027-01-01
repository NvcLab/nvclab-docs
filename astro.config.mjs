import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import starlight from '@astrojs/starlight';
import { pluginCollapsibleSections } from '@expressive-code/plugin-collapsible-sections';
import { pluginLineNumbers } from '@expressive-code/plugin-line-numbers';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, svgoOptimizer } from 'astro/config';
import starlightHeadingBadges from 'starlight-heading-badges';
import starlightImageZoom from 'starlight-image-zoom';
import starlightLlmsTxt from 'starlight-llms-txt';
import starlightScrollToTop from 'starlight-scroll-to-top';
import starlightSidebarTopics from 'starlight-sidebar-topics';
import starlightThemeBlack from 'starlight-theme-black';

function buildVersionSidebar(projectId, version) {
  const dir = path.resolve('src/content/docs', projectId, version);
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.md') || f.endsWith('.mdx'))
    .map((f) => {
      const raw = readFileSync(path.join(dir, f), 'utf8');
      const endIdx = raw.indexOf('\n---\n', 4);
      const fm = endIdx > 0 ? raw.slice(4, endIdx) : '';
      const section = (fm.match(/^section:\s*"?([^"\n]+)"?/m) || [])[1] || 'General';
      const order = Number((fm.match(/^order:\s*(\d+)/m) || [])[1] || 100);
      const slug = `${projectId}/${version}/${f.replace(/\.mdx?$/, '')}`;
      return { slug, section, order };
    })
    .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));

  const sections = new Map();
  for (const item of files) {
    if (!sections.has(item.section)) sections.set(item.section, []);
    sections.get(item.section).push(item.slug);
  }

  return [...sections.entries()].map(([label, items]) => ({
    label,
    items,
  }));
}

export default defineConfig({
  site: 'https://docs.nvclab.com',
  output: 'static',
  trailingSlash: 'ignore',
  compressHTML: 'jsx',
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  build: {
    inlineStylesheets: 'auto',
  },
  experimental: {
    clientPrerender: true,
    contentIntellisense: true,
    svgOptimizer: svgoOptimizer(),
    incrementalBuild: true,
    parallelPrerender: true,
    chromeDevtoolsWorkspace: true,
  },
  integrations: [
    starlight({
      title: 'NvcLab Docs',
      description:
        'Versioned technical documentation for NvcLab software with full-text search, llms.txt, and raw Markdown endpoints.',
      favicon: '/favicon.svg',
      logo: {
        src: './public/brand/nvclab.svg',
        alt: 'NvcLab',
      },
      head: [
        { tag: 'meta', attrs: { name: 'theme-color', content: '#121212' } },
        { tag: 'meta', attrs: { property: 'og:site_name', content: 'NvcLab Docs' } },
      ],
      editLink: {
        baseUrl: 'https://github.com/NvcLab/nvclab-docs/edit/main/',
      },
      lastUpdated: true,
      pagination: true,
      pagefind: true,
      credits: false,
      tableOfContents: {
        minHeadingLevel: 2,
        maxHeadingLevel: 3,
      },
      expressiveCode: {
        plugins: [pluginCollapsibleSections(), pluginLineNumbers()],
        defaultProps: {
          showLineNumbers: false,
        },
      },
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/NvcLab/nvclab-docs' },
        { icon: 'external', label: 'nvclab.com', href: 'https://nvclab.com' },
      ],
      customCss: ['./src/styles/custom.css'],
      plugins: [
        starlightSidebarTopics([
          {
            label: 'idwick v1.1.0',
            icon: 'rocket',
            badge: { text: 'Latest', variant: 'tip' },
            link: '/idwick/1.1.0/overview',
            items: buildVersionSidebar('idwick', '1.1.0'),
          },
          {
            label: 'idwick v1.0.0',
            icon: 'document',
            badge: { text: '1.0 LTS', variant: 'note' },
            link: '/idwick/1.0.0/overview',
            items: buildVersionSidebar('idwick', '1.0.0'),
          },
          {
            label: 'idwick v0.9.0',
            icon: 'document',
            badge: { text: 'Archive', variant: 'note' },
            link: '/idwick/0.9.0/overview',
            items: buildVersionSidebar('idwick', '0.9.0'),
          },
          {
            label: 'idwick v0.8.0',
            icon: 'document',
            badge: { text: 'Archive', variant: 'note' },
            link: '/idwick/0.8.0/overview',
            items: buildVersionSidebar('idwick', '0.8.0'),
          },
        ]),
        starlightThemeBlack({
          navLinks: [
            { label: 'idwick v1.1.0', link: '/idwick/1.1.0/overview', badge: { text: 'Latest', variant: 'tip' } },
            { label: 'Quickstart', link: '/idwick/1.1.0/quickstart' },
            { label: 'llms.txt', link: '/llms.txt' },
            { label: 'nvclab.com', link: 'https://nvclab.com', attrs: { target: '_blank', rel: 'noreferrer' } },
          ],
          docs: {
            showMarkdownActions: true,
          },
        }),
        starlightLlmsTxt({
          projectName: 'NvcLab Docs',
          description: 'Versioned technical documentation for NvcLab projects (https://docs.nvclab.com).',
          details:
            'Latest idwick documentation is under /idwick/1.1.0/. Append .md to any documentation URL for raw Markdown.',
        }),
        starlightImageZoom(),
        starlightHeadingBadges(),
        starlightScrollToTop({
          smoothScroll: true,
          showOnHomepage: false,
        }),
      ],
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
