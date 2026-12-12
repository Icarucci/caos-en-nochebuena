package com.icarucci.caosennochebuena.modelo.habilidad;

import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

public final class HabilidadTurboman
        implements HabilidadDeRoboInicial {

    @Override
    public void aplicar(ContextoHabilidad contexto, String jugador) {
        contexto.registrarEvento(
                jugador,
                "activa Turboman.",
                null);

        // La primera carta se obtiene del mazo habitual.
        contexto.robarCartas(jugador, 1);

        // El jugador no elige a quién robar.
        // Solo participan otros jugadores activos con cartas en la mano.
        List<String> candidatos = contexto.getParticipantesActivos()
                .stream()
                .filter(otro -> !otro.equals(jugador))
                .filter(otro -> contexto.getCantidadCartasDe(otro) > 0)
                .toList();

        if (candidatos.isEmpty()) {
            contexto.registrarEvento(
                    jugador,
                    "no encuentra otro jugador con cartas y roba "
                            + "su segunda carta del mazo.",
                    null);

            contexto.robarCartas(jugador, 1);
            return;
        }

        int posicion = ThreadLocalRandom.current()
                .nextInt(candidatos.size());

        String objetivo = candidatos.get(posicion);

        if (contexto.robarCartaAlAzar(jugador, objetivo)) {
            contexto.registrarEvento(
                    jugador,
                    "roba una carta al azar de la mano de",
                    objetivo);
        }
    }
}