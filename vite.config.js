import {defineConfig} from 'vite';

// Relative URLs let the same build run at a site root or in a Pages subfolder.
export default defineConfig({
  base:'./',
  envDir:false,
  build:{target:'es2022',sourcemap:false,chunkSizeWarningLimit:1260},
  worker:{format:'es'}
});

