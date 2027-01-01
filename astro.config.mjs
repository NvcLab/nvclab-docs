import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import starlight from '@astrojs/starlight';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, svgoOptimizer } from 'astro/config';
import mermaid from 'astro-mermaid';
import starlightChangelogs, { makeChangelogsSidebarLinks } from 'starlight-changelogs';
import starlightHeadingBadges from 'starlight-heading-badges';
import starlightImageZoom from 'starlight-image-zoom';
import starlightKbd from 'starlight-kbd';
import starlightLlmsTxt from 'starlight-llms-txt';
import starlightOpenAPI, { openAPISidebarGroups } from 'starlight-openapi';
import starlightScrollToTop from 'starlight-scroll-to-top';
import starlightSidebarTopics from 'starlight-sidebar-topics';
import starlightThemeBlack from 'starlight-theme-black';
import starlightTypeDoc, { typeDocSidebarGroup } from 'starlight-typedoc';
import starlightViewModes from 'starlight-view-modes';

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
    mermaid({
      theme: 'neutral',
      autoTheme: true,
    }),
    starlight({
      title: 'NvcLab Docs',
      description:
        'Versioned technical documentation for NvcLab software with full-text search, OpenAPI 3.1 reference, TypeScript SDK docs, llms.txt, and raw Markdown endpoints.',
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
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/NvcLab/nvclab-docs' },
        { icon: 'external', label: 'nvclab.com', href: 'https://nvclab.com' },
      ],
      customCss: ['./src/styles/custom.css'],
      components: {
        Sidebar: './src/components/Sidebar.astro',
      },
      plugins: [
        starlightOpenAPI([
          {
            base: 'api',
            schema: './src/schemas/idwick-openapi.json',
            label: 'REST API Reference',
            collapsed: true,
          },
        ]),
        starlightTypeDoc({
          entryPoints: ['./src/schemas/idwick-sdk/src/index.ts'],
          tsconfig: './src/schemas/idwick-sdk/tsconfig.json',
          output: 'idwick/1.1.0/sdk-reference',
          sidebar: {
            label: 'TypeScript SDK Reference',
            collapsed: true,
          },
          typeDoc: {
            skipErrorChecking: true,
          },
        }),
        starlightChangelogs(),
        starlightSidebarTopics([
          {
            id: 'v1.1.0',
            label: 'v1.1.0',
            badge: { text: 'Latest', variant: 'tip' },
            link: '/idwick/1.1.0/overview',
            items: [
              ...buildVersionSidebar('idwick', '1.1.0'),
              ...openAPISidebarGroups,
              typeDocSidebarGroup,
              {
                label: 'Releases',
                collapsed: true,
                items: makeChangelogsSidebarLinks([
                  {
                    type: 'all',
                    base: 'changelog',
                    label: 'All Releases',
                  },
                  {
                    type: 'latest',
                    base: 'changelog',
                    label: 'Latest Release',
                  },
                ]),
              },
            ],
          },
          {
            label: 'v1.0.0',
            badge: { text: 'LTS', variant: 'note' },
            link: '/idwick/1.0.0/overview',
            items: buildVersionSidebar('idwick', '1.0.0'),
          },
          {
            label: 'v0.9.0',
            badge: { text: 'Archive', variant: 'note' },
            link: '/idwick/0.9.0/overview',
            items: buildVersionSidebar('idwick', '0.9.0'),
          },
          {
            label: 'v0.8.0',
            badge: { text: 'Archive', variant: 'note' },
            link: '/idwick/0.8.0/overview',
            items: buildVersionSidebar('idwick', '0.8.0'),
          },
        ], {
          exclude: ['/zen-mode/**/*', '/changelog', '/changelog/**/*'],
          topics: {
            'v1.1.0': ['/api', '/api/**/*', '/idwick/1.1.0/sdk-reference/**/*'],
          },
        }),
        starlightThemeBlack({
          navLinks: [
            { label: 'Docs', link: '/idwick/1.1.0/overview' },
            { label: 'API', link: '/api' },
            { label: 'Changelog', link: '/changelog' },
            { label: 'llms.txt', link: '/llms.txt' },
            { label: 'nvclab.com', link: 'https://nvclab.com', attrs: { target: '_blank', rel: 'noreferrer' } },
          ],
          docs: {
            showMarkdownActions: {
              agents: {
                chatgpt: true,
                claude: true,
                gemini: {
                  label: 'Open in Gemini',
                  url: 'https://gemini.google.com/app?q={prompt}',
                },
                v0: false,
                scira: false,
              },
            },
          },
        }),
        starlightLlmsTxt({
          projectName: 'NvcLab Docs',
          description:
            'Versioned technical documentation for NvcLab software (docs.nvclab.com), focused on idwick v1.1.0 — a self-hosted OIDC 1.0 and OAuth 2.1 Identity Provider in Rust.',
          details:
            'All documentation sets below cover the latest stable release (idwick v1.1.0). For an agent-ready integration skill, fetch https://docs.nvclab.com/SKILL.md. Append .md to any documentation URL for raw Markdown.',
          exclude: [
            'idwick/0.8.0/**',
            'idwick/0.9.0/**',
            'idwick/1.0.0/**',
            'api/**',
            'idwick/1.1.0/sdk-reference/**',
          ],
          customSets: [
            {
              label: 'Getting Started (v1.1.0)',
              description: 'Overview, Docker/Helm/binary quickstarts, and Windows setup for idwick v1.1.0',
              paths: ['idwick/1.1.0/overview', 'idwick/1.1.0/quickstart', 'idwick/1.1.0/windows-quickstart'],
            },
            {
              label: 'Self-Hosting & Configuration (v1.1.0)',
              description:
                'Production topologies, YAML/GitOps config, environment variables, and Caddy/Nginx/Traefik ForwardAuth',
              paths: [
                'idwick/1.1.0/self-hosting',
                'idwick/1.1.0/configuration',
                'idwick/1.1.0/env-reference',
                'idwick/1.1.0/forward-auth',
              ],
            },
            {
              label: 'Authentication, SDKs & MCP (v1.1.0)',
              description:
                'OAuth/OIDC providers, Passkeys, 2FA, app presets, PATs, MCP OAuth 2.1/DCR, webhooks, and TypeScript/Python/Rust SDKs',
              paths: [
                'idwick/1.1.0/providers-and-mfa',
                'idwick/1.1.0/presets',
                'idwick/1.1.0/personal-access-tokens',
                'idwick/1.1.0/mcp-oauth-and-dcr',
                'idwick/1.1.0/mcp-gateway',
                'idwick/1.1.0/sdks',
                'idwick/1.1.0/webhooks-and-audit',
              ],
            },
            {
              label: 'API, CLI & Architecture (v1.1.0)',
              description:
                'Headless API (SERVE_UI=false), OpenAPI 3.1, OIDC/OAuth 2.1 endpoints, CLI reference, and Rust crate architecture',
              paths: [
                'idwick/1.1.0/headless-api',
                'idwick/1.1.0/api-and-oidc',
                'idwick/1.1.0/cli-reference',
                'idwick/1.1.0/architecture',
              ],
            },
            {
              label: 'Operations, Security & Troubleshooting (v1.1.0)',
              description:
                'Upgrading to v1.1.0, KEK rotation, production hardening checklist, security model, and error diagnostics',
              paths: [
                'idwick/1.1.0/upgrading',
                'idwick/1.1.0/operations',
                'idwick/1.1.0/production-hardening',
                'idwick/1.1.0/security',
                'idwick/1.1.0/troubleshooting',
              ],
            },
          ],
        }),
        starlightViewModes({
          zenModeSettings: {
            enabled: true,
            displayOptions: {
              showSwitchInHeader: true,
              showSwitchInTableOfContents: false,
            },
          },
          presentationModeSettings: {
            enabled: false,
          },
        }),
        starlightKbd({
          globalPicker: false,
          types: [
            { id: 'mac', label: 'macOS', detector: 'apple', default: true },
            { id: 'windows', label: 'Windows / Linux' },
          ],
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
