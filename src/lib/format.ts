// Formato de montos MRC (Cargo Mensual Recurrente) en Soles. Sin monto registrado en Supabase se muestra "—".
export function formatMRC(amount?: number | null): string {
  if (amount === undefined || amount === null || Number.isNaN(amount)) return '—';
  return 'S/ ' + amount.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
