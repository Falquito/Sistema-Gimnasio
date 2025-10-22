// src/components/dashboard/PeriodSelector.tsx
import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, CalendarDays } from "lucide-react";
import { validateDateRange } from "../../services/dashboard.services";

export type Period = "6semanas" | "6meses" | "1año";

interface Props {
  period: Period;
  onPeriodChange: (period: Period) => void;
  onCustomRangeChange?: (desde: string, hasta: string) => void;
}

const periods: { value: Period; label: string }[] = [
  { value: "6semanas", label: "Últimas 6 semanas" },
  { value: "6meses", label: "Últimos 6 meses" },
  { value: "1año", label: "Último año" },
];

export function PeriodSelector({ period, onPeriodChange, onCustomRangeChange }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const currentLabel =
    periods.find((p) => p.value === period)?.label ||
    (showCustom ? "Rango personalizado" : "Últimas 6 semanas");

  // Cerrar dropdown al hacer click fuera
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current && 
        !dropdownRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setShowCustom(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isOpen]);

  const handleApply = () => {
    const validation = validateDateRange(fechaDesde, fechaHasta);
    if (!validation.isValid) {
      alert(validation.error);
      return;
    }
    setShowCustom(false);
    setIsOpen(false);
    onCustomRangeChange?.(fechaDesde, fechaHasta);
  };

  const handleCustomToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowCustom(!showCustom);
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'desde' | 'hasta') => {
    e.stopPropagation();
    if (type === 'desde') {
      setFechaDesde(e.target.value);
    } else {
      setFechaHasta(e.target.value);
    }
  };

  return (
    <div className="relative">
      {/* Botón principal */}
      <button
        ref={buttonRef}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
      >
        <CalendarDays className="w-4 h-4 text-gray-500" />
        <span className="text-sm font-medium text-gray-700">{currentLabel}</span>
        <ChevronDown
          className={`w-4 h-4 text-gray-500 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Dropdown mejorado */}
      {isOpen && (
        <div 
          ref={dropdownRef}
          className="absolute right-0 mt-2 w-72 bg-white border border-gray-200 rounded-lg shadow-xl z-50"
          style={{ zIndex: 9999 }}
        >
          {/* Opciones estándar */}
          <div className="py-1">
            {periods.map((p) => (
              <button
                key={p.value}
                onClick={() => {
                  onPeriodChange(p.value);
                  setShowCustom(false);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-4 py-3 text-sm hover:bg-gray-50 transition-colors ${
                  period === p.value ? "bg-blue-50 text-blue-600 font-medium" : "text-gray-700"
                }`}
              >
                {p.label}
              </button>
            ))}

            {/* Opción personalizada */}
            <button
              onClick={handleCustomToggle}
              className={`w-full text-left px-4 py-3 text-sm border-t border-gray-100 hover:bg-gray-50 transition-colors ${
                showCustom ? "bg-blue-50 text-blue-600 font-medium" : "text-gray-700"
              }`}
            >
              <div className="flex items-center justify-between">
                <span>Rango personalizado</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    showCustom ? "rotate-180" : ""
                  }`}
                />
              </div>
            </button>
          </div>

          {/* Campos de fecha mejorados */}
          {showCustom && (
            <div className="p-4 border-t border-gray-100 bg-gray-50">
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Fecha desde
                  </label>
                  <input
                    type="date"
                    value={fechaDesde}
                    onChange={(e) => handleDateChange(e, 'desde')}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Seleccionar fecha"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Fecha hasta
                  </label>
                  <input
                    type="date"
                    value={fechaHasta}
                    onChange={(e) => handleDateChange(e, 'hasta')}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Seleccionar fecha"
                  />
                </div>
                
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowCustom(false);
                      setFechaDesde('');
                      setFechaHasta('');
                    }}
                    className="flex-1 bg-gray-200 text-gray-700 text-sm py-2 px-3 rounded-md hover:bg-gray-300 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleApply();
                    }}
                    disabled={!fechaDesde || !fechaHasta}
                    className="flex-1 bg-blue-600 text-white text-sm py-2 px-3 rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                  >
                    Aplicar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}