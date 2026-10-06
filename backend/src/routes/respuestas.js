// =============================================================================
// routes/respuestas.js - Ruta POST /api/respuestas
// -----------------------------------------------------------------------------
// Valida y guarda una respuesta ANÓNIMA. Solo se guardan la carrera, el
// semestre, los kg por categoría, el total y el detalle del cuestionario.
// La fecha (solo el día) la pone la base de datos.
// =============================================================================

const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { consulta } = require('../db');
const { validarRespuesta } = require('../validacion');

const router = express.Router();

// ---------------------------------------------------------------------------
// Límite de peticiones: máximo 10 envíos por minuto desde la misma IP.
// La IP solo se usa EN MEMORIA para contar durante la ventana de un minuto;
// no se guarda en la base ni se escribe en los registros.
// ---------------------------------------------------------------------------
const limiteEnvios = rateLimit({
  windowMs: 60 * 1000, // Ventana de 1 minuto
  limit: 10, // Envíos permitidos por ventana
  standardHeaders: 'draft-8', // Cabecera RateLimit estándar
  legacyHeaders: false,
  message: { error: 'Demasiados envíos en poco tiempo. Espera un minuto e inténtalo de nuevo.' },
});

// express.json(): convierte el cuerpo JSON en un objeto (máximo 10 KB).
router.post('/', limiteEnvios, express.json({ limit: '10kb' }), async (req, res) => {
  const errores = validarRespuesta(req.body);
  if (errores.length > 0) {
    return res.status(400).json({ error: 'La respuesta no es válida.', errores });
  }

  const { carrera, semestre, kg, total_kg: totalKg, detalle } = req.body;

  try {
    // Consulta parametrizada: los valores viajan aparte del texto SQL ($1...$8).
    await consulta(
      `INSERT INTO respuestas
         (carrera, semestre, transporte_kg, energia_kg, alimentacion_kg, consumo_kg, total_kg, detalle)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)`,
      [
        carrera,
        semestre,
        kg.transporte,
        kg.energia,
        kg.alimentacion,
        kg.consumo,
        totalKg,
        JSON.stringify(detalle),
      ]
    );

    // No se devuelve el id para no dar un dato que permita rastrear el envío.
    res.status(201).json({ mensaje: 'Respuesta guardada de forma anónima.' });
  } catch (error) {
    console.error('Fallo al guardar la respuesta:', error.message);
    res.status(503).json({ error: 'No fue posible guardar la respuesta. Inténtalo más tarde.' });
  }
});

module.exports = router;
