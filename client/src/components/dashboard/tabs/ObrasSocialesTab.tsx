// src/components/dashboard/tabs/ObrasSocialesTab.tsx
import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { type EstadisticasResponse, formatearNombreObraSocial } from '../../../services/dashboard.services';
import { MetricCard } from '../MetricCard';

interface ObrasSocialesTabProps {
  data: EstadisticasResponse;
  period: string;
}

type ObraSocialFilter = 'Todas' | string;

const COLORES_CHART = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16', '#EC4899'];

// Función para obtener color por obra social
const getColorForObraSocial = (nombre: string, index: number): string => {
  const coloresPredeterminados: Record<string, string> = {
    'OSDE': '#3B82F6',
    'Swiss Medical': '#10B981',
    'Galeno': '#F59E0B',
    'IOMA': '#8B5CF6',
    'Sin obra social': '#6B7280',
    'Medicus': '#EC4899',
    'Unión Personal': '#06B6D4',
    'OSECAC': '#84CC16',
  };

  return coloresPredeterminados[nombre] || COLORES_CHART[index % COLORES_CHART.length];
};


export function ObrasSocialesTab({ data, period }: ObrasSocialesTabProps) {
  const [obraSocialFilter, setObraSocialFilter] = useState<ObraSocialFilter>('Todas');

  // 🔥 USAR DATOS REALES DEL BACKEND
  const obrasSocialesData = useMemo(() => {
    if (!data.obrasSociales?.resumen) return [];

    return data.obrasSociales.resumen.map((os) => ({
      id_os: os.id_os || 0,
      nombre: formatearNombreObraSocial(os.nombre_obra_social),
      cantidad_pacientes: os.cantidad_pacientes,
      porcentaje_participacion: os.porcentaje_participacion,
      fecha_alta: os.fecha_alta,
      activa: true,
      // Combinar con datos de turnos si están disponibles
      cantidad_turnos: data.obrasSociales?.turnosPorObraSocial?.find(
        turno => turno.nombre_obra_social === os.nombre_obra_social
      )?.cantidad_turnos || 0,
      pacientes_unicos: data.obrasSociales?.turnosPorObraSocial?.find(
        turno => turno.nombre_obra_social === os.nombre_obra_social
      )?.pacientes_unicos || 0,
      tasa_completacion: data.obrasSociales?.turnosPorObraSocial?.find(
        turno => turno.nombre_obra_social === os.nombre_obra_social
      )?.tasa_completacion || 0,
    }));
  }, [data.obrasSociales]);

  // Generar obras sociales disponibles dinámicamente
  const obrasSocialesDisponibles = useMemo(() => {
    const obrasSociales = new Set<string>();

    obrasSocialesData.forEach(os => {
      if (os.nombre && os.nombre.trim() !== '') {
        obrasSociales.add(os.nombre);
      }
    });

    const obrasSocialesList = Array.from(obrasSociales).sort();
    return ['Todas', ...obrasSocialesList];
  }, [obrasSocialesData]);

  // Resetear filtro si la obra social seleccionada no existe más
  React.useEffect(() => {
    if (obraSocialFilter !== 'Todas' && !obrasSocialesDisponibles.includes(obraSocialFilter)) {
      setObraSocialFilter('Todas');
    }
  }, [obraSocialFilter, obrasSocialesDisponibles]);

  // Filtrar obras sociales
  const obrasSocialesFiltradas = useMemo(() => {
    if (obraSocialFilter === 'Todas') return obrasSocialesData;
    return obrasSocialesData.filter(os => os.nombre === obraSocialFilter);
  }, [obrasSocialesData, obraSocialFilter]);

  // Datos para gráfico de barras horizontales
  // En ObrasSocialesTab.tsx, agrega esto:
  const dataBarrasHorizontales = useMemo(() => {
    const result = obrasSocialesFiltradas.map(os => ({
      nombre: os.nombre,
      pacientes: os.cantidad_pacientes,
      porcentaje: os.porcentaje_participacion
    }));

    console.log('Datos para barras horizontales:', result);
    return result;
  }, [obrasSocialesFiltradas]);
  // Datos para gráfico circular
  const dataPieChart = useMemo(() => {
    return obrasSocialesFiltradas.map((os, index) => ({
      name: os.nombre,
      value: os.cantidad_pacientes,
      porcentaje: os.porcentaje_participacion,
      color: getColorForObraSocial(os.nombre, index)
    }));
  }, [obrasSocialesFiltradas]);

  // 🔥 USAR ESTADÍSTICAS REALES DEL BACKEND
  const totalPacientes = obrasSocialesFiltradas.reduce((sum, os) => sum + os.cantidad_pacientes, 0);
  const obraSocialPrincipal = data.obrasSociales?.obraSocialTop || null;
  const estadisticasGenerales = data.obrasSociales?.estadisticasGenerales || {
    obras_sociales_activas: 0,
    total_pacientes: 0,
    pacientes_con_obra_social: 0,
    porcentaje_cobertura: 0
  };

  return (
    <div className="space-y-6">
      {/* Header con filtros */}
      <div className="bg-white p-6 rounded-lg shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <svg className="w-6 h-6 text-teal-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Obras Sociales Más Utilizadas
            </h2>
            <p className="text-sm text-gray-600">Ranking de obras sociales con mayor cantidad de pacientes</p>
          </div>
          <span className="text-sm text-gray-500 capitalize">{period.replace(/(\d+)/, '$1 ')}</span>
        </div>

        {/* Filtros por obra social */}
        <div className="flex gap-2 flex-wrap">
          {obrasSocialesDisponibles.map((os) => (
            <button
              key={os}
              onClick={() => setObraSocialFilter(os)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${obraSocialFilter === os
                  ? 'bg-teal-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              {os}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs principales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard
          title="Total de Pacientes"
          value={totalPacientes.toString()}
          subtitle={obraSocialFilter !== 'Todas' ? `en ${obraSocialFilter}` : 'todas las obras sociales'}
          icon={
            <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          }
          iconBgColor="bg-blue-50"
        />

        <MetricCard
          title="Obra Social Principal"
          value={formatearNombreObraSocial(obraSocialPrincipal?.nombre_obra_social || 'N/A')}
          subtitle={obraSocialPrincipal ? `${obraSocialPrincipal.pacientes_periodo} pacientes` : '0 pacientes'}
          icon={
            <svg className="w-6 h-6 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          }
          iconBgColor="bg-teal-50"
        />

        <MetricCard
          title="Obras Sociales Activas"
          value={estadisticasGenerales.obras_sociales_activas.toString()}
          subtitle={`${estadisticasGenerales.porcentaje_cobertura}% cobertura`}
          icon={
            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          }
          iconBgColor="bg-green-50"
        />
      </div>

      {/* Gráficos principales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Distribución por Obra Social (Pie Chart) */}
        <div className="bg-white p-6 rounded-lg shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Distribución por Obra Social</h3>
          <p className="text-sm text-gray-500 mb-4">Porcentaje de pacientes por cobertura</p>

          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={dataPieChart}
                cx="50%"
                cy="50%"
                outerRadius={100}
                dataKey="value"
                label={({ name, porcentaje }) => `${name} ${porcentaje}%`}
                labelLine={false}
              >
                {dataPieChart.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, name) => [`${value} pacientes`, 'Total']}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Cantidad de Pacientes (Bar Chart Horizontal) */}
        <div className="bg-white p-6 rounded-lg shadow-sm ">
          <h3 className="text-lg font-semibold text-gray-900 mb-1">Cantidad de Pacientes</h3>
          <p className="text-sm text-gray-500 mb-4">Comparación entre obras sociales</p>

          <ResponsiveContainer width="100%" height={Math.max(260, 60 + dataBarrasHorizontales.length * 36)}>
            <BarChart
              data={dataBarrasHorizontales}
              layout="vertical"                                    // ← barras horizontales
              margin={{ top: 16, right: 24, left: 110, bottom: 8 }}
              barSize={22}                                         // ← tamaño consistente
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                type="number"
                allowDecimals={false}
                // ← asegura un mínimo para que no quede “pegado” a 0 cuando hay valores chicos
                domain={[0, (dataMax: number) => Math.max(5, dataMax)]}
              />
              <YAxis dataKey="nombre" type="category" width={100} />
              <Tooltip
                formatter={(v: any) => [`${v} pacientes`, 'Total']}
                cursor={{ fill: 'rgba(0,0,0,0.03)' }}
              />
              <Bar
                dataKey="pacientes"
                fill="#000000"
                radius={[0, 6, 6, 0]}
                label={{
                  position: 'right',
                  content: (props) => {
                    const { value, x, y } = props as {
                      value?: number | string;
                      x?: number | string;
                      y?: number | string;
                    };

                    const xNum = typeof x === 'number' ? x : Number(x ?? 0);
                    const yNum = typeof y === 'number' ? y : Number(y ?? 0);
                    const val = typeof value === 'number' ? value : Number(value ?? 0);

                    return (
                      <text
                        x={xNum + 5}
                        y={yNum + 12}
                        fill="#111827"
                        fontSize={12}
                        textAnchor="start"
                      >
                        {val}
                      </text>
                    );
                  },
                }}
              />

            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Ranking Detallado */}
      <div className="bg-white p-6 rounded-lg shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Ranking Detallado</h3>

        <div className="space-y-4">
          {obrasSocialesFiltradas.map((os, index) => (
            <div key={os.id_os} className="flex items-center justify-between p-4 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors">
              <div className="flex items-center space-x-4">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 text-sm font-bold text-gray-700">
                  {index + 1}
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">{os.nombre}</h4>
                  <p className="text-sm text-gray-500">
                    {os.porcentaje_participacion}% del total
                    {os.cantidad_turnos > 0 && (
                      <span className="ml-2">• {os.cantidad_turnos} turnos</span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div className="text-right">
                  <p className="text-lg font-bold text-gray-900">{os.cantidad_pacientes}</p>
                  <p className="text-xs text-gray-500">{os.porcentaje_participacion}%</p>
                  {os.tasa_completacion > 0 && (
                    <p className="text-xs text-green-600">{os.tasa_completacion}% éxito</p>
                  )}
                </div>

                {/* Barra de progreso */}
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div
                    className="h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${os.porcentaje_participacion}%`,
                      backgroundColor: getColorForObraSocial(os.nombre, index)
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {obrasSocialesFiltradas.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500">No hay obras sociales en el filtro seleccionado</p>
          </div>
        )}
      </div>

      {/* Información adicional si hay datos de turnos */}
      {data.obrasSociales?.turnosPorObraSocial && data.obrasSociales.turnosPorObraSocial.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Actividad por Obra Social ({period.replace(/(\d+)/, '$1 ')})</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.obrasSociales.turnosPorObraSocial.slice(0, 6).map((turno, index) => (
              <div key={index} className="p-4 border border-gray-100 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">
                  {formatearNombreObraSocial(turno.nombre_obra_social)}
                </h4>
                <div className="space-y-1 text-sm text-gray-600">
                  <p>Turnos: <span className="font-medium">{turno.cantidad_turnos}</span></p>
                  <p>Pacientes únicos: <span className="font-medium">{turno.pacientes_unicos}</span></p>
                  <p>Tasa completación: <span className="font-medium text-green-600">{turno.tasa_completacion}%</span></p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}