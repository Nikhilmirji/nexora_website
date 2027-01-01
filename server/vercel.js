/** The website as it runs on Vercel, without private keys and without settings. vercel-build.js packs it. */
process.env.NEXORA_LIVE = '1';
const { app } = await import('./site.js');

export default app;
