package com.icarucci.caosennochebuena.modelo.habilidad;

// Define el beneficio inicial de Sarah Kohinoor.
// Partida será responsable de aplicarlo una sola vez.
public final class HabilidadSarahKohinoor
        implements HabilidadDePreparacion {

    @Override
    public void aplicar(ContextoHabilidad contexto, String jugador) {
        contexto.aumentarVidasIniciales(jugador, 1);
    }
}