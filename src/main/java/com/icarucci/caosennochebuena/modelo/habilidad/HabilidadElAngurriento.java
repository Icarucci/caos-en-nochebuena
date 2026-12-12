package com.icarucci.caosennochebuena.modelo.habilidad;

public final class HabilidadElAngurriento
        implements HabilidadAlUsarComida {

    @Override
    public void aplicar(
            ContextoHabilidad contexto,
            String jugador,
            int vidasRecuperadas) {

        // Una comida sin curación efectiva no consume el beneficio.
        if (vidasRecuperadas <= 0) {
            return;
        }


        contexto.registrarEvento(
                jugador,
                "activa El angurriento y roba una carta "
                        + "después de usar una comida.",
                null);

        contexto.robarCartas(jugador, 1);
    }
}