package com.icarucci.caosennochebuena.modelo.habilidad;

import java.util.List;

import com.icarucci.caosennochebuena.modelo.Carta;
import com.icarucci.caosennochebuena.modelo.ResultadoBolaDeNieve;

public final class HabilidadElMeanMachine
        implements HabilidadActivable {

    @Override
    public boolean puedeUsarse(
            ContextoHabilidad contexto,
            String jugador) {

        return contexto.getEquipoDe(jugador) != null;
    }

    @Override
    public boolean requiereObjetivo() {
        return true;
    }

    @Override
    public List<String> getObjetivosDisponibles(
            ContextoHabilidad contexto,
            String jugador) {

        return contexto.getParticipantesActivos().stream()
                .filter(otro -> !otro.equals(jugador))
                .toList();
    }

    @Override
    public void aplicar(
            ContextoHabilidad contexto,
            String jugador,
            String objetivo) {

        // Partida ya comprobó el equipo, el objetivo y el uso disponible.
        Carta equipo = contexto.getEquipoDe(jugador);

        contexto.registrarEvento(
                jugador,
                "activa El Mean Machine y lanza su equipo "
                        + equipo.tipo().getNombre() + " contra",
                objetivo);

        // No consume una carta de Bola de nieve.
        // El equipo permanece colocado durante la resolución.
        contexto.abrirAtaqueDeHabilidad(
                jugador, objetivo, equipo);
    }

    @Override
    public void finalizarAtaque(
            ContextoHabilidad contexto,
            String jugador,
            Carta recursoComprometido,
            ResultadoBolaDeNieve resultado) {

        // Se paga el equipo aunque la bola haya sido bloqueada o cancelada.
        // Puede haber salido antes por eliminación o por su propio efecto.
        if (recursoComprometido != null) {
            contexto.descartarEquipoSiCoincide(
                    jugador,
                    recursoComprometido.identificador());
        }
    }
}