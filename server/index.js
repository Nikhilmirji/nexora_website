import { config } from './config.js';
import { ensureAuth } from './session.js';
import { getContent } from './content.js';
import { app } from './site.js';

/** The website on a computer or server of our own: `npm run build`, then `npm start`. */

// A slow or missing database must not keep the public site down.
await Promise.all([getContent(), ensureAuth()]).catch((error) => console.error('[nexora]', error.message));
app.listen(config.port, () => console.log(`Nexora is running on http://localhost:${config.port}`));
