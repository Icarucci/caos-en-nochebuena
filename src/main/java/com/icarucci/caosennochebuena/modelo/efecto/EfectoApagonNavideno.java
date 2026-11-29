package com.icarucci.caosennochebuena.modelo.efecto;

public final class EfectoApagonNavideno implements EfectoCarta {

    @Override
    public void aplicar(
            ContextoEfectoCarta contexto,
            String jugador,
            String objetivo) {

        // No usamos jugador como autor del evento público.
        contexto.registrarEvento(
                null,
                "¡Apagón navideño! Se cancela el ataque "
                        + "y termina el turno actual.",
                null);

        // Primero detenemos el recorrido para impedir nuevos ataques.
        // Si no existe uno, la operación no modifica nada.
        contexto.interrumpirRecorrido();

        // Cancela una bola normal o cualquier ataque que siga pendiente.
        // No activa Doble entrega ni aplica daño.
        contexto.cancelarAtaque();

        // Respetamos el máximo de mano antes de pasar al siguiente turno.
        contexto.finalizarTurnoConDescarteAleatorio();
    }
}