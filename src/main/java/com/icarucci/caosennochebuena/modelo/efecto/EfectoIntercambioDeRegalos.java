package com.icarucci.caosennochebuena.modelo.efecto;

public final class EfectoIntercambioDeRegalos implements EfectoCarta {

    @Override
    public void aplicar(
            ContextoEfectoCarta contexto,
            String jugador,
            String objetivo) {

        // Partida ya descartó la carta jugada.
        // Intercambiamos únicamente las manos restantes.
        contexto.registrarEvento(
                jugador,
                "usa Intercambio de regalos con",
                objetivo);

        contexto.intercambiarManos(jugador, objetivo);
    }
}