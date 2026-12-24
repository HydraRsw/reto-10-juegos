import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base relativa: funciona en usuario.github.io/cualquier-repo/ sin tocar nada.
export default defineConfig({ base: './', plugins: [react()] });
