// src/components/dashboard/tabs/ProfesionalesTab.tsx
import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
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
      .slice(0, 5)
      .map(prof => ({
        nombre: prof.nombre_profesional,
        turnos: prof.total_turnos,
        especialidad: prof.servicio
      }));
  }, [profesionalesFiltrados]);

  // Datos para evolución temporal (simulados)
  const evolucionData = useMemo(() => {
    const meses = ['Ene', 'Feb', 'Mar', 'Abr'];
    return meses.map((mes, index) => ({
      mes,
      turnos: Math.floor(Math.random() * 50) + 150 + (index * 10)
    }));
  }, []);

  // Datos para distribución por especialidad
  const distribucionData = useMemo(() => {
    const especialidadCount = profesionalesData.reduce((acc, prof) => {
      const esp = prof.servicio || 'Sin especialidad';
      if (!acc[esp]) {
        acc[esp] = { cantidad: 0, turnos: 0 };
      }
      acc[esp].cantidad += 1;
      acc[esp].turnos += prof.total_turnos;
      return acc;
    }, {} as Record<string, { cantidad: number; turnos: number }>);

    return Object.entries(especialidadCount).map(([especialidad, datos], index) => {
      // Función para generar color consistente basado en el nombre de la especialidad
      const getColorForEspecialidad = (especialidad: string, index: number): string => {
        // Colores predeterminados para especialidades comunes
        const coloresPredeterminados: Record<string, string> = {
          'Psicología': '#8B5CF6',
          'Psiquiatría': '#06B6D4',
          'Neurología': '#F59E0B',
          'Medicina General': '#10B981',
          'Enfermería': '#EF4444',
          'Terapia Ocupacional': '#8B5A2B',
          'Fonoaudiología': '#6366F1',
          'Kinesiología': '#EC4899',
          'Nutrición': '#84CC16',
          'Odontología': '#3B82F6',
        };

        // Si existe un color predeterminado, usarlo
        if (coloresPredeterminados[especialidad]) {
          return coloresPredeterminados[especialidad];
        }

        // Si no, usar el color del array COLORES_CHART de manera cíclica
        return COLORES_CHART[index % COLORES_CHART.length];
      };

      return {
        especialidad,
        cantidad: datos.cantidad,
        turnos: datos.turnos,
        color: getColorForEspecialidad(especialidad, index),
      };
    });
  }, [profesionalesData]);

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
    
    const prefix = prefijos[profesional.servicio] || 'Dr.';
    return `${prefix} ${profesional.nombre_completo}`;
  };

  // Función para obtener estilos de badge según especialidad
  const getEspecialidadBadgeStyle = (especialidad: string): string => {
    const estilosPredeterminados: Record<string, string> = {
      'Psicología': 'bg-purple-100 text-purple-800',
      'Psiquiatría': 'bg-blue-100 text-blue-800',
      'Neurología': 'bg-yellow-100 text-yellow-800',
      'Medicina General': 'bg-green-100 text-green-800',
      'Enfermería': 'bg-red-100 text-red-800',
      'Terapia Ocupacional': 'bg-orange-100 text-orange-800',
      'Fonoaudiología': 'bg-indigo-100 text-indigo-800',
      'Kinesiología': 'bg-pink-100 text-pink-800',
      'Nutrición': 'bg-lime-100 text-lime-800',
      'Odontología': 'bg-blue-100 text-blue-800',
    };

    return estilosPredeterminados[especialidad] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      {/* Header con filtros */}
      <div className="bg-white p-6 rounded-lg shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Estadísticas de Profesionales</h2>
          <span className="text-sm text-gray-500 capitalize">{period.replace(/(\d+)/, '$1 ')}</span>
        </div>
        
        {/* Filtros por especialidad */}
        <div className="flex gap-2 flex-wrap">
          {especialidadesDisponibles.map((esp) => (
            <button
              key={esp}
              onClick={() => setEspecialidadFilter(esp)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                especialidadFilter === esp
                  ? 'bg-purple-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {esp}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs de profesionales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard
          title="Total de Turnos"
          value={totalTurnos.toString()}
          subtitle={especialidadFilter !== 'Todas' ? `en ${especialidadFilter}` : 'todos los profesionales'}
          icon={
            <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          }
          iconBgColor="bg-blue-50"
        />

        <MetricCard
          title="Profesional Top"
          value={profesionalTop ? formatearNombreProfesional(profesionalTop) : 'N/A'}
          subtitle={profesionalTop ? `${profesionalTop.total_turnos} turnos` : '0 este mes'}
          icon={
            <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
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

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Turnos por Profesional */}
        <div className="bg-white p-6 rounded-lg shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Turnos por Profesional</h3>
          <p className="text-sm text-gray-500 mb-4">Últimos {period.replace(/(\d+)/, '$1 ')}</p>
          
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dataProfesionalesChart} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="nombre" 
                angle={-45}
                textAnchor="end"
                height={80}
                fontSize={12}
              />
              <YAxis />
              <Tooltip 
                formatter={(value, name, props) => [
                  `${value} turnos`,
                  props.payload?.especialidad || 'Profesional'
                ]}
              />
              <Bar 
                dataKey="turnos" 
                fill="#8B5CF6" 
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Evolución de Turnos */}
        <div className="bg-white p-6 rounded-lg shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Evolución de Turnos</h3>
          <p className="text-sm text-gray-500 mb-4">Tendencia mensual del equipo</p>
          
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={evolucionData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="mes" />
              <YAxis />
              <Tooltip formatter={(value) => [`${value} turnos`, 'Turnos']} />
              <Line 
                type="monotone" 
                dataKey="turnos" 
                stroke="#8B5CF6" 
                strokeWidth={3}
                dot={{ fill: '#8B5CF6', strokeWidth: 2, r: 6 }}
                activeDot={{ r: 8 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Distribución por Especialidad */}
      <div className="bg-white p-6 rounded-lg shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Distribución por Especialidad</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={distribucionData}
                cx="50%"
                cy="50%"
                outerRadius={80}
                dataKey="turnos"
                label={({ especialidad, turnos }) => `${especialidad}: ${turnos}`}
                labelLine={false}
              >
                {distribucionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [`${value} turnos`, 'Total']} />
            </PieChart>
          </ResponsiveContainer>
          
          <div className="space-y-3">
            {distribucionData.map((item, index) => (
              <div key={item.especialidad} className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: item.color }}
                  ></div>
                  <span className="text-sm font-medium text-gray-700">{item.especialidad}</span>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-gray-900">{item.cantidad} prof.</p>
                  <p className="text-xs text-gray-500">{item.turnos} turnos</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Ranking Detallado de Profesionales */}
      <div className="bg-white p-6 rounded-lg shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Ranking Detallado de Profesionales</h3>
        
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-500">#</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Profesional</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Especialidad</th>
                <th className="text-center py-3 px-4 font-medium text-gray-500">Turnos</th>
                <th className="text-center py-3 px-4 font-medium text-gray-500">Promedio/mes</th>
                <th className="text-center py-3 px-4 font-medium text-gray-500">Participación</th>
              </tr>
            </thead>
            <tbody>
              {profesionalesFiltrados.map((prof, index) => (
                <tr key={prof.id_profesionales} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 text-sm font-medium">
                      {index + 1}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-medium text-gray-900">{formatearNombreProfesional(prof)}</p>
                      <p className="text-sm text-gray-500">{prof.email}</p>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                        getEspecialidadBadgeStyle(prof.servicio)
                      }`}
                    >
                      {prof.servicio || 'Sin especialidad'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="text-lg font-bold text-gray-900">{prof.total_turnos}</span>
                    <p className="text-xs text-gray-500">{prof.promedio_turnos_mes} turnos/mes</p>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="text-sm text-gray-600">{prof.promedio_turnos_mes}</span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center">
                      <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                        <div 
                          className="bg-purple-500 h-2 rounded-full" 
                          style={{ width: `${Math.min(prof.porcentaje_participacion, 100)}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium text-gray-900">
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
          <div className="text-center py-8">
            <p className="text-gray-500">No hay profesionales en la especialidad seleccionada</p>
          </div>
        )}
      </div>
    </div>
  );
}