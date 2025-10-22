// src/services/dashboard.services.ts
const API_BASE_URL = (() => {
  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:3000";
  return baseUrl.replace(/\/$/, "");
})();

export type Period = "6semanas" | "6meses" | "1año";

// TIPOS EXISTENTES (mantener como están)
export type ProfesionalResumen = {
  id_profesionales: number;
  nombre_completo: string;
  nombre_profesional: string;
  apellido_profesional: string;
  servicio: string;
  email: string;
  telefono: string;
  activo: boolean;
  total_turnos: number;
  turnos_confirmados: number;
  turnos_pendientes: number;
  turnos_cancelados: number;
  turnos_completados: number;
  porcentaje_participacion: number;
  promedio_turnos_mes: number;
};

export type EvolucionProfesional = {
  id_profesionales: number;
  nombre_completo: string;
  servicio: string;
  mes: string;
  mes_num: number;
  year: number;
  turnos: number;
};

export type ProfesionalTop = {
  id_profesionales: number;
  nombre_completo: string;
  servicio: string;
  turnos_mes: number;
};

// 🔥 TIPOS PARA OBRAS SOCIALES
export type ObraSocialResumen = {
  id_os?: number;
  nombre_obra_social: string;
  cantidad_pacientes: number;
  porcentaje_participacion: number;
  fecha_alta?: string;
};

export type TurnosObraSocial = {
  id_os?: number;
  nombre_obra_social: string;
  cantidad_turnos: number;
  pacientes_unicos: number;
  tasa_completacion: number;
};

export type ObraSocialTop = {
  nombre_obra_social: string;
  pacientes_periodo: number;
  turnos_periodo: number;
  promedio_turnos_paciente: number;
};

export type EstadisticasGeneralesOS = {
  obras_sociales_activas: number;
  total_pacientes: number;
  pacientes_con_obra_social: number;
  porcentaje_cobertura: number;
};

export type CapacidadProfesional = {
  id_profesionales: number;
  nombre_completo: string;
  servicio: string;
  hora_inicio_laboral: string;
  hora_fin_laboral: string;
  horas_por_dia: number;
  capacidad_total: number;
  turnos_utilizados: number;
  turnos_disponibles: number;
  porcentaje_uso: number;
};

export type EstadisticasCapacidad = {
  capacidad_total_sistema: number;
  turnos_utilizados_sistema: number;
  turnos_disponibles_sistema: number;
  uso_promedio_sistema: number;
};

export type EvolucionCapacidad = {
  nombre_completo: string;
  mes: string;
  mes_num: number;
  year: number;
  capacidad_mes: number;
  turnos_utilizados: number;
  porcentaje_uso_mes: number;
};

export type ExtremosUtilizacion = {
  mejor: {
    nombre_completo: string;
    servicio: string;
    capacidad_total: number;
    turnos_utilizados: number;
    porcentaje_uso: number;
  } | null;
  peor: {
    nombre_completo: string;
    servicio: string;
    capacidad_total: number;
    turnos_utilizados: number;
    porcentaje_uso: number;
  } | null;
};

// TIPOS PARA DIAGNÓSTICOS CIE-10
export type DiagnosticoCIE10 = {
  codigo_cie: string;
  sintomas_principales: string;
  cantidad: number;
  porcentaje: number;
  ranking: number;
};

export type EstadisticasDiagnosticos = {
  total_diagnosticos: number;
  codigos_unicos: number;
  diagnostico_principal_codigo: string;
  diagnostico_principal_descripcion: string;
};

export type EvolucionDiagnosticos = {
  mes: string;
  mes_num: number;
  year: number;
  total_diagnosticos: number;
};

export type DiagnosticoPorProfesional = {
  id_profesionales: number;
  nombre_completo: string;
  servicio: string;
  total_diagnosticos: number;
  codigos_diferentes: number;
  principales_diagnosticos: string;
};

export type CategoriaCIE10 = {
  categoria: string;
  descripcion_categoria: string;
  cantidad: number;
  porcentaje: number;
};

export type DiagnosticoTop5 = {
  codigo_cie: string;
  sintomas_principales: string;
  cantidad: number;
  porcentaje: number;
};

// 🔥 NUEVOS TIPOS PARA DEMOGRAFÍA DE PACIENTES
export type DemografiaEdad = {
  rango: string;
  cantidad: number;
  edad_promedio_rango: number;
  porcentaje: number;
  orden: number;
};

export type EstadisticasEdad = {
  total_pacientes_con_edad: number;
  edad_promedio: number;
  edad_minima: number;
  edad_maxima: number;
  mediana_edad: number;
  rango_mas_comun: string;
};

export type DistribucionGeneroEdad = {
  genero: string;
  rango_edad: string;
  cantidad: number;
  porcentaje: number;
};

export type EvolucionEdadMensual = {
  mes: string;
  mes_num: number;
  year: number;
  rango_0_17: number;
  rango_18_30: number;
  rango_31_45: number;
  rango_46_60: number;
  rango_61_mas: number;
};

// ACTUALIZAR PacientesData para incluir demografía
export type PacientesData = {
  activos: number;
  inactivos: number;
  total: number;
  porMes: { mes: string; mes_num: number; year: number; nuevos: string | number }[];
  activosPorMes: { mes: string; mes_num: number; year: number; activos: string | number }[];
  nuevosMes: number;
  
  // 🔥 NUEVA SECCIÓN DEMOGRÁFICA
  demografia?: {
    distribucionEdad: DemografiaEdad[];
    estadisticasEdad: EstadisticasEdad;
    distribucionGeneroEdad: DistribucionGeneroEdad[];
    evolucionMensual: EvolucionEdadMensual[];
  };
};

// INTERFAZ PRINCIPAL ACTUALIZADA
export type EstadisticasResponse = {
  // 🔥 NUEVO: Metadatos del filtro aplicado
  filtro?: {
    tipo: 'periodo' | 'rango_fechas';
    fechaDesde: string;
    fechaHasta: string;
    period?: string;
    diasIncluidos: number;
  };
  
  kpis: {
    totalTurnos: number;
    pacientesActivos: { cantidad: number; incremento: number };
    horaPico: { hora: string; promedio: number };
    especialidadTop: { nombre: string; porcentaje: number };
    profesionalTop?: { nombre: string; especialidad: string; turnos: number };
    servicioPrincipal: { nombre: string; cantidad: number };
  };
  turnos: {
    porMes: { mes: string; mes_num: number; total: string | number }[];
    porEstado: { estado: string; total: string | number }[];
    porHora: { hora: string; total: string | number }[];
    promedioSemanal: number;
    promedioMensual: number;
    crecimiento: number;
  };
  pacientes: PacientesData;

  profesionales?: {
    resumen: ProfesionalResumen[];
    evolucionTemporal: EvolucionProfesional[];
    topDelMes: ProfesionalTop;
    totalActivos: number;
  };

  obrasSociales?: {
    resumen: ObraSocialResumen[];
    turnosPorObraSocial: TurnosObraSocial[];
    obraSocialTop: ObraSocialTop;
    estadisticasGenerales: EstadisticasGeneralesOS;
  };
  
  especialidades: { especialidad: string; total: string | number; porcentaje: string | number }[];
  
  horarios: {
    distribucion: { hora: string; total: string | number }[];
    pico: string;
    tranquilo: string;
  };
  
  capacidad?: {
    profesionales: CapacidadProfesional[];
    estadisticasGenerales: EstadisticasCapacidad;
    evolucionMensual: EvolucionCapacidad[];
    extremos: ExtremosUtilizacion;
  };

  diagnosticos?: {
    top5: DiagnosticoTop5[];
    estadisticas: EstadisticasDiagnosticos;
    evolucionMensual: EvolucionDiagnosticos[];
    porProfesional: DiagnosticoPorProfesional[];
    categorias: CategoriaCIE10[];
  };
};

// 🔥 FUNCIÓN PRINCIPAL ACTUALIZADA CON FILTROS DE FECHA
export async function getDashboardStats(
  period: Period = "6semanas",
  fechaDesde?: string,
  fechaHasta?: string
): Promise<EstadisticasResponse> {
  let url = `${API_BASE_URL}/turnos/estadisticas?period=${period}`;
  
  // Si hay fechas específicas, agregarlas a la URL
  if (fechaDesde && fechaHasta) {
    url += `&fechaDesde=${fechaDesde}&fechaHasta=${fechaHasta}`;
  }
  
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });
  if (!res.ok) throw new Error(`Error ${res.status} al cargar estadísticas`);
  return res.json();
}

// 🔥 NUEVA FUNCIÓN: Para obtener estadísticas de profesionales específicamente
export async function getProfesionalesStats(
  period: Period = "6semanas",
  fechaDesde?: string,
  fechaHasta?: string
): Promise<EstadisticasResponse['profesionales']> {
  const data = await getDashboardStats(period, fechaDesde, fechaHasta);
  return data.profesionales;
}

// 🔥 NUEVA FUNCIÓN: Para obtener estadísticas de obras sociales específicamente
export async function getObrasSocialesStats(
  period: Period = "6semanas",
  fechaDesde?: string,
  fechaHasta?: string
): Promise<EstadisticasResponse['obrasSociales']> {
  const data = await getDashboardStats(period, fechaDesde, fechaHasta);
  return data.obrasSociales;
}

// 🔥 NUEVA FUNCIÓN: Para obtener estadísticas de diagnósticos específicamente
export async function getDiagnosticosStats(
  period: Period = "6semanas",
  fechaDesde?: string,
  fechaHasta?: string
): Promise<EstadisticasResponse['diagnosticos']> {
  const data = await getDashboardStats(period, fechaDesde, fechaHasta);
  return data.diagnosticos;
}

// 🔥 NUEVA FUNCIÓN: Para obtener estadísticas de capacidad específicamente
export async function getCapacidadStats(
  period: Period = "6semanas",
  fechaDesde?: string,
  fechaHasta?: string
): Promise<EstadisticasResponse['capacidad']> {
  const data = await getDashboardStats(period, fechaDesde, fechaHasta);
  return data.capacidad;
}

// 🔥 NUEVA FUNCIÓN: Para obtener solo KPIs
export async function getKPIs(
  period: Period = "6semanas",
  fechaDesde?: string,
  fechaHasta?: string
): Promise<EstadisticasResponse['kpis']> {
  const data = await getDashboardStats(period, fechaDesde, fechaHasta);
  return data.kpis;
}

// 🔥 NUEVA FUNCIÓN: Para obtener información del filtro activo
export async function getFiltroInfo(
  period: Period = "6semanas",
  fechaDesde?: string,
  fechaHasta?: string
): Promise<EstadisticasResponse['filtro']> {
  const data = await getDashboardStats(period, fechaDesde, fechaHasta);
  return data.filtro;
}

// 🔥 FUNCIÓN AUXILIAR: Formatear período para mostrar
export function formatPeriod(period: Period, fechaDesde?: string, fechaHasta?: string): string {
  if (fechaDesde && fechaHasta) {
    return `${fechaDesde} al ${fechaHasta}`;
  }
  
  const formatMap: Record<Period, string> = {
    '6semanas': 'Últimas 6 semanas',
    '6meses': 'Últimos 6 meses',
    '1año': 'Último año'
  };
  
  return formatMap[period];
}

// 🔥 FUNCIÓN AUXILIAR: Validar rango de fechas
export function validateDateRange(fechaDesde: string, fechaHasta: string): {
  isValid: boolean;
  error?: string;
} {
  const desde = new Date(fechaDesde);
  const hasta = new Date(fechaHasta);
  const hoy = new Date();
  
  if (isNaN(desde.getTime()) || isNaN(hasta.getTime())) {
    return { isValid: false, error: 'Fechas inválidas' };
  }
  
  if (desde > hasta) {
    return { isValid: false, error: 'La fecha desde debe ser anterior a la fecha hasta' };
  }
  
  if (hasta > hoy) {
    return { isValid: false, error: 'La fecha hasta no puede ser posterior a hoy' };
  }
  
  const diffDays = Math.ceil((hasta.getTime() - desde.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays > 730) { // 2 años máximo
    return { isValid: false, error: 'El rango máximo permitido es de 2 años' };
  }
  
  return { isValid: true };
}

// 🔥 FUNCIÓN AUXILIAR: Generar fechas sugeridas
export function getDateSuggestions() {
  const today = new Date();
  const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
  const thisYear = new Date(today.getFullYear(), 0, 1);
  const lastYear = new Date(today.getFullYear() - 1, 0, 1);
  const lastYearEnd = new Date(today.getFullYear() - 1, 11, 31);
  
  return {
    esteMes: {
      desde: thisMonth.toISOString().split('T')[0],
      hasta: today.toISOString().split('T')[0],
      label: 'Este mes'
    },
    mesAnterior: {
      desde: lastMonth.toISOString().split('T')[0],
      hasta: lastMonthEnd.toISOString().split('T')[0],
      label: 'Mes anterior'
    },
    esteAno: {
      desde: thisYear.toISOString().split('T')[0],
      hasta: today.toISOString().split('T')[0],
      label: 'Este año'
    },
    anoAnterior: {
      desde: lastYear.toISOString().split('T')[0],
      hasta: lastYearEnd.toISOString().split('T')[0],
      label: 'Año anterior'
    },
    ultimosTresMeses: {
      desde: new Date(today.getFullYear(), today.getMonth() - 3, today.getDate()).toISOString().split('T')[0],
      hasta: today.toISOString().split('T')[0],
      label: 'Últimos 3 meses'
    },
    ultimosSeisMeses: {
      desde: new Date(today.getFullYear(), today.getMonth() - 6, today.getDate()).toISOString().split('T')[0],
      hasta: today.toISOString().split('T')[0],
      label: 'Últimos 6 meses'
    }
  };
}

// 🔥 FUNCIONES AUXILIARES PARA OBRAS SOCIALES
export function getObraSocialMasUtilizada(obrasSociales: ObraSocialResumen[]): ObraSocialResumen | null {
  if (obrasSociales.length === 0) return null;
  return obrasSociales.reduce((max, current) => 
    current.cantidad_pacientes > max.cantidad_pacientes ? current : max
  );
}

export function calcularPromedioPacientesPorObraSocial(obrasSociales: ObraSocialResumen[]): number {
  if (obrasSociales.length === 0) return 0;
  const totalPacientes = obrasSociales.reduce((sum, os) => sum + os.cantidad_pacientes, 0);
  return Math.round(totalPacientes / obrasSociales.length);
}

export function formatearNombreObraSocial(nombreObraSocial: string): string {
  // Formatear nombres comunes de obras sociales argentinas
  const formatosEspeciales: Record<string, string> = {
    'osde': 'OSDE',
    'swiss medical': 'Swiss Medical',
    'galeno': 'Galeno',
    'ioma': 'IOMA',
    'union personal': 'Unión Personal',
    'medicus': 'Medicus',
    'obra social empleados de comercio': 'OSECAC',
    'obra social de petroleros': 'OSPEP',
    'sin obra social': 'Sin obra social',
  };
  
  const nombreLower = nombreObraSocial.toLowerCase();
  return formatosEspeciales[nombreLower] || nombreObraSocial;
}

// FUNCIONES AUXILIARES EXISTENTES PARA PROFESIONALES (mantener)
export function getProfesionalMasActivo(profesionales: ProfesionalResumen[]): ProfesionalResumen | null {
  if (profesionales.length === 0) return null;
  return profesionales.reduce((max, current) => 
    current.total_turnos > max.total_turnos ? current : max
  );
}

export function calcularPromedioTurnosPorProfesional(profesionales: ProfesionalResumen[]): number {
  if (profesionales.length === 0) return 0;
  const totalTurnos = profesionales.reduce((sum, prof) => sum + prof.total_turnos, 0);
  return Math.round(totalTurnos / profesionales.length);
}

export function formatearNombreProfesional(profesional: ProfesionalResumen): string {
  const prefijos: Record<string, string> = {
    'Psicología': 'Psic.',
    'Psiquiatría': 'Dr.',
    'Neurología': 'Dr.',
    'Medicina General': 'Dr.',
    'Enfermería': 'Enf.',
    'Terapia Ocupacional': 'T.O.',
    'Fonoaudiología': 'Fga.',
    'Kinesiología': 'Kgo.',
    'Nutrición': 'Nut.',
    'Odontología': 'Dr.',
  };
  
  const prefix = prefijos[profesional.servicio] || 'Dr.';
  return `${prefix} ${profesional.nombre_completo}`;
}

// FUNCIONES AUXILIARES PARA DIAGNÓSTICOS
export function getDiagnosticoMasFrecuente(diagnosticos: DiagnosticoCIE10[]): DiagnosticoCIE10 | null {
  if (diagnosticos.length === 0) return null;
  return diagnosticos[0]; // Ya viene ordenado por cantidad DESC
}

export function calcularPromedioDiagnosticosPorMes(evolucion: EvolucionDiagnosticos[]): number {
  if (evolucion.length === 0) return 0;
  const total = evolucion.reduce((sum, mes) => sum + mes.total_diagnosticos, 0);
  return Math.round(total / evolucion.length);
}

export function formatearCodigoCIE10(codigo: string): string {
  // Formatear códigos CIE-10 para mejor visualización
  if (!codigo || codigo.length < 3) return codigo;
  
  // Separar letra inicial de números (ej: F411 -> F41.1)
  const letra = codigo.charAt(0);
  const numeros = codigo.slice(1);
  
  if (numeros.length >= 2) {
    return `${letra}${numeros.slice(0, 2)}.${numeros.slice(2)}`;
  }
  
  return codigo;
}

export function getDescripcionCategoriaCIE10(codigo: string): string {
  if (!codigo) return 'No especificado';
  
  const categoria = codigo.charAt(0).toUpperCase();
  const categorias: Record<string, string> = {
    'A': 'Enfermedades infecciosas y parasitarias',
    'B': 'Enfermedades infecciosas y parasitarias',
    'C': 'Neoplasias malignas',
    'D': 'Neoplasias benignas y de comportamiento incierto',
    'E': 'Enfermedades endocrinas, nutricionales y metabólicas',
    'F': 'Trastornos mentales y del comportamiento',
    'G': 'Enfermedades del sistema nervioso',
    'H': 'Enfermedades del ojo/oído y anexos',
    'I': 'Enfermedades del sistema circulatorio',
    'J': 'Enfermedades del sistema respiratorio',
    'K': 'Enfermedades del sistema digestivo',
    'L': 'Enfermedades de la piel y tejido subcutáneo',
    'M': 'Enfermedades del sistema musculoesquelético',
    'N': 'Enfermedades del sistema genitourinario',
    'O': 'Embarazo, parto y puerperio',
    'P': 'Afecciones originadas en el período perinatal',
    'Q': 'Malformaciones congénitas',
    'R': 'Síntomas, signos y hallazgos anormales',
    'S': 'Traumatismos y envenenamientos',
    'T': 'Traumatismos y envenenamientos',
    'V': 'Causas externas de morbilidad y mortalidad',
    'W': 'Causas externas de morbilidad y mortalidad',
    'X': 'Causas externas de morbilidad y mortalidad',
    'Y': 'Causas externas de morbilidad y mortalidad',
    'Z': 'Factores que influyen en el estado de salud'
  };
  
  return categorias[categoria] || 'Categoría no reconocida';
}

export function getColorByCategoriaCI10(categoria: string): string {
  const colores: Record<string, string> = {
    'A': '#EF4444', 'B': '#EF4444', // Infecciosas - Rojo
    'C': '#7C3AED', 'D': '#8B5CF6', // Neoplasias - Morado
    'E': '#F59E0B', // Endocrinas - Amarillo
    'F': '#3B82F6', // Mentales - Azul
    'G': '#10B981', // Nervioso - Verde
    'H': '#06B6D4', // Ojo/Oído - Cian
    'I': '#DC2626', // Circulatorio - Rojo oscuro
    'J': '#84CC16', // Respiratorio - Verde lima
    'K': '#F97316', // Digestivo - Naranja
    'L': '#EC4899', // Piel - Rosa
    'M': '#6366F1', // Musculoesquelético - Índigo
    'N': '#8B5CF6', // Genitourinario - Violeta
    'O': '#F472B6', // Embarazo - Rosa claro
    'P': '#FBBF24', // Perinatal - Amarillo claro
    'Q': '#A78BFA', // Congénitas - Morado claro
    'R': '#6B7280', // Síntomas - Gris
    'S': '#EF4444', 'T': '#F87171', // Traumatismos - Rojo/Rosa
    'V': '#374151', 'W': '#4B5563', 'X': '#6B7280', 'Y': '#9CA3AF', // Externas - Grises
    'Z': '#14B8A6' // Factores salud - Teal
  };
  
  return colores[categoria] || '#6B7280';
}

// 🔥 NUEVAS FUNCIONES AUXILIARES PARA DEMOGRAFÍA
export function getRangoMasGrande(demografia: DemografiaEdad[]): DemografiaEdad | null {
  if (demografia.length === 0) return null;
  return demografia.reduce((max, current) => 
    current.cantidad > max.cantidad ? current : max
  );
}

export function getDescripcionRango(rango: string): string {
  const descripciones: Record<string, string> = {
    '0-17': 'Menores de edad',
    '18-30': 'Adultos jóvenes',
    '31-45': 'Adultos medios',
    '46-60': 'Adultos mayores',
    '61+': 'Tercera edad',
    'Sin datos': 'Sin información'
  };
  
  return descripciones[rango] || rango;
}

export function getColorByRangoEdad(rango: string): string {
  const colores: Record<string, string> = {
    '0-17': '#10B981',    // Verde - jóvenes
    '18-30': '#3B82F6',   // Azul - adultos jóvenes
    '31-45': '#8B5CF6',   // Morado - adultos medios
    '46-60': '#F59E0B',   // Amarillo - adultos mayores
    '61+': '#EF4444',     // Rojo - tercera edad
    'Sin datos': '#6B7280' // Gris - sin datos
  };
  
  return colores[rango] || '#6B7280';
}

export function getGradientByRangoEdad(rango: string): string {
  const gradientes: Record<string, string> = {
    '0-17': 'from-green-400 to-green-500',
    '18-30': 'from-blue-400 to-blue-500',
    '31-45': 'from-purple-400 to-purple-500',
    '46-60': 'from-amber-400 to-amber-500',
    '61+': 'from-red-400 to-red-500',
    'Sin datos': 'from-gray-400 to-gray-500'
  };
  
  return gradientes[rango] || 'from-gray-400 to-gray-500';
}

export function getIconByRangoEdad(rango: string): string {
  const iconos: Record<string, string> = {
    '0-17': '🧒',
    '18-30': '👨‍💼',
    '31-45': '👩‍💼',
    '46-60': '👨‍🦳',
    '61+': '👴',
    'Sin datos': '❓'
  };
  
  return iconos[rango] || '👤';
}

export function calcularDistribucionPorcentual(demografia: DemografiaEdad[]): {
  rangoMayoritario: string;
  porcentajeMayoritario: number;
  diversidadEdad: 'Alta' | 'Media' | 'Baja';
} {
  if (demografia.length === 0) {
    return {
      rangoMayoritario: 'Sin datos',
      porcentajeMayoritario: 0,
      diversidadEdad: 'Baja'
    };
  }

  const rangoMayor = getRangoMasGrande(demografia);
  const porcentajeMaximo = rangoMayor?.porcentaje || 0;
  
  // Determinar diversidad basada en la distribución
  let diversidad: 'Alta' | 'Media' | 'Baja';
  if (porcentajeMaximo < 40) {
    diversidad = 'Alta';
  } else if (porcentajeMaximo < 60) {
    diversidad = 'Media';
  } else {
    diversidad = 'Baja';
  }

  return {
    rangoMayoritario: rangoMayor?.rango || 'Sin datos',
    porcentajeMayoritario: porcentajeMaximo,
    diversidadEdad: diversidad
  };
}