import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

// PUBLIC_STUDIO_EMAIL (set in .env) turns on the "Email bothfold" link in the brief.
// Two pages: / and /services/.
// cssMinify is off: the minifier reorders `font` after `font-variation-settings`, which resets the type width.
export default defineConfig({plugins: [react()], envPrefix: ['VITE_', 'PUBLIC_'], build: {rolldownOptions: {input: ['index.html', 'services/index.html']}, chunkSizeWarningLimit: 900, cssMinify: false}});
