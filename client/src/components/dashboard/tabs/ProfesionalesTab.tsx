// src/components/dashboard/tabs/ProfesionalesTab.tsx
import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { type EstadisticasResponse } from '../../../services/dashboard.services';
import { MetricCard } from '../MetricCard';

interface ProfesionalesTabProps {
  data: EstadisticasResponse;
  period: string;
}

type EspecialidadFilter = 'Todas' | string;

const COLORES_ESPECIALIDADES = {
  'Psicología': '#8B5CF6',
  'Psiquiatría': '#06B6D4', 
  'Neurología': '#F59E0B',
  'Sin especialidad': '#6B7280'
};

const COLORES_CHART = ['#8B5CF6', '#06B6D4', '#F59E0B', '#10B981', '#EF4444'];

export function ProfesionalesTab({ data, period }: ProfesionalesTabProps) {
  const [especialidadFilter, setEspecialidadFilter] = useState<EspecialidadFilter>('Todas');

  // Procesar datos de profesionales (simular estructura esperada)
  const profesionalesData = useMemo(() => {
  // ✅ usar datos reales si existen
  if (data.profesionales?.resumen && data.profesionales.resumen.length > 0) {
    return data.profesionales.resumen.map(p => ({
      ...p,
      total_turnos: Number(p.total_turnos ?? 0),
      turnos_confirmados: Number(p.turnos_confirmados ?? 0),
      turnos_pendientes: Number(p.turnos_pendientes ?? 0),
      turnos_cancelados: Number(p.turnos_cancelados ?? 0),
      turnos_completados: Number(p.turnos_completados ?? 0),
      porcentaje_participacion: Number(p.porcentaje_participacion ?? 0),
      promedio_turnos_mes: Number(p.promedio_turnos_mes ?? 0),
    }));
  }

  // 🔁 fallback simulado (ya lo tenías)
  const especialidades = data.especialidades || [];
  return especialidades.map((esp, index) => ({
    id_profesionales: index + 1,
    nombre_completo: `Dr. Profesional ${index + 1}`,
    nombre_profesional: `Profesional`,
    apellido_profesional: `${index + 1}`,
    servicio: esp.especialidad,
    email: `profesional${index + 1}@clinica.com`,
    telefono: '555-0000',
    activo: true,
    total_turnos: Number(esp.total) || 0,
    turnos_confirmados: Math.floor(Number(esp.total) * 0.7) || 0,
    turnos_pendientes: Math.floor(Number(esp.total) * 0.2) || 0,
    turnos_cancelados: Math.floor(Number(esp.total) * 0.05) || 0,
    turnos_completados: Math.floor(Number(esp.total) * 0.65) || 0,
    porcentaje_participacion: Number(esp.porcentaje) || 0,
    promedio_turnos_mes: Math.floor(Number(esp.total) / 4) || 0,
  }));
}, [data.profesionales, data.especialidades]);

  // Generar especialidades dinámicamente basándose en los datos
  const especialidadesDisponibles = useMemo(() => {
    const especialidades = new Set<string>();
    
    // Obtener especialidades de los datos existentes
    profesionalesData.forEach(prof => {
      if (prof.servicio && prof.servicio.trim() !== '') {
        especialidades.add(prof.servicio);
      }
    });
    
    // También incluir especialidades de data.especialidades por si hay algunas sin profesionales asignados
    data.especialidades?.forEach(esp => {
      if (esp.especialidad && esp.especialidad.trim() !== '' && esp.especialidad !== 'Sin especialidad') {
        especialidades.add(esp.especialidad);
      }
    });
    
    // Convertir a array, ordenar alfabéticamente y agregar 'Todas' al principio
    const especialidadesList = Array.from(especialidades).sort();
    return ['Todas', ...especialidadesList];
  }, [profesionalesData, data.especialidades]);

  // Resetear filtro si la especialidad seleccionada ya no existe
  React.useEffect(() => {
    if (especialidadFilter !== 'Todas' && !especialidadesDisponibles.includes(especialidadFilter)) {
      setEspecialidadFilter('Todas');
    }
  }, [especialidadFilter, especialidadesDisponibles]);

  // Filtrar profesionales por especialidad
  const profesionalesFiltrados = useMemo(() => {
    if (especialidadFilter === 'Todas') {
      return profesionalesData;
    }
    return profesionalesData.filter(prof => prof.servicio === especialidadFilter);
  }, [profesionalesData, especialidadFilter]);

  // Datos para el gráfico de barras (Top profesionales)
  const dataProfesionalesChart = useMemo(() => {
    return profesionalesFiltrados
      .slice(0, 8) // Aumentamos a 8 para mostrar más profesionales
      .map(prof => ({
        nombre: prof.nombre_profesional,
        turnos: prof.total_turnos,
        especialidad: prof.servicio
      }));
  }, [profesionalesFiltrados]);

  // Calcular estadísticas
  const totalTurnos = profesionalesFiltrados.reduce((sum, prof) => sum + prof.total_turnos, 0);
  const promedioPorProfesional = profesionalesFiltrados.length > 0 ? 
    Math.round(totalTurnos / profesionalesFiltrados.length) : 0;
  const profesionalTop = profesionalesFiltrados[0];
  const totalProfesionales = profesionalesFiltrados.length;

  const formatearNombreProfesional = (profesional: any): string => {
    // Mapeo de especialidades a prefijos, con algunos predeterminados y fallback a "Dr."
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
    
    const especialidad = profesional.servicio || 'Sin especialidad';
    const prefijo = prefijos[especialidad] || 'Dr.';
    
    return `${prefijo} ${profesional.apellido_profesional}`;
  };

  const getEspecialidadBadgeStyle = (especialidad?: string): string => {
    // Mapeo de especialidades a estilos de badges
    const estilos: Record<string, string> = {
      'Psicología': 'bg-purple-100 text-purple-800',
      'Psiquiatría': 'bg-cyan-100 text-cyan-800',
      'Neurología': 'bg-amber-100 text-amber-800',
      'Medicina General': 'bg-emerald-100 text-emerald-800',
      'Enfermería': 'bg-red-100 text-red-800',
      'Terapia Ocupacional': 'bg-orange-100 text-orange-800',
      'Fonoaudiología': 'bg-indigo-100 text-indigo-800',
      'Kinesiología': 'bg-pink-100 text-pink-800',
      'Nutrición': 'bg-lime-100 text-lime-800',
      'Odontología': 'bg-blue-100 text-blue-800',
    };
    
    return estilos[especialidad || ''] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      {/* Filtros mejorados */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Profesionales de Salud</h2>
            <p className="text-sm text-gray-600 mt-1">
              {especialidadFilter === 'Todas' 
                ? `Mostrando todos los profesionales (${totalProfesionales})`
                : `Filtrado por ${especialidadFilter} (${totalProfesionales})`
              }
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <label htmlFor="especialidad-filter" className="text-sm font-medium text-gray-700">
              Especialidad:
            </label>
            <select
              id="especialidad-filter"
              value={especialidadFilter}
              onChange={(e) => setEspecialidadFilter(e.target.value as EspecialidadFilter)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white text-sm font-medium text-gray-700 min-w-[150px]"
            >
              {especialidadesDisponibles.map(esp => (
                <option key={esp} value={esp}>{esp}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Métricas principales mejoradas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Profesionales"
          value={totalProfesionales.toString()}
          subtitle={especialidadFilter === 'Todas' ? 'activos' : `en ${especialidadFilter}`}
          icon={
            <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          }
          iconBgColor="bg-blue-50"
        />

        <MetricCard
          title="Total Turnos"
          value={totalTurnos.toString()}
          subtitle={`últimos ${period.replace(/(\d+)/, '$1 ')}`}
          icon={
            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          }
          iconBgColor="bg-green-50"
        />

        <MetricCard
          title="Mejor Rendimiento"
          value={profesionalTop ? formatearNombreProfesional(profesionalTop) : 'N/A'}
          subtitle={profesionalTop ? `${profesionalTop.total_turnos} turnos` : 'Sin datos'}
          icon={
            <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>
          }
          iconBgColor="bg-yellow-50"
        />

        <MetricCard
          title="Promedio por Profesional"
          value={promedioPorProfesional.toString()}
          subtitle="turnos por mes"
          icon={
            <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          }
          iconBgColor="bg-purple-50"
        />
      </div>

      {/* Gráfico de turnos por profesional mejorado */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Turnos por Profesional</h3>
            <p className="text-sm text-gray-500">Top performers del período {period.replace(/(\d+)/, '$1 ')}</p>
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
            <span>Rendimiento</span>
          </div>
        </div>
        
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={dataProfesionalesChart} margin={{ top: 20, right: 30, left: 20, bottom: 70 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis 
              dataKey="nombre" 
              angle={-45}
              textAnchor="end"
              height={80}
              fontSize={12}
              stroke="#64748b"
            />
            <YAxis stroke="#64748b" fontSize={12} />
            <Tooltip 
              formatter={(value, name, props) => [
                `${value} turnos`,
                props.payload?.especialidad || 'Profesional'
              ]}
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
              }}
            />
            <Bar 
              dataKey="turnos" 
              fill="#8B5CF6" 
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Ranking Detallado de Profesionales mejorado */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Ranking Detallado de Profesionales</h3>
            <p className="text-sm text-gray-500">Desempeño completo del equipo médico</p>
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <span>Datos detallados</span>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left py-4 px-4 font-semibold text-gray-700 text-sm">#</th>
                <th className="text-left py-4 px-4 font-semibold text-gray-700 text-sm">Profesional</th>
                <th className="text-left py-4 px-4 font-semibold text-gray-700 text-sm">Especialidad</th>
                <th className="text-center py-4 px-4 font-semibold text-gray-700 text-sm">Turnos Totales</th>
                <th className="text-center py-4 px-4 font-semibold text-gray-700 text-sm">Promedio Mensual</th>
                <th className="text-center py-4 px-4 font-semibold text-gray-700 text-sm">Participación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {profesionalesFiltrados.map((prof, index) => (
                <tr key={prof.id_profesionales} className="hover:bg-gray-50 transition-colors">
                  <td className="py-4 px-4">
                    <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold ${
                      index === 0 ? 'bg-yellow-100 text-yellow-800' :
                      index === 1 ? 'bg-gray-100 text-gray-700' :
                      index === 2 ? 'bg-orange-100 text-orange-700' :
                      'bg-blue-50 text-blue-600'
                    }`}>
                      {index + 1}
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div>
                      <p className="font-semibold text-gray-900">{formatearNombreProfesional(prof)}</p>
                      <p className="text-sm text-gray-500">{prof.email}</p>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span
                      className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${
                        getEspecialidadBadgeStyle(prof.servicio)
                      }`}
                    >
                      {prof.servicio || 'Sin especialidad'}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span className="text-xl font-bold text-gray-900">{prof.total_turnos}</span>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span className="text-lg font-semibold text-gray-600">{prof.promedio_turnos_mes}</span>
                    <p className="text-xs text-gray-400">turnos/mes</p>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <div className="flex items-center justify-center space-x-3">
                      <div className="w-20 bg-gray-200 rounded-full h-2.5">
                        <div 
                          className="bg-gradient-to-r from-purple-500 to-purple-600 h-2.5 rounded-full transition-all duration-300" 
                          style={{ width: `${Math.min(prof.porcentaje_participacion, 100)}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-semibold text-gray-900 min-w-[45px]">
                        {prof.porcentaje_participacion.toFixed(1)}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {profesionalesFiltrados.length === 0 && (
          <div className="text-center py-12">
            <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <p className="text-gray-500 text-lg">No hay profesionales en la especialidad seleccionada</p>
            <p className="text-gray-400 text-sm mt-1">Prueba seleccionando otra especialidad</p>
          </div>
        )}
      </div>
    </div>
  );
}