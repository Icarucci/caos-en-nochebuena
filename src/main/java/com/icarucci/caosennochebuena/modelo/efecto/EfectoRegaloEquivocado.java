package com.icarucci.caosennochebuena.modelo.efecto;

public final class EfectoRegaloEquivocado implements EfectoCarta {

    @Override
    public void aplicar(
            ContextoEfectoCarta contexto,
            String jugador,
            String objetivo) {

        // Partida ya retiró y descartó Regalo equivocado.
        // Contamos únicamente las cartas restantes de la mano.
        int cantidad = contexto.getCantidadCartasDe(jugador);

        contexto.registrarEvento(
                jugador,
                "usa Regalo equivocado para renovar "
                        + cantidad + " carta(s) de su mano.",
                null);

        // Primero se descarta toda la mano y después se roba.
        // El equipo colocado no se modifica.
        contexto.descartarMano(jugador);
        contexto.robarCartas(jugador, cantidad);
    }
}