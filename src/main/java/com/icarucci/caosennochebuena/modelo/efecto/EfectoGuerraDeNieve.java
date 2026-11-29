package com.icarucci.caosennochebuena.modelo.efecto;

import java.util.List;

import com.icarucci.caosennochebuena.modelo.RecorridoPendiente;

public final class EfectoGuerraDeNieve
        implements EfectoCarta, EfectoRecorrido {

    @Override
    public void aplicar(
            ContextoEfectoCarta contexto,
            String jugador,
            String objetivo) {

        // La acción ya fue validada y descartada por Partida.
        contexto.registrarEvento(
                jugador,
                "inicia una Guerra de nieve.",
                null);

        // El recorrido comienza por el siguiente jugador de la ronda.
        List<String> participantes =
                contexto.getOtrosParticipantesEnOrden(jugador);

        contexto.iniciarRecorrido(
                new RecorridoPendiente(jugador, participantes, 0),
                this);
    }

    @Override
    public boolean pausaTurno() {
        // Conservamos el tiempo restante durante toda la guerra.
        return true;
    }

    @Override
    public ResultadoPaso ejecutarPaso(
            ContextoEfectoCarta contexto,
            String iniciador,
            String participante) {

        // Alguien pudo abandonar o eliminarse desde que se armó el orden.
        // Saltamos ese paso sin abrir un ataque.
        if (!contexto.getParticipantesActivos().contains(participante)) {
            return ResultadoPaso.COMPLETADO;
        }

        contexto.registrarEvento(
                iniciador,
                "lanza una bola de Guerra de nieve contra",
                participante);

        // Genera el ataque sin consumir una carta de Bola de nieve
        // ni incrementar los lanzamientos normales del turno.
        contexto.abrirAtaque(iniciador, participante);

        // Las devoluciones pertenecen a este mismo paso.
        // No avanzamos hasta que termine toda su cadena.
        return ResultadoPaso.ESPERANDO_RESPUESTA;
    }

    @Override
    public void finalizar(
            ContextoEfectoCarta contexto,
            String iniciador,
            MotivoFinalizacion motivo) {

        String descripcion = switch (motivo) {
            case COMPLETADO ->
                    "completa la Guerra de nieve.";

            case INICIADOR_ELIMINADO ->
                    "fue eliminado en batalla. La guerra de nieve terminó.";

            case INICIADOR_ABANDONO ->
                    "abandonó la partida. La guerra de nieve terminó.";

            case PARTIDA_TERMINADA ->
                    "finaliza su Guerra de nieve porque la partida terminó.";
                    
            case INTERRUMPIDO_POR_EFECTO ->
                    "ve interrumpida su Guerra de nieve.";
        };

        contexto.registrarEvento(iniciador, descripcion, null);
    }
}