package com.icarucci.caosennochebuena.modelo.efecto;

public final class EfectoTeGuardeUnPlato implements EfectoCarta {

    @Override
    public void aplicar(
            ContextoEfectoCarta contexto,
            String jugador,
            String objetivo) {

        // Partida ya validó y descartó las dos cartas:
        // esta acción y una comida individual.
        contexto.registrarEvento(
                jugador,
                "usa ¡Te guardé un plato! para ayudar a",
                objetivo);

        // La curación se aplica al destinatario, no a quien jugó las cartas.
        // El contexto respeta el máximo de vidas del rol.
        contexto.recuperarVidas(objetivo, 1);
    }
}