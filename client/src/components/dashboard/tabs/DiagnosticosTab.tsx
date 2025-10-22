// src/components/dashboard/tabs/DiagnosticosTab.tsx
import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { type EstadisticasResponse, formatearCodigoCIE10, getDescripcionCategoriaCIE10, getColorByCategoriaCI10 } from '../../../services/dashboard.services';
import { MetricCard } from '../MetricCard';

interface DiagnosticosTabProps {
  data: EstadisticasResponse;
  period: string;
}

type CategoriaFilter = 'Todas' | string;

export function DiagnosticosTab({ data, period }: DiagnosticosTabProps) {
  const [categoriaFilter, setCategoriaFilter] = useState<CategoriaFilter>('Todas');

  // Datos de diagnósticos
  const diagnosticosData = useMemo(() => {
    if (!data.diagnosticos?.distribucion) return [];
    return data.diagnosticos.distribucion;
  }, [data.diagnosticos]);

  // Datos de evolución temporal
  const evolucionData = useMemo(() => {
    if (!data.diagnosticos?.evolucionTemporal) return [];
    return data.diagnosticos.evolucionTemporal;
  }, [data.diagnosticos]);

  // Top 5 para gráfico de barras
  const top5Data = useMemo(() => {
    if (!data.diagnosticos?.top5) return [];
    return data.diagnosticos.top5.map(item => ({
      codigo: formatearCodigoCIE10(item.codigo_cie),
      descripcion: item.sintomas_principales || 'Sin descripción',
      cantidad: item.cantidad,
      porcentaje: item.porcentaje
    }));
  }, [data.diagnosticos]);

  // Categorías disponibles para filtros
  const categoriasDisponibles = useMemo(() => {
    const categorias = new Set<string>();
    
    diagnosticosData.forEach(diag => {
      if (diag.codigo_cie) {
        const categoria = diag.codigo_cie.charAt(0).toUpperCase();
        categorias.add(categoria);
      }
    });
    
    const categoriasList = Array.from(categorias).sort();
    return ['Todas', ...categoriasList];
  }, [diagnosticosData]);

  // Filtrar diagnósticos por categoría
  const diagnosticosFiltrados = useMemo(() => {
    if (categoriaFilter === 'Todas') return diagnosticosData;
    return diagnosticosData.filter(diag => 
      diag.codigo_cie && diag.codigo_cie.charAt(0).toUpperCase() === categoriaFilter
    );
  }, [diagnosticosData, categoriaFilter]);

  // Estadísticas generales
  const statsGenerales = data.diagnosticos?.estadisticasGenerales || {
    total_diagnosticos: 0,
    codigos_unicos: 0,
    diagnostico_principal_codigo: 'N/A',
    diagnostico_principal_descripcion: 'N/A'
  };

  // Función para obtener color suave por ranking
  const getColorByRanking = (ranking: number): string => {
    const colores = ['#E0F2FE', '#BAE6FD', '#7DD3FC', '#38BDF8', '#0EA5E9', '#0284C7', '#0369A1', '#075985'];
    return colores[(ranking - 1) % colores.length];
  };

  // Función para obtener descripción de categoría
  const getCategoriaDescripcion = (letra: string): string => {
    return getDescripcionCategoriaCIE10(letra + '00');
  };

  return (
    <div className="space-y-6">
      {/* Header limpio */}
      <div className="bg-white rounded-lg shadow-sm border border-blue-100 p-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-xl font-semibold text-blue-900">Diagnósticos CIE-10</h2>
            <p className="text-blue-600 text-sm mt-1">Análisis de distribución de códigos más frecuentes</p>
          </div>
          <div className="px-3 py-1 bg-blue-50 rounded-md text-xs font-medium text-blue-700">
            {period.replace(/(\d+)/, '$1 ')}
          </div>
        </div>
        
        {/* Filtros por categoría */}
        <div className="flex flex-wrap gap-2">
          {categoriasDisponibles.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoriaFilter(cat)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                categoriaFilter === cat
                  ? 'bg-blue-500 text-white shadow-sm'
                  : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
              }`}
            >
              {cat === 'Todas' ? cat : `${cat} - ${getCategoriaDescripcion(cat).split(' ')[0]}`}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs principales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg p-6 shadow-sm border border-emerald-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-emerald-600">Total de Diagnósticos</p>
              <p className="text-2xl font-semibold text-emerald-900 mt-1">{statsGenerales.total_diagnosticos.toLocaleString()}</p>
              <p className="text-sm text-emerald-500 mt-1">últimos {period.replace(/(\d+)/, '$1 ')}</p>
            </div>
            <div className="w-10 h-10 bg-emerald-50 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border border-violet-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-violet-600">Diagnóstico Principal</p>
              <p className="text-xl font-semibold text-violet-900 mt-1">
                {formatearCodigoCIE10(statsGenerales.diagnostico_principal_codigo)}
              </p>
              <p className="text-sm text-violet-500 mt-1 truncate max-w-[180px]">
                {statsGenerales.diagnostico_principal_descripcion || 'Sin descripción'}
              </p>
            </div>
            <div className="w-10 h-10 bg-violet-50 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-violet-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border border-amber-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-amber-600">Códigos Únicos</p>
              <p className="text-2xl font-semibold text-amber-900 mt-1">{statsGenerales.codigos_unicos}</p>
              <p className="text-sm text-amber-500 mt-1">distintos</p>
            </div>
            <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17v4a2 2 0 002 2h4M13 13h4a2 2 0 012 2v4a2 2 0 01-2 2H9a2 2 0 01-2-2v-4a2 2 0 012-2h4z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Comparación por Cantidad */}
        <div className="bg-white rounded-lg p-6 shadow-sm border border-indigo-100">
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-indigo-900 mb-1">Comparación por Cantidad</h3>
            <p className="text-indigo-600 text-sm">Top 5 diagnósticos más frecuentes</p>
          </div>
          
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={top5Data} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e7ff" />
              <XAxis 
                dataKey="codigo" 
                angle={-45} 
                textAnchor="end" 
                height={80} 
                fontSize={12}
                tick={{ fill: '#6366f1' }}
              />
              <YAxis tick={{ fill: '#6366f1' }} />
              <Tooltip 
                formatter={(value, name) => [value, 'Cantidad']}
                labelFormatter={(label) => `Código: ${label}`}
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e0e7ff',
                  borderRadius: '6px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                }}
              />
              <Bar 
                dataKey="cantidad" 
                fill="#818cf8" 
                radius={[3, 3, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Evolución Temporal */}
        <div className="bg-white rounded-lg p-6 shadow-sm border border-rose-100">
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-rose-900 mb-1">Evolución Temporal</h3>
            <p className="text-rose-600 text-sm">Tendencia de diagnósticos mensuales</p>
          </div>
          
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={evolucionData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffe4e6" />
              <XAxis 
                dataKey="mes" 
                tick={{ fill: '#f43f5e', fontSize: 12 }}
              />
              <YAxis tick={{ fill: '#f43f5e' }} />
              <Tooltip 
                formatter={(value, name) => [value, 'Diagnósticos']}
                labelFormatter={(label) => `Mes: ${label}`}
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #ffe4e6',
                  borderRadius: '6px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                }}
              />
              <Line 
                type="monotone" 
                dataKey="total_diagnosticos" 
                stroke="#f43f5e" 
                strokeWidth={3}
                dot={{ fill: '#f43f5e', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: '#f43f5e', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Distribución de Diagnósticos */}
      <div className="bg-white rounded-lg p-6 shadow-sm border border-teal-100">
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-teal-900 mb-1">Distribución de Diagnósticos</h3>
          <p className="text-teal-600">Frecuencia de códigos CIE-10 ordenados por cantidad</p>
        </div>
        
        <div className="space-y-3">
          {diagnosticosFiltrados.slice(0, 10).map((diagnostico, index) => (
            <div key={diagnostico.codigo_cie} className="bg-teal-50 border border-teal-200 rounded-lg p-4 hover:bg-teal-100 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 flex-1">
                  {/* Ranking badge */}
                  <div className="w-8 h-8 bg-teal-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                    {diagnostico.ranking}
                  </div>
                  
                  {/* Información del diagnóstico */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-3 mb-1">
                      <h4 className="text-base font-semibold text-teal-900">
                        {formatearCodigoCIE10(diagnostico.codigo_cie)}
                      </h4>
                      <div className="px-2 py-1 bg-teal-200 rounded text-xs font-medium text-teal-700">
                        {getDescripcionCategoriaCIE10(diagnostico.codigo_cie)}
                      </div>
                    </div>
                    <p className="text-sm text-teal-600 truncate">
                      {diagnostico.sintomas_principales || 'Sin descripción disponible'}
                    </p>
                  </div>
                </div>
                
                {/* Métricas */}
                <div className="flex items-center space-x-6">
                  <div className="text-right">
                    <p className="text-xl font-semibold text-teal-900">{diagnostico.cantidad}</p>
                    <p className="text-sm text-teal-500">{diagnostico.porcentaje}%</p>
                  </div>
                  
                  {/* Barra de progreso */}
                  <div className="w-20 bg-teal-200 rounded-full h-2">
                    <div 
                      className="h-2 bg-teal-500 rounded-full transition-all duration-300"
                      style={{ width: `${diagnostico.porcentaje}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {diagnosticosFiltrados.length === 0 && (
          <div className="text-center py-12">
            <div className="w-12 h-12 bg-teal-50 rounded-lg flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-teal-500">No hay diagnósticos en la categoría seleccionada</p>
          </div>
        )}

        {diagnosticosFiltrados.length > 10 && (
          <div className="mt-6 text-center">
            <div className="inline-flex items-center px-3 py-2 bg-teal-50 rounded-md text-sm text-teal-600">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Mostrando 10 de {diagnosticosFiltrados.length} diagnósticos
            </div>
          </div>
        )}
      </div>
    </div>
  );
}