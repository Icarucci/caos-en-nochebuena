// El vencimiento es una fecha absoluta en milisegundos, no un contador acumulado.
export function segundosHastaVencimiento(venceEn, ahora) {
  if (!Number.isFinite(venceEn) || !Number.isFinite(ahora)) return null;
  return Math.max(0, Math.ceil((venceEn - ahora) / 1000));
}

export function formatearTiempoTurno(segundos) {
  if (!Number.isFinite(segundos)) return "--:--";
  const total = Math.max(0, Math.floor(segundos));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function estadoTiempoTurno(segundos) {
  if (segundos == null) return "sin-turno";
  if (segundos === 0) return "agotado";
  if (segundos <= 10) return "urgente";
  if (segundos <= 30) return "aviso";
  return "normal";
}
