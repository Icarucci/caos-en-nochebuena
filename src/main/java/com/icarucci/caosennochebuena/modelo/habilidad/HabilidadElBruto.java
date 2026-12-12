package com.icarucci.caosennochebuena.modelo.habilidad;

public final class HabilidadElBruto
        implements HabilidadAlCausarDanio {

    @Override
    public void aplicar(
            ContextoHabilidad contexto,
            String jugador,
            String objetivo,
            int danioAplicado) {

        if (danioAplicado <= 0) {
            return;
        }

        // El daño consume la activación disponible del turno.
        if (!contexto.registrarUsoUnicoEnTurno(jugador)) {
            return;
        }

        // Sin cartas en la mano, el objetivo solo recibe el daño.
        if (contexto.getCantidadCartasDe(objetivo) == 0) {
            return;
        }

        contexto.registrarEvento(
                jugador,
                "activa El bruto contra",
                objetivo);

        // Partida selecciona y descarta sin revelar la carta.
        contexto.descartarCartaAlAzar(objetivo);
    }
}