// =============================================================================
// main.jsx - Punto de entrada del frontend
// -----------------------------------------------------------------------------
// Carga las fuentes (incluidas en el proyecto, sin pedirlas a otro servidor),
// los estilos globales y monta la aplicación de React en <div id="raiz">.
// =============================================================================

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Tipografías locales del sistema de diseño de Stitch (Space Grotesk + Plus Jakarta Sans).
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/plus-jakarta-sans';
import './index.css';
import App from './App';

createRoot(document.getElementById('raiz')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
