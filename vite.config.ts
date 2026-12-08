import { defineConfig } from 'vitest/config';

const allowedHosts = ['drunk.milovonklis.cc'];

export default defineConfig({
  server: { host: '0.0.0.0', allowedHosts },
  preview: { host: '0.0.0.0', allowedHosts },
  test: { environment: 'node' },
});
