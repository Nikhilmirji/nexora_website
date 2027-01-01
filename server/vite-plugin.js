import { createApi } from './app.js';
import { getContent, getPublic } from './content.js';
import { fillPage } from './seo.js';
import { pageSeo } from '../src/lib/seo.js';

/** Runs the API inside the Vite server, so `npm run dev` starts everything on one address. */
export function nexoraApi() {
  const mount = (server) => {
    const api = createApi();
    getContent().catch((error) => console.error('[nexora]', error.message));
    server.middlewares.use((req, res, next) => {
      if (/^\/(api|files|share|robots\.txt|sitemap\.xml)(\/|\?|$)/.test(req.url)) api(req, res, next);
      else next();
    });
  };
  return {
    name: 'nexora-api',
    configureServer: mount,
    configurePreviewServer: mount,
    /** The same names, descriptions and facts as on the real server. A build stays empty: that server fills it. */
    async transformIndexHtml(html, { server, originalUrl }) {
      if (!server) return html;
      const content = await getPublic();
      return fillPage(html, content, pageSeo(content, (originalUrl || '/').split('?')[0]), { withText: false });
    },
  };
}
