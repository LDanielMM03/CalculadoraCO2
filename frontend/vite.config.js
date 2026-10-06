// =============================================================================
// Configuración de Vite (herramienta que compila el frontend)
// -----------------------------------------------------------------------------
// - react(): permite escribir componentes de React con JSX.
// - tailwindcss(): genera solo las clases de Tailwind que usamos.
// El resultado de "npm run build" queda en dist/ y Nginx lo sirve tal cual.
// =============================================================================

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Solo para desarrollo local (npm run dev): reenvía /api a la API en Docker.
    proxy: { '/api': 'http://localhost:8080' },
  },
});
