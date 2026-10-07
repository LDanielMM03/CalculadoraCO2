// =============================================================================
// referencias.js - Emisiones por persona de México y otros países
// -----------------------------------------------------------------------------
// Sirven como referencia de ESCALA para la huella del estudiante y para el
// promedio del Tec. NO son factores de emisión.
//
// Qué miden (igual en las dos fuentes):
//   - toneladas de CO2 equivalente por habitante en un año;
//   - todos los gases de efecto invernadero (CO2, metano, óxido nitroso y
//     gases fluorados) con los potenciales de calentamiento a 100 años del
//     Quinto Informe del IPCC (AR5);
//   - SIN el sector de uso de suelo y bosques (UTCUTS / LULUCF);
//   - todas las emisiones del país (industria, electricidad, transporte,
//     agricultura, residuos...) divididas entre sus habitantes.
//
// Si el equipo actualiza una cifra, debe cambiar también "anio" y, si aplica,
// la fuente.
// =============================================================================

export const FUENTES_PAISES = {
  inecc: {
    corta: 'INECC',
    // Forma de citar indicada en el propio documento (pág. 2).
    cita:
      'SEMARNAT e INECC (2025). México: Informe del Inventario Nacional de Emisiones de Gases y Compuestos ' +
      'de Efecto Invernadero, 1990-2022',
    url: 'https://www.gob.mx/cms/uploads/attachment/file/1018303/INEGYCEI__Dif_250725.pdf',
  },
  edgar: {
    corta: 'EDGAR',
    // Base de datos de la Comisión Europea; el IPCC usó sus datos en su
    // Sexto Informe (Grupo de Trabajo III, capítulo 2).
    cita:
      'Comisión Europea, Centro Común de Investigación (JRC). Crippa, M. et al. (2026). ' +
      'GHG emissions of all world countries – 2026 Report',
    url: 'https://data.europa.eu/doi/10.2760/7717504',
  },
};

// Valor en toneladas de CO2e por persona al año.
export const EMISIONES_POR_PERSONA = [
  // INECC, sección 2.1 "Principales indicadores socioeconómicos" (pág. 36 del
  // PDF): "En 2022, las emisiones per cápita en México alcanzaron 5.83 t CO₂e".
  // Comprobación: 757,285.76 kt CO₂e / 129,960,600 habitantes (CONAPO) = 5.83 t.
  { id: 'mexico', nombre: 'México', toneladas: 5.83, anio: 2022, fuente: 'inecc' },
  // EDGAR, fichas por país del reporte 2026, fila "2025" (GHG emissions per capita).
  { id: 'estados-unidos', nombre: 'Estados Unidos', toneladas: 17.533, anio: 2025, fuente: 'edgar' },
  { id: 'union-europea', nombre: 'Unión Europea', toneladas: 7.056, anio: 2025, fuente: 'edgar' },
  { id: 'brasil', nombre: 'Brasil', toneladas: 5.929, anio: 2025, fuente: 'edgar' },
  // "enTexto": cómo se escribe dentro de una oración (en minúsculas).
  { id: 'mundo', nombre: 'Promedio mundial', enTexto: 'promedio mundial', toneladas: 6.616, anio: 2025, fuente: 'edgar' },
];
