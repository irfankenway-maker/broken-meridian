import { defineConfig } from 'vite';
export default defineConfig({ define: { __VERSION__: '"0.1.0"', __FILES__: '{}' }, build: { target: 'esnext' } });
