// src/components/dashboard/Dashboard.tsx
import React, { useEffect, useState } from "react";
import { getDashboardStats, type EstadisticasResponse } from "../../services/dashboard.services";
import { KPICards } from "./KPICards";
import { TabNavigation } from "./TabNavigation";
import { PeriodSelector } from "./PeriodSelector"
import { TurnosTab } from "./tabs/TurnosTab";
import { PacientesTab } from "./tabs/PacientesTab";
import { HorariosTab } from "./tabs/HorariosTab";
import { EspecialidadesTab } from "./tabs/EspecialidadesTab";
import { ProfesionalesTab } from "./tabs/ProfesionalesTab";
import { ObrasSocialesTab } from "./tabs/ObrasSocialesTab";
import {CapacidadVsUsoTab} from "./tabs/CapacidadVsUsoTab"
import { DiagnosticosTab } from "./tabs/DiagnosticosTab";

type Tab = "turnos" | "pacientes" | "horarios" | "especialidades" | "profesionales" | "obra"|"capascidadUso" |"diagnosticos"; 
export type Period = "6semanas" | "6meses" | "1año";

export default function Dashboard() {
  const [data, setData] = useState<EstadisticasResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("turnos");
  const [period, setPeriod] = useState<Period>("6meses");
  const [fechaDesde, setFechaDesde] = useState<string | undefined>();
const [fechaHasta, setFechaHasta] = useState<string | undefined>();

  useEffect(() => {
  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await getDashboardStats(period, fechaDesde, fechaHasta);
      setData(result);
    } catch (err) {
      console.error("Error cargando estadísticas:", err);
      setError("Error al cargar las estadísticas del dashboard");
    } finally {
      setLoading(false);
    }
  };

  
  loadData();
}, [period, fechaDesde, fechaHasta]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-xl mb-4">⚠️ Error</div>
          <p className="text-gray-600">{error || "No se pudieron cargar los datos"}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 ">
      {/* Header */}
      <div className="bg-white shadow-sm rounded-xl">
        <div className="flex justify-between items-center p-6">
          <h1 className="text-2xl font-bold text-gray-900">Dashboard Clínica</h1>
          <PeriodSelector
  period={period}
  onPeriodChange={(p) => {
    setPeriod(p);
    setFechaDesde(undefined);
    setFechaHasta(undefined);
  }}
  onCustomRangeChange={(desde, hasta) => {
    setFechaDesde(desde);
    setFechaHasta(hasta);
  }}
/>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* KPIs principales */}
        <KPICards data={data} />

        {/* Navegación por pestañas */}
        <TabNavigation activeTab={activeTab} onTabChange={setActiveTab} />

        {/* Contenido según pestaña activa */}
        <div className="mt-6">
          {activeTab === "turnos" && <TurnosTab data={data} />}
          {activeTab === "pacientes" && <PacientesTab data={data} />}
          {activeTab === "horarios" && <HorariosTab data={data} />}
          {activeTab === "especialidades" && <EspecialidadesTab data={data} />}
          {activeTab === "profesionales" && <ProfesionalesTab data={data} period={period} />}
          {activeTab === "obra" && <ObrasSocialesTab data={data} period={period} />} 
          {activeTab === "capascidadUso" && <CapacidadVsUsoTab data={data} period={period} />} 
          {activeTab === "diagnosticos" && <DiagnosticosTab data={data} period={period} />} 
         
        </div>
      </div>
    </div>
  );
}