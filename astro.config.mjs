// Pages live in src/pages: / (collection), /recall/, /spot/. /styleguide/ is dev only (package.json build removes it).
import { defineConfig } from 'astro/config';

export default defineConfig({
  server: { port: 5173 },
  devToolbar: { enabled: false }, // it sits on top of the bottom keys on a phone
});
