// src/components/dashboard/tabs/CapacidadVsUsoTab.tsx
import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { type EstadisticasResponse } from '../../../services/dashboard.services';
import { MetricCard } from '../MetricCard';

interface CapacidadVsUsoTabProps {
  data: EstadisticasResponse;
  period: string;
}

type ProfesionalFilter = 'Todos' | string;

const COLORES_CHART = ['#8B5CF6', '#06B6D4', '#F59E0B', '#10B981', '#EF4444'];

export function CapacidadVsUsoTab({ data, period }: CapacidadVsUsoTabProps) {
  const [profesionalFilter, setProfesionalFilter] = useState<ProfesionalFilter>('Todos');

  // Datos de capacidad vs uso
  const capacidadData = useMemo(() => {
    if (!data.capacidadVsUso?.resumenProfesionales) return [];
    return data.capacidadVsUso.resumenProfesionales;
  }, [data.capacidadVsUso]);

  // Generar filtros dinámicos por profesional
  const profesionalesDisponibles = useMemo(() => {
    const profesionales = new Set<string>();
    
    capacidadData.forEach(prof => {
      if (prof.nombre_completo && prof.nombre_completo.trim() !== '') {
        profesionales.add(prof.nombre_completo);
      }
    });
    
    const profesionalesList = Array.from(profesionales).sort();
    return ['Todos', ...profesionalesList];
  }, [capacidadData]);

  // Resetear filtro si el profesional seleccionado no existe más
  React.useEffect(() => {
    if (profesionalFilter !== 'Todos' && !profesionalesDisponibles.includes(profesionalFilter)) {
      setProfesionalFilter('Todos');
    }
  }, [profesionalFilter, profesionalesDisponibles]);

  // Filtrar profesionales
  const profesionalesFiltrados = useMemo(() => {
    if (profesionalFilter === 'Todos') return capacidadData;
    return capacidadData.filter(prof => prof.nombre_completo === profesionalFilter);
  }, [capacidadData, profesionalFilter]);

  // Datos para gráfico de barras comparativas
  const dataComparacion = useMemo(() => {
    return profesionalesFiltrados.map(prof => ({
      nombre: prof.nombre_completo.split(' ').slice(-2).join(' '), // Solo apellidos para el gráfico
      capacidad_total: prof.capacidad_total,
      turnos_utilizados: prof.turnos_utilizados,
      porcentaje_uso: prof.porcentaje_uso
    }));
  }, [profesionalesFiltrados]);

  // Estadísticas generales
  const statsGenerales = data.capacidadVsUso?.estadisticasGenerales || {
    capacidad_total_sistema: 0,
    turnos_utilizados_sistema: 0,
    turnos_disponibles_sistema: 0,
    uso_promedio_sistema: 0
  };

  // Extremos de utilización
  const extremos = data.capacidadVsUso?.extremosUtilizacion || { mejor: null, peor: null };

  // Función para obtener color según porcentaje de uso
  const getColorByUsage = (porcentaje: number): string => {
    if (porcentaje >= 80) return '#EF4444'; // Rojo - sobrecarga
    if (porcentaje >= 60) return '#F59E0B'; // Amarillo - buena utilización
    if (porcentaje >= 40) return '#10B981'; // Verde - uso moderado
    return '#6B7280'; // Gris - baja utilización
  };

  // Función para formatear horarios
  const formatearHorario = (inicio: string, fin: string): string => {
    return `${inicio} - ${fin}`;
  };

  return (
    <div className="space-y-6">
      {/* Header con filtros */}
      <div className="bg-white p-6 rounded-lg shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <svg className="w-6 h-6 text-orange-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              Capacidad vs. Uso de Agenda
            </h2>
            <p className="text-sm text-gray-600">Análisis de utilización de agenda por profesional</p>
          </div>
          <span className="text-sm text-gray-500 capitalize">{period.replace(/(\d+)/, '$1 ')}</span>
        </div>
        
        {/* Filtros por profesional */}
        <div className="flex gap-2 flex-wrap">
          {profesionalesDisponibles.map((prof) => (
            <button
              key={prof}
              onClick={() => setProfesionalFilter(prof)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                profesionalFilter === prof
                  ? 'bg-orange-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {prof === 'Todos' ? prof : prof.split(' ').slice(-2).join(' ')}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs principales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard
          title="Uso Promedio"
          value={`${Math.round(statsGenerales.uso_promedio_sistema)}%`}
          subtitle="de la capacidad total"
          icon={
            <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          }
          iconBgColor="bg-orange-50"
        />

        <MetricCard
          title="Capacidad Total"
          value={statsGenerales.capacidad_total_sistema.toString()}
          subtitle="turnos disponibles"
          icon={
            <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          }
          iconBgColor="bg-blue-50"
        />

        <MetricCard
          title="Turnos Disponibles"
          value={statsGenerales.turnos_disponibles_sistema.toString()}
          subtitle="espacios libres"
          icon={
            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
          iconBgColor="bg-green-50"
        />
      </div>

      {/* Gráfico de comparación */}
      <div className="bg-white p-6 rounded-lg shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Comparación Capacidad vs Uso</h3>
        <p className="text-sm text-gray-500 mb-4">Turnos disponibles y utilizados por profesional</p>
        
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={dataComparacion} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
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
              formatter={(value, name) => [
                value,
                name === 'capacidad_total' ? 'Capacidad Total' : 'Turnos Utilizados'
              ]}
              labelFormatter={(label) => `Dr./Dra. ${label}`}
            />
            <Bar dataKey="capacidad_total" fill="#94A3B8" name="Capacidad Total" radius={[2, 2, 0, 0]} />
            <Bar dataKey="turnos_utilizados" fill="#F97316" name="Turnos Utilizados" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Detalle por Profesional */}
      <div className="bg-white p-6 rounded-lg shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Detalle por Profesional</h3>
        
        <div className="space-y-4">
          {profesionalesFiltrados.map((prof, index) => (
            <div key={prof.id_profesionales} className="border border-gray-100 rounded-lg p-4 hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      <h4 className="font-semibold text-gray-900">{prof.nombre_completo}</h4>
                      <p className="text-sm text-gray-500">{prof.servicio}</p>
                      <p className="text-xs text-gray-400">
                        Horario: {formatearHorario(prof.hora_inicio_laboral, prof.hora_fin_laboral)}
                      </p>
                    </div>
                    
                    <div className="flex space-x-6 text-sm">
                      <div className="text-center">
                        <p className="text-gray-500">Capacidad</p>
                        <p className="font-bold text-gray-900">{prof.capacidad_total}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-gray-500">Utilizados</p>
                        <p className="font-bold text-orange-600">{prof.turnos_utilizados}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-gray-500">Disponibles</p>
                        <p className="font-bold text-green-600">{prof.turnos_disponibles}</p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Barra de progreso */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-600">Utilización</span>
                      <span className="font-medium" style={{ color: getColorByUsage(prof.porcentaje_uso) }}>
                        {prof.porcentaje_uso}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="h-2 rounded-full transition-all duration-300"
                        style={{ 
                          width: `${Math.min(prof.porcentaje_uso, 100)}%`,
                          backgroundColor: getColorByUsage(prof.porcentaje_uso)
                        }}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Indicador de estado */}
                <div className="flex-shrink-0 ml-4">
                  <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                    prof.porcentaje_uso >= 80 ? 'bg-red-100 text-red-800' :
                    prof.porcentaje_uso >= 60 ? 'bg-yellow-100 text-yellow-800' :
                    prof.porcentaje_uso >= 40 ? 'bg-green-100 text-green-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {prof.porcentaje_uso >= 80 ? '🔥 Sobrecarga' :
                     prof.porcentaje_uso >= 60 ? '⚡ Óptimo' :
                     prof.porcentaje_uso >= 40 ? '✅ Moderado' :
                     '😴 Baja utilización'}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {profesionalesFiltrados.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500">No hay profesionales en el filtro seleccionado</p>
          </div>
        )}
      </div>

       {/* Extremos de utilización rediseñados */}
      {(extremos.mejor || extremos.peor) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {extremos.mejor && (
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-green-100 rounded-full -mr-16 -mt-16 opacity-50"></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-bold text-green-800">🏆 Mayor Utilización</h4>
                  <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xl font-bold text-green-900">{extremos.mejor.nombre_completo}</p>
                  <p className="text-sm font-medium text-green-700">{extremos.mejor.servicio}</p>
                  <p className="text-sm text-green-600">
                    {extremos.mejor.turnos_utilizados} de {extremos.mejor.capacidad_total} turnos utilizados
                  </p>
                  <div className="inline-block px-3 py-1 bg-green-500 text-white rounded-full text-sm font-bold">
                    {extremos.mejor.porcentaje_uso}% utilización
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {extremos.peor && (
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-100 rounded-full -mr-16 -mt-16 opacity-50"></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-bold text-blue-800">📈 Oportunidad de Mejora</h4>
                  <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
                    </svg>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xl font-bold text-blue-900">{extremos.peor.nombre_completo}</p>
                  <p className="text-sm font-medium text-blue-700">{extremos.peor.servicio}</p>
                  <p className="text-sm text-blue-600">
                    {extremos.peor.turnos_utilizados} de {extremos.peor.capacidad_total} turnos utilizados
                  </p>
                  <div className="inline-block px-3 py-1 bg-blue-500 text-white rounded-full text-sm font-bold">
                    {extremos.peor.porcentaje_uso}% utilización
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}