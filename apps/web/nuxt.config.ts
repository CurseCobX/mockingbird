import tailwindVitePlugin from '@tailwindcss/vite'
import packageJson from './package.json'

const enableSeoModules = import.meta.env.DISABLE_SEO_MODULES === 'true' ? false : true
const DISABLED_PUBLIC_ROUTES = new Set([
  '/cbt/maker',
  '/cbt/generate-answer-key',
  '/donate',
  '/updates',
])

export default defineNuxtConfig({
  extends: ['../shared'],
  modules: ['@nuxtjs/robots', '@nuxtjs/sitemap', 'nuxt-og-image', 'nuxt-auth-utils'],
  $meta: {
    name: 'web',
  },
  devtools: { enabled: false },
  app: {
    head: {
      title: 'Mockingbird — Private JEE CBT & Analytics',
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
        { rel: 'shortcut icon', href: '/favicon.ico' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
      ],
      meta: [
        {
          name: 'description',
          content: 'Private JEE CBT testing & performance analytics platform by Lumination Spectre.',
        },
      ],
    },
  },
  css: ['./app/assets/css/main.css', './app/assets/css/liquid-glass.css'],
  echarts: {
    charts: ['BarChart'],
  },
  site: {
    url: process.env.NUXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://mocking-bird-ivory.vercel.app'),
  },
  sourcemap: {
    server: false,
    client: false,
  },
  nitro: {
    preset: 'vercel',
    sourceMap: false,
  },
  routeRules: {
    '/pdf-cropper': { redirect: { to: '/dashboard', statusCode: 302 } },
    '/cbt/maker': { redirect: { to: '/dashboard', statusCode: 302 } },
    '/cbt/generate-answer-key': { redirect: { to: '/dashboard', statusCode: 302 } },
    '/donate': { redirect: { to: '/dashboard', statusCode: 302 } },
    '/updates': { redirect: { to: '/dashboard', statusCode: 302 } },
  },
  hooks: {
    'pages:extend'(pages) {
      for (let i = pages.length - 1; i >= 0; i--) {
        const page = pages[i]
        if (page?.path && DISABLED_PUBLIC_ROUTES.has(page.path)) {
          pages.splice(i, 1)
        }
      }
    },
  },
  runtimeConfig: {
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    adminEmails: process.env.ADMIN_EMAILS || '',
    adminPasscode: process.env.ADMIN_PASSCODE || '11jan2009',
    webhookSecret: process.env.WEBHOOK_SECRET || '',
    minPrice: Math.max(250, Number(process.env.MIN_PRICE || 250)),
    oauth: {
      google: {
        clientId: process.env.NUXT_OAUTH_GOOGLE_CLIENT_ID || '',
        clientSecret: process.env.NUXT_OAUTH_GOOGLE_CLIENT_SECRET || '',
      },
    },
    session: {
      password: process.env.NUXT_SESSION_PASSWORD || '',
      maxAge: 60 * 60 * 24 * 30,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
      },
    },
    public: {
      isBackupWebsite: '',
      isBuildForWebsite: '',
      projectVersion: packageJson.version,
      unlockPriceInr: Math.max(250, Number(process.env.MIN_PRICE || 250)),
      fampayUpiId: process.env.FAMPAY_UPI_ID || '',
      fampayDisplayName: process.env.FAMPAY_DISPLAY_NAME || 'Mockingbird',
    },
  },
  vite: {
    define: {
      'import.meta.env.PROJECT_VERSION': `"${packageJson.version}"`,
    },
    plugins: [tailwindVitePlugin() as any], // eslint-disable-line @typescript-eslint/no-explicit-any
  },
  icon: {
    clientBundle: {
      scan: {
        globInclude: ['../shared/**/*.vue', '../web/**/*.vue'],
        globExclude: ['../*/node_modules/**', '../*/dist*/**'],
      },
    },
  },
  fonts: {
    provider: 'local',
  },
  ogImage: {
    enabled: enableSeoModules,
    zeroRuntime: true,
  },
  robots: {
    enabled: false,
  },
  sitemap: {
    enabled: false,
  },
})
