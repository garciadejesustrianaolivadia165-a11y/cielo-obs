const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const dos = (n: number) => String(n).padStart(2, '0');

export function fechaCorta(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
}

export function hora(iso: string): string {
  const d = new Date(iso);
  let h = d.getHours();
  const ampm = h >= 12 ? 'p. m.' : 'a. m.';
  h = h % 12 || 12;
  return `${h}:${dos(d.getMinutes())} ${ampm}`;
}

export function fechaHora(iso: string): string {
  return `${fechaCorta(iso)} · ${hora(iso)}`;
}

export function duracion(seg: number | null): string {
  if (seg == null) return '—';
  if (seg < 60) return `${seg} s`;
  const m = Math.floor(seg / 60);
  const s = seg % 60;
  return s ? `${m} min ${s} s` : `${m} min`;
}

export function mmss(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  return `${dos(Math.floor(s / 60))}:${dos(s % 60)}`;
}

export function coord(lat: number, lng: number): string {
  const la = `${Math.abs(lat).toFixed(5)}° ${lat >= 0 ? 'N' : 'S'}`;
  const lo = `${Math.abs(lng).toFixed(5)}° ${lng >= 0 ? 'E' : 'O'}`;
  return `${la}, ${lo}`;
}
