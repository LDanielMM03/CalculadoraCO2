// =============================================================================
// routes/respuestas.js - Ruta POST /api/respuestas
// -----------------------------------------------------------------------------
// Valida y guarda una respuesta ANÓNIMA. Solo se guardan la carrera, el
// semestre, los kg por categoría, el total y el detalle del cuestionario.
// La fecha (solo el día) la pone la base de datos. También se guarda con qué
// versión del método se calculó (VERSION_CALCULO, ver calculo.js).
//
// Los kg NO se toman de la petición: el servidor los vuelve a calcular con el
// detalle y los factores de la base (calculo.js). Si no coinciden con los que
// vio la persona en su pantalla, el envío se rechaza (409) en vez de guardar
// un número distinto al que se le mostró.
// =============================================================================

const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { consulta } = require('../db');
const { validarRespuesta } = require('../validacion');
const { kgParaGuardar, CATEGORIAS, VERSION_CALCULO } = require('../calculo');
const { leerFactores } = require('../factoresEmision');

const router = express.Router();

// Diferencia permitida entre los kg del navegador y los del servidor, por
// categoría (los dos redondean a 2 decimales; esto solo cubre el redondeo).
const TOLERANCIA_KG = 0.05;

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

  const { carrera, semestre, kg: kgNavegador, detalle } = req.body;

  try {
    // 1. El servidor calcula los kg con los factores actuales de la base.
    const factores = await leerFactores();
    const { kg, total } = kgParaGuardar(detalle, factores);

    // 2. Deben coincidir con los que calculó el navegador. Si no, o la petición
    //    se hizo a mano con cifras inventadas, o los factores cambiaron
    //    mientras la persona contestaba: en ambos casos no se guarda.
    const difiere = CATEGORIAS.some((c) => Math.abs(kg[c] - kgNavegador[c]) > TOLERANCIA_KG);
    if (difiere) {
      return res.status(409).json({
        error: 'Tu resultado no coincide con los factores de emisión actuales. Recarga la página y vuelve a enviarlo.',
      });
    }

    // 3. Se guarda el cálculo del servidor con la versión del método.
    //    Consulta parametrizada: los valores viajan aparte del texto SQL ($1...$9).
    await consulta(
      `INSERT INTO respuestas
         (carrera, semestre, transporte_kg, energia_kg, alimentacion_kg, consumo_kg, total_kg, detalle, version_calculo)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)`,
      [
        carrera,
        semestre,
        kg.transporte,
        kg.energia,
        kg.alimentacion,
        kg.consumo,
        total,
        JSON.stringify(detalle),
        VERSION_CALCULO,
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
