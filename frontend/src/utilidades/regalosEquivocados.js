// La acción renueva solo la mano: no elige rival ni modifica el equipo.
export function puedeUsarRegaloEquivocado(mesa, cartaId, nombrePropio, ahora = Date.now()) {
  const carta = mesa.mano.find(c => c.id === cartaId);
  return carta?.tipo === "REGALO_EQUIVOCADO" && mesa.mano.length >= 2
    && mesa.regalosEquivocados.includes(cartaId)
    && mesa.turno?.nombre === nombrePropio && !mesa.turno.pausado
    && (mesa.turno.venceEn == null || mesa.turno.venceEn > ahora)
    && !mesa.ataque && !mesa.eleccion && !mesa.resultado
    && mesa.vidas[nombrePropio] > 0 && !mesa.eliminados.includes(nombrePropio);
}

export function comandoRegaloEquivocado(mesa, cartaId, nombrePropio, ahora = Date.now()) {
  return puedeUsarRegaloEquivocado(mesa, cartaId, nombrePropio, ahora)
    ? `usar-regalo-equivocado:${cartaId}` : null;
}
