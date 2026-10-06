// =============================================================================
// routes/factores.js - Ruta GET /api/factores
// -----------------------------------------------------------------------------
// Devuelve todos los factores de emisión. El navegador los usa para calcular
// la huella con la fórmula: actividad x factor.
// =============================================================================

const express = require('express');
const { consulta } = require('../db');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const resultado = await consulta(
      `SELECT id, categoria, clave, valor, unidad, fuente, anio
         FROM factores_emision
        ORDER BY categoria, clave`
    );

    // PostgreSQL entrega los NUMERIC como texto para no perder precisión.
    // Aquí los convertimos a número porque el navegador hará cálculos con ellos.
    const factores = resultado.rows.map((fila) => ({
      ...fila,
      valor: Number(fila.valor),
      // Un factor sin fuente es provisional (todavía no está verificado).
      provisional: fila.fuente === null,
    }));

    res.json({ factores });
  } catch (error) {
    console.error('Fallo al consultar los factores:', error.message);
    res.status(503).json({ error: 'No fue posible obtener los factores de emisión' });
  }
});

module.exports = router;
