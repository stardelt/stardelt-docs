import { themes as prismThemes } from 'prism-react-renderer';
import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import releaseWords from './src/remark/release-words.mjs';

const config: Config = {
  title: 'stardelt',
  tagline: 'Own your data stack. Data, catalog, sign-in, secrets, pipelines and the AI model run where you choose — and you can leave any day with your tables intact.',
  favicon: 'img/logo.svg',

  url: 'https://stardelt.io',
  baseUrl: '/',

  organizationName: 'stardelt',
  projectName: 'stardelt-docs',

  onBrokenLinks: 'throw',

  i18n: { defaultLocale: 'en', locales: ['en'] },

  markdown: {
    mermaid: true,
    hooks: { onBrokenMarkdownLinks: 'warn' },
  },
  themes: [
    '@docusaurus/theme-mermaid',
    [
      '@easyops-cn/docusaurus-search-local',
      {
        hashed: true,
        docsRouteBasePath: ['/docs', '/project'],
        docsDir: ['docs', 'project'],
        indexDocs: true,
        indexBlog: false,
        indexPages: false,
        language: ['en'],
        highlightSearchTermsOnTargetPage: true,
        searchResultLimits: 8,
        searchResultContextMaxLength: 60,
        explicitSearchResultPath: true,
        searchBarShortcutHint: true,
      },
    ],
  ],

  plugins: [
    [
      '@docusaurus/plugin-client-redirects',
      {
        redirects: [
          { from: '/docs/guides/overview', to: '/docs/guides/tour-of-nova' },
          { from: '/docs/guides/command-palette', to: '/docs/guides/tour-of-nova' },
          { from: '/docs/operations/catalogs-access', to: '/docs/operations/access' },
          { from: '/docs/operations/network-access', to: '/docs/operations/access' },
          { from: '/docs/operations/health', to: '/docs/operations/troubleshooting' },
          { from: '/docs/guides/schedule-sql', to: '/docs/guides/schedule' },
          { from: '/docs/guides/published-notebooks', to: '/docs/guides/schedule' },
          { from: '/docs/guides/notebooks-in-git', to: '/docs/guides/schedule' },
          { from: '/docs/guides/connections-access', to: '/docs/guides/connections' },
          { from: '/docs/guides/connections-notebooks', to: '/docs/guides/connections' },
          { from: '/docs/guides/connections-troubleshooting', to: '/docs/guides/connections' },
          { from: '/docs/guides/lineage', to: '/docs/guides/query-log' },
          { from: '/docs/guides/compute', to: '/docs/guides/connect-your-tools#your-own-spark-clusters' },
          { from: '/docs/guides/destinations', to: '/docs/guides/runs#notification-destinations' },
          { from: '/docs/guides/sdk-cli-mcp', to: '/docs/guides/python' },
          { from: '/docs/guides/sql-statements', to: '/docs/guides/python#long-running-sql' },
          { from: '/docs/guides/source-to-dashboard', to: '/docs/guides/load-and-transfer#from-a-file-to-a-dashboard' },
          { from: '/docs/architecture/security-model', to: '/docs/operations/security' },
          { from: '/docs/operations/pod-security', to: '/docs/operations/security#what-the-pods-may-do' },
          { from: '/docs/operations/rotating-secrets', to: '/docs/operations/security#rotating-secrets' },
          { from: '/docs/guides/deployments', to: '/docs/guides/publish-pipelines#the-deployments-page' },
          { from: '/docs/architecture/identity-providers', to: '/docs/operations/sign-in' },
          { from: '/docs/architecture/identity-integrations', to: '/docs/operations/sign-in' },
          { from: '/docs/operations/logs', to: '/docs/operations/monitoring#logs' },
          { from: '/docs/operations/performance', to: '/docs/operations/monitoring#performance-baseline' },
          { from: '/docs/guides/cli-pipelines', to: '/docs/guides/cli#pipelines-from-the-command-line' },
          { from: '/docs/services/airflow', to: '/docs/architecture/services' },
          { from: '/docs/services/cloudnative-pg', to: '/docs/architecture/services' },
          { from: '/docs/services/external-secrets', to: '/docs/architecture/services' },
          { from: '/docs/services/jupyterhub', to: '/docs/architecture/services' },
          { from: '/docs/services/kafka', to: '/docs/architecture/services' },
          { from: '/docs/services/keycloak', to: '/docs/architecture/services' },
          { from: '/docs/services/lakekeeper', to: '/docs/architecture/services' },
          { from: '/docs/services/nova', to: '/docs/architecture/services' },
          { from: '/docs/services/open-policy-agent', to: '/docs/architecture/services' },
          { from: '/docs/services/openbao', to: '/docs/architecture/services' },
          { from: '/docs/services/openfga', to: '/docs/architecture/services' },
          { from: '/docs/services/operator', to: '/docs/architecture/services' },
          { from: '/docs/services/seaweedfs', to: '/docs/architecture/services' },
          { from: '/docs/services/spark', to: '/docs/architecture/services' },
          { from: '/docs/services/superset', to: '/docs/architecture/services' },
          { from: '/docs/services/trino', to: '/docs/architecture/services' },
          { from: '/docs/architecture/identity-blocks-core', to: '/docs/architecture/identity#nova-trino-lakekeeper-and-superset' },
          { from: '/docs/architecture/identity-blocks-platform', to: '/docs/architecture/identity#airflow-jupyterhub-and-seaweedfs' },
          { from: '/docs/api-versions', to: '/docs/operations/upgrade' },
          { from: '/docs/guides/connections-secret-stores', to: '/docs/operations/secret-stores' },
          { from: '/docs/developer/vscode', to: '/docs/guides/develop' },
          { from: '/docs/developer/contributing', to: '/project/developer' },
          { from: '/docs/developer/how-it-is-built', to: 'https://github.com/stardelt/stardelt/blob/main/CONTRIBUTING.md#where-a-change-goes' },
          { from: '/docs/developer/recipes', to: 'https://github.com/stardelt/stardelt/blob/main/CONTRIBUTING.md#recipes' },
          { from: '/docs/developer/skills', to: 'https://github.com/stardelt/stardelt/blob/main/CONTRIBUTING.md#skills-for-ai-assistants' },
          { from: '/docs/guides/bundle-reference', to: '/docs/reference/bundle' },
          { from: '/docs/roadmap', to: '/project/roadmap' },
          { from: '/docs/developer', to: '/project/developer' },
          { from: '/docs/developer/writing-issues', to: '/project/developer/writing-issues' },
          { from: '/docs/developer/diagrams', to: '/project/developer/diagrams' },
          { from: '/docs/community/wallpapers', to: '/project/community/wallpapers' },
        ],
      },
    ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'project',
        path: 'project',
        routeBasePath: '/project',
        sidebarPath: './sidebars-project.ts',
        editUrl: 'https://github.com/stardelt/stardelt-docs/tree/main/',
      },
    ],
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          routeBasePath: '/docs',
          editUrl: 'https://github.com/stardelt/stardelt-docs/tree/main/',
          beforeDefaultRemarkPlugins: [releaseWords],
        },
        blog: false,
        theme: { customCss: './src/css/custom.css' },
      } satisfies Preset.Options,
    ],
  ],

  customFields: {
    demoUrl: 'https://alpha.dev.stardelt.io',
    starRepo: 'stardelt/stardelt',
  },

  themeConfig: {
    metadata: [
      {name: 'theme-color', content: '#18191b'},
      {name: 'twitter:card', content: 'summary_large_image'},
    ],
    image: 'img/og-stardelt.png',
    announcementBar: {
      id: 'alpha-follows-main',
      content:
        '<b>Alpha.</b> These pages describe <code>main</code>, which can be ahead of the <a href="https://github.com/stardelt/stardelt/releases/latest">latest release</a>. <a href="/project/roadmap#what-works-today">What works today →</a>',
      backgroundColor: '#282a2e',
      textColor: '#e8eaed',
      isCloseable: false,
    },
    colorMode: {
      defaultMode: 'dark',
      disableSwitch: false,
      respectPrefersColorScheme: true,
    },
    mermaid: {
      theme: { dark: 'base', light: 'base' },
      options: {
        themeVariables: {
          background: '#18191b',
          primaryColor: '#282a2e',
          primaryTextColor: '#e8eaed',
          primaryBorderColor: '#3e4147',
          lineColor: '#8e949e',
          secondaryColor: '#1f2124',
          tertiaryColor: '#1f2124',
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Helvetica, Arial, sans-serif",
          noteBkgColor: '#282a2e',
          noteTextColor: '#e8eaed',
          noteBorderColor: '#3e4147',
          actorBkg: '#282a2e',
          actorBorder: '#3e4147',
          actorTextColor: '#e8eaed',
          signalColor: '#8e949e',
          signalTextColor: '#b0b5bd',
          labelBoxBkgColor: '#282a2e',
          labelBoxBorderColor: '#3e4147',
          labelTextColor: '#e8eaed',
          clusterBkg: '#1f2124',
          clusterBorder: '#3e4147',
          edgeLabelBackground: '#18191b',
        },
      },
    },
    navbar: {
      title: 'stardelt',
      logo: { alt: 'stardelt', src: 'img/logo.svg' },
      items: [
        { type: 'docSidebar', sidebarId: 'start', label: 'Start', position: 'left' },
        { type: 'docSidebar', sidebarId: 'use', label: 'Use', position: 'left' },
        { type: 'docSidebar', sidebarId: 'build', label: 'Build', position: 'left' },
        { type: 'docSidebar', sidebarId: 'operate', label: 'Operate', position: 'left' },
        { type: 'docSidebar', sidebarId: 'reference', label: 'Reference', position: 'left' },
        { to: '/demo', label: 'Try the demo', position: 'right', className: 'navbar-demo-button' },
        { type: 'custom-star', position: 'right' },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Documentation',
          items: [
            { label: 'What is stardelt', to: '/docs/intro/overview' },
            { label: 'Quickstart', to: '/docs/getting-started/quickstart' },
            { label: 'How it works', to: '/docs/architecture/how-it-works' },
            { label: 'Roadmap', to: '/project/roadmap' },
            { label: 'Slides', href: 'https://slides.stardelt.io' },
            { label: 'Sovereignty', to: '/docs/architecture/sovereignty' },
          ],
        },
        {
          title: 'Community',
          items: [
            { label: 'GitHub', href: 'https://github.com/stardelt' },
            { label: 'Star on GitHub ★', href: 'https://github.com/stardelt/stardelt' },
            { label: 'Wallpapers', to: '/project/community/wallpapers' },
            { label: 'Contribute', to: '/project/developer' },
            { label: 'Report a security problem', href: 'https://github.com/stardelt/.github/blob/main/SECURITY.md' },
          ],
        },
      ],
      copyright: `Apache 2.0 — stardelt. Runs in your Kubernetes cluster.`,
    },
    prism: {
      theme: prismThemes.dracula,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['bash', 'yaml', 'toml', 'rust', 'sql', 'python', 'json'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
