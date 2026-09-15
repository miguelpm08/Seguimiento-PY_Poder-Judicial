'use client';

import React from 'react';
import { SedeItem } from '../types/sede';
import { Building, CalendarCheck, Clock, CheckCircle2 } from 'lucide-react';

interface KPICardsProps {
  sedes: SedeItem[];
}

export default function KPICards({ sedes }: KPICardsProps) {
  const totalSedes = sedes.length;
  const programadas = sedes.filter(s => s.estadoProgramacion === 'Programada' || s.estadoProgramacion === 'En Ejecución').length;
  const pendientes = sedes.filter(s => s.estadoProgramacion === 'Pendiente').length;
  const atendidas = sedes.filter(s => s.estadoProgramacion === 'Atendida').length;

  const cards = [
    {
      label: "Total de Sedes",
      value: totalSedes,
      subtitle: "Registradas a nivel nacional",
      icon: Building,
      color: "from-blue-500/20 to-blue-600/5",
      border: "border-blue-500/30",
      text: "text-blue-400",
      badge: "Base de Datos",
    },
    {
      label: "Sedes Programadas",
      value: programadas,
      subtitle: "Con fecha y técnico asignado",
      icon: CalendarCheck,
      color: "from-amber-500/20 to-amber-600/5",
      border: "border-amber-500/30",
      text: "text-amber-400",
      badge: `${totalSedes > 0 ? Math.round((programadas / totalSedes) * 100) : 0}% del total`,
    },
    {
      label: "Pendientes por Programar",
      value: pendientes,
      subtitle: "Requieren asignación de fecha",
      icon: Clock,
      color: "from-rose-500/20 to-rose-600/5",
      border: "border-rose-500/30",
      text: "text-rose-400",
      badge: "Prioridad",
    },
    {
      label: "Sedes Atendidas",
      value: atendidas,
      subtitle: "Inspecciones o visitas culminadas",
      icon: CheckCircle2,
      color: "from-emerald-500/20 to-emerald-600/5",
      border: "border-emerald-500/30",
      text: "text-emerald-400",
      badge: "Completadas",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className={`p-5 rounded-2xl bg-gradient-to-br ${card.color} bg-slate-900/60 border ${card.border} backdrop-blur-sm shadow-lg flex flex-col justify-between transition-all hover:scale-[1.01]`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                {card.label}
              </span>
              <div className={`p-2 rounded-xl bg-slate-800/80 ${card.text}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>

            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-white tracking-tight">
                  {card.value}
                </span>
                <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold bg-slate-800 ${card.text} border border-slate-700`}>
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
