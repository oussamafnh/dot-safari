import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import placesPlugin from './tools/places-plugin.mjs';

export default defineConfig({
  plugins: [react(), placesPlugin()],
});
