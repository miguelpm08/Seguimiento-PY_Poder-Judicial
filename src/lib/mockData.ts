import { SedeItem } from '../types/sede';
import realSedesData from '../data/sedesReal745.json';

export const INITIAL_SEDES: SedeItem[] = realSedesData as SedeItem[];

// Extraer departamentos únicos ordenados
const rawDepts = Array.from(new Set(INITIAL_SEDES.map(s => s.departamento).filter(Boolean)));
rawDepts.sort((a, b) => a.localeCompare(b));

export const DEPARTAMENTOS_PERU: string[] = [
  "Todos",
  ...rawDepts
];
