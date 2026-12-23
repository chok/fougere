import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/** The panel the server hands out as it is: built once here, so a project installs neither React nor a bundler. */
export default defineConfig({
  root: 'src/panel',
  base: './',
  plugins: [react()],
  build: { outDir: '../../panel-dist', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
});
