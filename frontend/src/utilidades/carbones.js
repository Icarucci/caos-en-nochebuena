// Solo elegimos al destinatario: Java sortea la carta de su mano.
// Nunca necesitamos conocer los identificadores de las cartas ajenas.
export function objetivosCarbon(mesa, cartaId, nombrePropio, ahora = Date.now()) {
  const carta = mesa.mano.find(c => c.id === cartaId);
  if (carta?.tipo !== "CARBON"
      || mesa.turno?.nombre !== nombrePropio || mesa.turno.pausado
      || (mesa.turno.venceEn != null && mesa.turno.venceEn <= ahora)
      || mesa.ataque || mesa.eleccion || mesa.resultado
      || !(mesa.vidas[nombrePropio] > 0) || mesa.eliminados.includes(nombrePropio)) return [];
  return [...new Set(mesa.carbones[cartaId] ?? [])].filter(nombre =>
    nombre !== nombrePropio && mesa.cantidades[nombre] > 0
      && mesa.vidas[nombre] > 0 && !mesa.eliminados.includes(nombre));
}

export function comandoCarbon(mesa, cartaId, objetivo, nombrePropio, ahora = Date.now()) {
  if (!objetivosCarbon(mesa, cartaId, nombrePropio, ahora).includes(objetivo)) return null;
  return `usar-carbon:${cartaId}\n${objetivo}`;
}
