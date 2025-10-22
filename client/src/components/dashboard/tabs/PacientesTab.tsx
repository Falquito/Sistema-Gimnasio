// src/components/dashboard/tabs/PacientesTab.tsx
import React, { useMemo, useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, PieChart, Pie, Cell } from "recharts";
import type { EstadisticasResponse } from "../../../services/dashboard.services";
import { getRangoMasGrande, getDescripcionRango, getColorByRangoEdad, getGradientByRangoEdad, calcularDistribucionPorcentual } from "../../../services/dashboard.services";

interface Props {
  data: EstadisticasResponse;
  period?: string;
}

const MESES_ES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

type ViewMode = 'evolucion' | 'demografia';

// Iconos SVG para cada rango de edad
const getIconForRange = (rango: string) => {
  switch (rango) {
    case '0-17':
      return (
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h.01M19 10a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case '18-30':
      return (
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m8 0V8a2 2 0 002 2h2a2 2 0 002-2V6m-8 0H8m8 0h4m-4 0a2 2 0 012 2v2a2 2 0 01-2 2H8a2 2 0 01-2-2V8a2 2 0 012-2h8z" />
        </svg>
      );
    case '31-45':
      return (
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m8 0V8a2 2 0 002 2h2a2 2 0 002-2V6m-8 0H8m8 0h4m-4 0a2 2 0 012 2v2a2 2 0 01-2 2H8a2 2 0 01-2-2V8a2 2 0 012-2h8z" />
        </svg>
      );
    case '46-60':
      return (
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      );
    case '61+':
      return (
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      );
    default:
      return (
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      );
  }
};

export function PacientesTab({ data, period }: Props) {
  const [viewMode, setViewMode] = useState<ViewMode>('evolucion');
  
  const pacientesPorMes = data?.pacientes?.porMes || [];
  const activosPorMes = data?.pacientes?.activosPorMes || [];
  const demografia = data?.pacientes?.demografia;

  // Datos para evolución temporal
  const chartData = useMemo(() => {
    if (activosPorMes.length === 0) return [];

    return activosPorMes.map((activo) => {
      const nuevos = pacientesPorMes.find(
        p => Number(p.mes_num) === Number(activo.mes_num) && Number(p.year) === Number(activo.year)
      );
      
      const activosNum = Number(activo.activos);
      const nuevosNum = nuevos ? Number(nuevos.nuevos) : 0;
      
      return {
        mes: MESES_ES[Number(activo.mes_num) - 1]?.slice(0, 3) || activo.mes,
        activos: activosNum,
        nuevos: nuevosNum,
        recurrentes: activosNum - nuevosNum,
      };
    });
  }, [activosPorMes, pacientesPorMes]);

  // Datos demográficos
  const demografiaData = useMemo(() => {
    if (!demografia?.distribucionEdad) return [];
    return demografia.distribucionEdad.map(item => ({
      rango: item.rango,
      cantidad: item.cantidad,
      porcentaje: item.porcentaje,
      descripcion: getDescripcionRango(item.rango),
      color: getColorByRangoEdad(item.rango)
    }));
  }, [demografia]);

  // Estadísticas generales
  const statsGenerales = data?.pacientes || {
    total: 0,
    activos: 0,
    nuevosMes: 0
  };

  const statsEdad = demografia?.estadisticasEdad || {
    total_pacientes_con_edad: 0,
    edad_promedio: 0,
    edad_minima: 0,
    edad_maxima: 0,
    mediana_edad: 0,
    rango_mas_comun: 'N/A'
  };

  // Análisis de distribución
  const analisisDistribucion = useMemo(() => {
    if (!demografia?.distribucionEdad) return null;
    return calcularDistribucionPorcentual(demografia.distribucionEdad);
  }, [demografia]);

  const rangoMayoritario = useMemo(() => {
    if (!demografia?.distribucionEdad) return null;
    return getRangoMasGrande(demografia.distribucionEdad);
  }, [demografia]);
  
  const formattedPeriod = (typeof period === 'string' ? period : '').replace(/(\d+)/, '$1 ');

  return (
    <div className="space-y-6 bg-gray-50 min-h-screen -m-6 p-6">
      {/* Header moderno con toggle */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex justify-between items-start mb-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  {viewMode === 'evolucion' ? 'Evolución de Pacientes' : 'Análisis Demográfico'}
                </h2>
                <p className="text-gray-600 text-sm">
                  {viewMode === 'evolucion' ? 'Seguimiento temporal de pacientes nuevos y activos' : 'Distribución de pacientes por rangos de edad'}
                </p>
              </div>
            </div>
          </div>
          <div className="px-3 py-1 bg-blue-50 border border-blue-200 rounded-lg text-xs font-medium text-blue-700">
            {formattedPeriod}
          </div>
        </div>
        
        {/* Toggle de vista */}
        <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setViewMode('evolucion')}
            className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 flex items-center justify-center space-x-2 ${
              viewMode === 'evolucion'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
            <span>Evolución Temporal</span>
          </button>
          <button
            onClick={() => setViewMode('demografia')}
            className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 flex items-center justify-center space-x-2 ${
              viewMode === 'demografia'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <span>Análisis Demográfico</span>
          </button>
        </div>
      </div>

      {viewMode === 'evolucion' && (
        <>
          {/* KPIs de evolución */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-500 mb-1">Total Acumulado</p>
                  <p className="text-2xl font-bold text-gray-900">{statsGenerales.total.toLocaleString()}</p>
                  <p className="text-sm text-gray-500">pacientes registrados</p>
                </div>
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-500 mb-1">Pacientes Activos</p>
                  <p className="text-2xl font-bold text-gray-900">{statsGenerales.activos.toLocaleString()}</p>
                  <p className="text-sm text-gray-500">actualmente en seguimiento</p>
                </div>
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-500 mb-1">Nuevos este Mes</p>
                  <p className="text-2xl font-bold text-gray-900">{statsGenerales.nuevosMes.toLocaleString()}</p>
                  <p className="text-sm text-gray-500">pacientes incorporados</p>
                </div>
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Gráfico de evolución */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Evolución Mensual</h3>
              <p className="text-gray-600 text-sm">Seguimiento de pacientes nuevos y activos</p>
            </div>
            
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="mes" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: "white",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)"
                  }}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="activos" 
                  stroke="#3B82F6" 
                  strokeWidth={2}
                  name="Pacientes Activos"
                  dot={{ fill: "#3B82F6", strokeWidth: 2, r: 4 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="nuevos" 
                  stroke="#10B981" 
                  strokeWidth={2}
                  name="Pacientes Nuevos"
                  dot={{ fill: "#10B981", strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {viewMode === 'demografia' && (
        <>
          {/* KPIs demográficos */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-500 mb-1">Total de Pacientes</p>
                  <p className="text-2xl font-bold text-gray-900">{statsEdad.total_pacientes_con_edad}</p>
                  <p className="text-sm text-gray-500">con datos de edad</p>
                </div>
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-500 mb-1">Rango Más Común</p>
                  <p className="text-xl font-bold text-gray-900">
                    {rangoMayoritario ? `${rangoMayoritario.rango}` : 'N/A'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {rangoMayoritario ? getDescripcionRango(rangoMayoritario.rango) : 'Sin datos'}
                  </p>
                </div>
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  {rangoMayoritario ? getIconForRange(rangoMayoritario.rango) : (
                    <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-500 mb-1">Edad Promedio</p>
                  <p className="text-2xl font-bold text-gray-900">{Math.round(statsEdad.edad_promedio)} años</p>
                  <p className="text-sm text-gray-500">rango: {statsEdad.edad_minima}-{statsEdad.edad_maxima} años</p>
                </div>
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Gráfico de barras demográfico */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Distribución por Rango de Edad</h3>
              <p className="text-gray-600 text-sm">Cantidad de pacientes en cada grupo etario</p>
            </div>
            
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={demografiaData} margin={{ top: 20, right: 30, left: 20, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis 
                  dataKey="rango" 
                  stroke="#64748b" 
                  fontSize={12}
                />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip 
                  formatter={(value: any, name: string) => [value, "Cantidad de Pacientes"]}
                  labelFormatter={(label: string) => {
                    const item = demografiaData.find(d => d.rango === label);
                    return `${label} años - ${item?.descripcion || ''}`;
                  }}
                  contentStyle={{
                    backgroundColor: "white",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)"
                  }}
                />
                <Bar 
                  dataKey="cantidad" 
                  fill="#3B82F6"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Detalle por rango */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Detalle por Rango</h3>
              <p className="text-gray-600 text-sm">Análisis detallado de cada grupo etario</p>
            </div>
            
            <div className="space-y-3">
              {demografiaData.map((rango, index) => (
                <div key={rango.rango} className="bg-gray-50 border border-gray-200 rounded-lg p-4 hover:bg-gray-100 transition-colors duration-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4 flex-1">
                      {/* Icono del rango */}
                      <div 
                        className="w-10 h-10 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: rango.color + '20' }}
                      >
                        <div style={{ color: rango.color }}>
                          {getIconForRange(rango.rango)}
                        </div>
                      </div>
                      
                      {/* Información del rango */}
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-1">
                          <h4 className="text-base font-semibold text-gray-900">{rango.rango}</h4>
                          <div className="px-2 py-1 bg-white border border-gray-200 rounded text-xs font-medium text-gray-600">
                            {rango.descripcion}
                          </div>
                        </div>
                        <p className="text-sm text-gray-600">
                          {rango.cantidad} pacientes ({rango.porcentaje}% del total)
                        </p>
                      </div>
                    </div>
                    
                    {/* Métricas y barra */}
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className="text-lg font-bold text-gray-900">{rango.cantidad}</p>
                        <p className="text-sm text-gray-500">{rango.porcentaje}%</p>
                      </div>
                      
                      {/* Barra de progreso */}
                      <div className="w-20 bg-gray-200 rounded-full h-2">
                        <div 
                          className="h-2 rounded-full transition-all duration-500"
                          style={{ 
                            width: `${rango.porcentaje}%`,
                            backgroundColor: rango.color
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {demografiaData.length === 0 && (
              <div className="text-center py-12">
                <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <p className="text-gray-500 font-medium">No hay datos demográficos disponibles</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}