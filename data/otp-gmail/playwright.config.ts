import { defineConfig } from '@playwright/test';
import 'dotenv/config';

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: process.env.BASE_URL, // URL del entorno QA/DEV
  },
  projects: [
    // 1. Login con OTP, una vez por rol
    { name: 'setup', testMatch: /auth\.setup\.ts/, timeout: 120_000 },

    // 2. Tests por rol reutilizando la sesión guardada
    {
      name: 'admin',
      dependencies: ['setup'],
      testMatch: /admin\/.*\.spec\.ts/,
      use: { storageState: '.auth/admin.json' },
    },
    {
      name: 'subastador',
      dependencies: ['setup'],
      testMatch: /subastador\/.*\.spec\.ts/,
      use: { storageState: '.auth/subastador.json' },
    },
    {
      name: 'comprador',
      dependencies: ['setup'],
      testMatch: /comprador\/.*\.spec\.ts/,
      use: { storageState: '.auth/comprador.json' },
    },
  ],
});
