// Carreras del Instituto Tecnológico de Oaxaca.
// IMPORTANTE: deben coincidir exactamente con la restricción CHECK de la
// columna "carrera" en db/init/01_tablas.sql.
export const CARRERAS = [
  'Ingeniería Civil',
  'Ingeniería Eléctrica',
  'Ingeniería Electrónica',
  'Ingeniería Industrial',
  'Ingeniería Mecánica',
  'Ingeniería Química',
  'Ingeniería en Sistemas Computacionales',
  'Ingeniería en Gestión Empresarial',
  'Licenciatura en Administración',
  'Licenciatura en Contaduría',
];

// Semestres válidos: del 1 al 12.
export const SEMESTRES = Array.from({ length: 12 }, (_, i) => i + 1);
