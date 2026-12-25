// Pages live in src/pages: / (collection), /recall/, /spot/, /order/. /styleguide/ is dev only (package.json build removes it).
import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
  site: 'https://games.asaa.dev', // link previews need full URLs (Layout.astro)
  server: { port: 5173 },
  devToolbar: { enabled: false }, // it sits on top of the bottom keys on a phone
  prefetch: true, // the collection page prefetches each game whose card is on screen (src/pages/index.astro)
  experimental: { clientPrerender: true },
  build: { inlineStylesheets: 'always' }, // our CSS is small: inline it so the page can draw without waiting for a stylesheet
  // Rubik is downloaded at build time and served from this site (Layout.astro preloads it): no request to Google,
  // and a fallback font sized like Rubik so text doesn't jump when it arrives
  fonts: [{ provider: fontProviders.google(), name: 'Rubik', cssVariable: '--font-rubik', weights: ['400 700'], styles: ['normal'], subsets: ['latin'], fallbacks: ['system-ui', 'sans-serif'] }],
});
