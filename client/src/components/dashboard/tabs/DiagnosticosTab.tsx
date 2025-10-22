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

  // Función para obtener color por ranking
  const getColorByRanking = (ranking: number): string => {
    const colores = ['#3B82F6', '#8B5CF6', '#F59E0B', '#10B981', '#EF4444', '#06B6D4', '#84CC16', '#EC4899'];
    return colores[(ranking - 1) % colores.length];
  };

  // Función para obtener descripción de categoría
  const getCategoriaDescripcion = (letra: string): string => {
    return getDescripcionCategoriaCIE10(letra + '00');
  };

  return (
    <div className="space-y-8 bg-gray-50 min-h-screen -m-6 p-6">
      {/* Header moderno */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
        <div className="flex justify-between items-start mb-6">
          <div className="space-y-1">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Diagnósticos CIE-10</h2>
                <p className="text-gray-500 text-sm font-medium">Análisis de distribución de códigos CIE-10 más frecuentes</p>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <div className="px-3 py-1 bg-gray-100 rounded-full text-xs font-medium text-gray-600 uppercase tracking-wide">
              {period.replace(/(\d+)/, '$1 ')}
            </div>
          </div>
        </div>
        
        {/* Filtros por categoría */}
        <div className="flex flex-wrap gap-2">
          {categoriasDisponibles.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoriaFilter(cat)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                categoriaFilter === cat
                  ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg shadow-blue-500/25 scale-105'
                  : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200 hover:border-gray-300 hover:shadow-sm'
              }`}
            >
              {cat === 'Todas' ? cat : `${cat} - ${getCategoriaDescripcion(cat).split(' ')[0]}`}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs principales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">Total de Diagnósticos</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{statsGenerales.total_diagnosticos.toLocaleString()}</p>
              <p className="text-sm text-gray-500 mt-1">últimos {period.replace(/(\d+)/, '$1 ')}</p>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-500 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">Diagnóstico Principal</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatearCodigoCIE10(statsGenerales.diagnostico_principal_codigo)}
              </p>
              <p className="text-sm text-gray-500 mt-1 truncate max-w-[200px]">
                {statsGenerales.diagnostico_principal_descripcion || 'Sin descripción'}
              </p>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-purple-500 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">Códigos Únicos</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{statsGenerales.codigos_unicos}</p>
              <p className="text-sm text-gray-500 mt-1">categorías registradas</p>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-green-500 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.997 1.997 0 013 12V7a4 4 0 014-4z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Gráficos principales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Comparación por Cantidad */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Comparación por Cantidad</h3>
            <p className="text-gray-500 text-sm">Top 5 diagnósticos más frecuentes</p>
          </div>
          
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={top5Data} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis 
                dataKey="codigo" 
                angle={-45} 
                textAnchor="end" 
                height={80} 
                fontSize={12}
                tick={{ fill: '#64748b' }}
              />
              <YAxis tick={{ fill: '#64748b' }} />
              <Tooltip 
                formatter={(value, name) => [value, 'Cantidad']}
                labelFormatter={(label) => `Código: ${label}`}
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                }}
              />
              <Bar 
                dataKey="cantidad" 
                fill="url(#gradientBar)" 
                radius={[4, 4, 0, 0]}
              />
              <defs>
                <linearGradient id="gradientBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.8}/>
                  <stop offset="100%" stopColor="#1D4ED8" stopOpacity={1}/>
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Evolución Temporal */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Evolución Temporal</h3>
            <p className="text-gray-500 text-sm">Tendencia de diagnósticos mensuales</p>
          </div>
          
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={evolucionData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis 
                dataKey="mes" 
                tick={{ fill: '#64748b', fontSize: 12 }}
              />
              <YAxis tick={{ fill: '#64748b' }} />
              <Tooltip 
                formatter={(value, name) => [value, 'Diagnósticos']}
                labelFormatter={(label) => `Mes: ${label}`}
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                }}
              />
              <Line 
                type="monotone" 
                dataKey="total_diagnosticos" 
                stroke="#8B5CF6" 
                strokeWidth={3}
                dot={{ fill: '#8B5CF6', strokeWidth: 2, r: 6 }}
                activeDot={{ r: 8, stroke: '#8B5CF6', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Distribución de Diagnósticos */}
      <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
        <div className="mb-6">
          <h3 className="text-xl font-bold text-gray-900 mb-2">Distribución de Diagnósticos</h3>
          <p className="text-gray-500">Frecuencia de códigos CIE-10 ordenados por cantidad</p>
        </div>
        
        <div className="space-y-3">
          {diagnosticosFiltrados.slice(0, 10).map((diagnostico, index) => (
            <div key={diagnostico.codigo_cie} className="group bg-gradient-to-br from-gray-50 to-white border border-gray-100 rounded-xl p-4 hover:shadow-lg hover:border-gray-200 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 flex-1">
                  {/* Ranking badge */}
                  <div 
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-sm"
                    style={{ backgroundColor: getColorByRanking(diagnostico.ranking) }}
                  >
                    {diagnostico.ranking}
                  </div>
                  
                  {/* Información del diagnóstico */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-3 mb-1">
                      <h4 className="text-lg font-bold text-gray-900">
                        {formatearCodigoCIE10(diagnostico.codigo_cie)}
                      </h4>
                      <div className="px-2 py-1 bg-gray-100 rounded-md text-xs font-medium text-gray-600">
                        {getDescripcionCategoriaCIE10(diagnostico.codigo_cie)}
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 truncate">
                      {diagnostico.sintomas_principales || 'Sin descripción disponible'}
                    </p>
                  </div>
                </div>
                
                {/* Métricas */}
                <div className="flex items-center space-x-6">
                  <div className="text-right">
                    <p className="text-2xl font-bold text-gray-900">{diagnostico.cantidad}</p>
                    <p className="text-sm text-gray-500">{diagnostico.porcentaje}%</p>
                  </div>
                  
                  {/* Barra de progreso */}
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div 
                      className="h-2 rounded-full transition-all duration-500"
                      style={{ 
                        width: `${diagnostico.porcentaje}%`,
                        backgroundColor: getColorByRanking(diagnostico.ranking)
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {diagnosticosFiltrados.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-gray-500 font-medium">No hay diagnósticos en la categoría seleccionada</p>
          </div>
        )}

        {diagnosticosFiltrados.length > 10 && (
          <div className="mt-6 text-center">
            <div className="inline-flex items-center px-4 py-2 bg-gray-100 rounded-lg text-sm text-gray-600">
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