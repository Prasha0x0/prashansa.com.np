// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

/**
 * The /poster page renders one still frame of a motif for scripts/render-posters.mjs.
 * It exists in the dev server only, never in the production build.
 * @type {import('astro').AstroIntegration}
 */
const devPosterRoute = {
  name: 'dev-poster-route',
  hooks: {
    'astro:config:setup': ({ command, injectRoute }) => {
      if (command === 'dev') injectRoute({ pattern: '/poster', entrypoint: './src/poster/poster.astro' });
    },
  },
};

export default defineConfig({
  integrations: [devPosterRoute],
  site: 'https://prashansa.com.np',
  output: 'static',
  trailingSlash: 'ignore',
  build: {
    // Inline the small stylesheet so first paint needs no extra request.
    inlineStylesheets: 'always',
  },
  // Both Latin fonts are local so the build needs no network.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Newsreader',
      cssVariable: '--font-newsreader',
      display: 'swap',
      fallbacks: ['serif'],
      options: {
        variants: [{ src: ['./src/assets/fonts/newsreader-latin-display.woff2'], weight: '480', style: 'normal' }],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Manrope',
      cssVariable: '--font-manrope',
      display: 'swap',
      fallbacks: ['sans-serif'],
      options: {
        variants: [
          {
            src: ['./src/assets/fonts/manrope-latin-wght.woff2'],
            weight: '200 800',
            style: 'normal',
            unicodeRange: [
              'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
            ],
          },
        ],
      },
    },
  ],
  devToolbar: { enabled: false },
  vite: {
    build: {
      // three.js is about 520 kB minified (about 130 kB compressed) and loads only at idle.
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          // One stable chunk for three.js, shared by all motifs.
          manualChunks(id) {
            if (id.includes('node_modules/three/')) return 'three';
          },
        },
      },
    },
  },
});
