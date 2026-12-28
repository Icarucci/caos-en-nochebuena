// Cada ejemplar tiene una sola representación 3D. Durante una salida,
// tránsito tiene prioridad sobre la mano o el equipo, aunque una instantánea
// todavía incluya la carta allí. No cambia la mano confirmada por Java.
export function separarCartasEscena(cartas, equipo, cartasEnTransito) {
  const transito = new Map(Object.values(cartasEnTransito).map(carta => [carta.id, carta]));
  const mano = new Map();
  for (const carta of cartas) {
    if (!transito.has(carta.id) && carta.id !== equipo?.id) mano.set(carta.id, carta);
  }
  return {
    mano: [...mano.values()],
    equipo: equipo && !transito.has(equipo.id) ? equipo : null,
    transito: [...transito.values()],
  };
}
