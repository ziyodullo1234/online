import { defineConfig, loadEnv } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'


function figmaAssetResolver() {
  return {
    name: 'figma-asset-resolver',
    resolveId(id) {
      if (id.startsWith('figma:asset/')) {
        const filename = id.replace('figma:asset/', '')
        return path.resolve(__dirname, 'src/assets', filename)
      }
    },
  }
}

/**
 * Brauzerga sayt qaysi manzillar bilan ishlashini aytadi. Sahifaga begona kod tushib qolsa ham
 * u ishga tushmaydi va ma'lumotni boshqa joyga yubora olmaydi. Yangi xizmat qo'shilsa, manzilini shu yerga yozing.
 */
function contentSecurityPolicy(server: string) {
  const live = server.replace(/^http/, 'ws')
  const rules = [
    "default-src 'self'",
    "script-src 'self' https://challenges.cloudflare.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    `img-src 'self' data: blob: ${server} https://i.ytimg.com https://images.unsplash.com`,
    `media-src 'self' blob: ${server}`,
    `connect-src 'self' data: blob: ${server} ${live} https://fonts.googleapis.com https://fonts.gstatic.com`,
    'frame-src https://www.youtube-nocookie.com https://challenges.cloudflare.com',
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ]
  return {
    name: 'content-security-policy',
    apply: 'build' as const,
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: rules.join('; ') }, injectTo: 'head-prepend' as const }],
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [
    contentSecurityPolicy(new URL(loadEnv(mode, process.cwd(), 'VITE_').VITE_SUPABASE_URL || 'https://itazedguodtkvwttombg.supabase.co').origin),
    figmaAssetResolver(),
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],
}))
