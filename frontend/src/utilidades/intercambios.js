// Intercambiar no exige cartas ni equipo en la mano del otro jugador.
// La lista de Java decide qué ejemplar propio puede elegir cada destinatario.
export function objetivosIntercambio(mesa, cartaId, nombrePropio, ahora = Date.now()) {
  const carta = mesa.mano.find(c => c.id === cartaId);
  if (carta?.tipo !== "INTERCAMBIO_DE_REGALOS"
      || mesa.turno?.nombre !== nombrePropio || mesa.turno.pausado
      || (mesa.turno.venceEn != null && mesa.turno.venceEn <= ahora)
      || mesa.ataque || mesa.eleccion || mesa.resultado
      || !(mesa.vidas[nombrePropio] > 0) || mesa.eliminados.includes(nombrePropio)) return [];
  return [...new Set(mesa.intercambios[cartaId] ?? [])].filter(nombre =>
    nombre !== nombrePropio && mesa.vidas[nombre] > 0 && !mesa.eliminados.includes(nombre));
}

export function comandoIntercambio(mesa, cartaId, objetivo, nombrePropio, ahora = Date.now()) {
  if (!objetivosIntercambio(mesa, cartaId, nombrePropio, ahora).includes(objetivo)) return null;
  return `usar-intercambio-de-regalos:${cartaId}\n${objetivo}`;
}
