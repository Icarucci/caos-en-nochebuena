package com.icarucci.caosennochebuena.modelo.efecto;

public final class EfectoEsquivar implements EfectoCarta {

    @Override
    public void aplicar(
            ContextoEfectoCarta contexto,
            String jugador,
            String objetivo) {

        // Registramos el bloqueo antes de cerrar.
        // Cerrar puede iniciar inmediatamente el siguiente ataque.
        contexto.registrarEvento(
                jugador,
                "usa Esquivar y bloquea la bola.",
                null);

        contexto.cerrarAtaque();
    }
}