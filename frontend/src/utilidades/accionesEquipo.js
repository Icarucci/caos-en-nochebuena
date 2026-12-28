const tiposContraEquipo = new Set(["GRINCH", "EN_TARLIPES"]);

// Los permisos vienen de Java. Los cruzamos con el estado visible actual
// para retirar un objetivo si perdió su equipo, salió de juego o cambió el turno.
export function objetivosContraEquipo(mesa, cartaId, nombrePropio, ahora = Date.now()) {
  const carta = mesa.mano.find(c => c.id === cartaId);
  if (!carta || !tiposContraEquipo.has(carta.tipo)
      || mesa.turno?.nombre !== nombrePropio || mesa.turno.pausado
      || (mesa.turno.venceEn != null && mesa.turno.venceEn <= ahora)
      || mesa.ataque || mesa.eleccion || mesa.resultado
      || !(mesa.vidas[nombrePropio] > 0) || mesa.eliminados.includes(nombrePropio)) return [];
  return [...new Set(mesa.accionesEquipo[cartaId] ?? [])].filter(nombre =>
    nombre !== nombrePropio && mesa.equipos[nombre]
    && mesa.vidas[nombre] > 0 && !mesa.eliminados.includes(nombre));
}

export function comandoContraEquipo(mesa, cartaId, objetivo, nombrePropio, ahora = Date.now()) {
  if (!objetivosContraEquipo(mesa, cartaId, nombrePropio, ahora).includes(objetivo)) return null;
  return `usar-carta-contra-equipo:${cartaId}\n${objetivo}`;
}
