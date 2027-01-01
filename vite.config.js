import path from "path"
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nexoraApi } from './server/vite-plugin.js'

const plain = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, '');

/** The site's own files that a page needs, and the icons those files use. */
function needs(page, { getModuleIds, getModuleInfo }) {
  const files = new Set([...getModuleIds()].filter((id) => id.endsWith(page)));
  const icons = new Set();
  // A Set also visits what is added while it is being read.
  for (const id of files) {
    const { importedIds, code } = getModuleInfo(id);
    importedIds.filter((next) => !next.includes('node_modules')).forEach((next) => files.add(next));
    for (const [, list] of (code ?? '').matchAll(/import\s*{([^}]+)}\s*from\s*["']lucide-react["']/g)) {
      list.split(',').forEach((name) => icons.add(plain(name.split(' as ')[0])));
    }
  }
  return { files, icons };
}

/**
 * Puts what the lower sections of the home page need, and the first screen does not, into one file.
 * Without this they arrive as about twenty tiny ones, which is slow on a phone.
 */
function sections(id, graph) {
  sections.first ??= needs('/src/main.jsx', graph);
  sections.lower ??= needs('/src/pages/HomeSections.jsx', graph);
  const { first, lower } = sections;
  const icon = /node_modules\/lucide-react\/.*\/icons\/([\w-]+)\.js$/.exec(id)?.[1];
  const wanted = icon ? lower.icons.has(plain(icon)) && !first.icons.has(plain(icon)) : lower.files.has(id) && !first.files.has(id);
  return wanted ? 'sections' : undefined;
}

export default defineConfig({
  plugins: [nexoraApi(), react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // Kept apart from /assets (logos, faculty photos) so these can be cached for a year.
  build: {
    assetsDir: 'build',
    rollupOptions: { output: { manualChunks: sections, onlyExplicitManualChunks: true } },
  },
  server: {
    // Saving content must not reload the page being edited.
    watch: { ignored: ['**/data/**', '**/current-images/**', '**/shipped/**', '**/.vercel/**'] },
    // The dev server must never hand out secrets or the login file.
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/data/**'] },
  },
})
