// =============================================================================
// routes/salud.js - Ruta GET /api/salud
// -----------------------------------------------------------------------------
// Verifica que la API esté funcionando y que pueda comunicarse con la base de
// datos. La usan la página de inicio y el "healthcheck" de Docker.
// =============================================================================

const express = require('express');
const { consulta } = require('../db');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    // Consulta mínima: si la base responde, la conexión funciona.
    await consulta('SELECT 1');

    res.json({
      estado: 'ok',
      api: 'funcionando',
      baseDatos: 'conectada',
    });
  } catch (error) {
    console.error('Fallo al consultar la base de datos:', error.message);

    // 503 = "Servicio no disponible": la API vive, pero la base no responde.
    res.status(503).json({
      estado: 'error',
      api: 'funcionando',
      baseDatos: 'sin conexión',
    });
  }
});

module.exports = router;
