// La instantánea privada puede llegar antes de que el lote de robos esté
// disponible para animarse. Reservamos las cartas nuevas sin pintarlas todavía
// en la mano. El servidor sigue siendo la única fuente de cartas y cantidades.
export function esperasRenovacionMano(mesa, nombrePropio, jugadorId = "ignacio") {
  const salida = mesa.cartasDescartandose.find(e =>
    e.jugador === nombrePropio && e.renovacionMano);
  if (!salida) return [];
  return mesa.mano.map(carta => ({
    id: `esperar-renovacion-${salida.lote}-${carta.id}`,
    cartaId: carta.id, tipo: "ESPERAR_RENOVACION", enEspera: true,
    origen: { zona: "MAZO" },
    destino: { zona: "MANO", jugadorId },
    usarZonaOrigen: true,
  }));
}
