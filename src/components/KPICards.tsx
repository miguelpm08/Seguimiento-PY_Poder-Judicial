'use client';

import React from 'react';
import { SedeItem } from '../types/sede';
import { Building, CalendarCheck, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';

interface KPICardsProps {
  sedes: SedeItem[];
}

export default function KPICards({ sedes }: KPICardsProps) {
  const totalSedes = sedes.length;
  const migradas = sedes.filter(s => s.estado === 'Migrado').length;
  const programadas = sedes.filter(s => s.estado === 'Programado' || s.estado === 'Validado').length;
  const pendientes = sedes.filter(s => s.estado === 'Pendiente').length;
  const observadas = sedes.filter(s => s.estado === 'Observado').length;

  const cards = [
    {
      label: "Total de Sedes",
      value: totalSedes,
      subtitle: "Registradas a nivel nacional",
      icon: Building,
      color: "text-slate-700",
      badge: "Base de Datos",
    },
    {
      label: "Sedes Migradas",
      value: migradas,
      subtitle: "En producción con ON Empresas",
      icon: CheckCircle2,
      color: "text-emerald-700",
      badge: `${totalSedes > 0 ? Math.round((migradas / totalSedes) * 100) : 0}%`,
    },
    {
      label: "En Proceso",
      value: programadas,
      subtitle: "Programadas o en validación",
      icon: CalendarCheck,
      color: "text-blue-700",
      badge: "Activas",
    },
    {
      label: "Observadas",
      value: observadas,
      subtitle: "Con incidentes o alertas",
      icon: AlertTriangle,
      color: "text-red-700",
      badge: "Prioridad",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className={`p-4 rounded-md bg-white border border-slate-200 shadow-none flex flex-col justify-between ${card.color}`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {card.label}
              </span>
              <div className="p-1.5 rounded-md border border-slate-200 bg-slate-50">
                <Icon className="w-5 h-5" />
              </div>
            </div>

            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-slate-900 tracking-tight tabular-nums">
                  {card.value}
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-sm font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  {card.badge}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1.5">{card.subtitle}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
