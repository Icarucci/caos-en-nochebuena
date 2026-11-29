package com.icarucci.caosennochebuena.modelo.efecto;

// Comportamiento que se ejecuta sobre un recorrido de participantes.
public interface EfectoRecorrido {

    public enum ResultadoPaso {
        COMPLETADO,
        ESPERANDO_RESPUESTA
    }

    public enum MotivoFinalizacion {
        COMPLETADO,
        INICIADOR_ELIMINADO,
        INICIADOR_ABANDONO,
        PARTIDA_TERMINADA,
        INTERRUMPIDO_POR_EFECTO
    }

    // Un paso automático puede completarse inmediatamente.
    // Un ataque o una elección deberá esperar su resolución.
    ResultadoPaso ejecutarPaso(
            ContextoEfectoCarta contexto,
            String iniciador,
            String participante);

    // Cada efecto registra su finalización o interrupción.
    void finalizar(
            ContextoEfectoCarta contexto,
            String iniciador,
            MotivoFinalizacion motivo);

    // Cada efecto decide si su recorrido pausa el turno.
    // Por defecto, el reloj continúa.
    default boolean pausaTurno() {
        return false;
    }
}