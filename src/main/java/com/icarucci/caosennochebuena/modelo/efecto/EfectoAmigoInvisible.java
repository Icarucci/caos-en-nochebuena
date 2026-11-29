package com.icarucci.caosennochebuena.modelo.efecto;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

import com.icarucci.caosennochebuena.modelo.Carta;
import com.icarucci.caosennochebuena.modelo.EleccionPendiente;

public final class EfectoAmigoInvisible
        implements EfectoCarta, EfectoEleccionPendiente {

    @Override
    public void aplicar(
            ContextoEfectoCarta contexto,
            String jugador,
            String objetivo) {

        contexto.registrarEvento(
                jugador,
                "usa Amigo invisible.",
                null);

        // Reservamos sin incorporar todavía las cartas a la mano.
        List<Carta> opciones = contexto.reservarCartasDelMazo(2);

        if (opciones.size() < 2) {
            // Con una sola carta disponible no hay regalo que elegir.
            for (Carta carta : opciones) {
                contexto.entregarCarta(jugador, carta);
            }

            return;
        }

        EleccionPendiente eleccion = new EleccionPendiente(
                UUID.randomUUID().toString(),
                jugador,
                EleccionPendiente.Tipo.AMIGO_INVISIBLE,
                EleccionPendiente.Etapa.ELEGIR_CARTA,
                opciones,
                List.of(),
                List.of(jugador),
                0);

        contexto.abrirEleccion(eleccion);

        contexto.registrarEvento(
                jugador,
                "está eligiendo su carta de Amigo invisible.",
                null);
    }

    @Override
    public boolean seleccionarCartas(
            ContextoEfectoCarta contexto,
            EleccionPendiente eleccion,
            List<String> identificadoresCartas) {

        // Amigo invisible exige exactamente una carta.
        // Otros efectos podrán admitir otra cantidad.
        if (eleccion.etapa() != EleccionPendiente.Etapa.ELEGIR_CARTA
                || identificadoresCartas == null
                || identificadoresCartas.size() != 1) {
            return false;
        }

        String seleccionada = identificadoresCartas.get(0);

        boolean pertenece = eleccion.cartasReservadas().stream()
                .anyMatch(carta ->
                        carta.identificador().equals(seleccionada));

        if (!pertenece) {
            return false;
        }

        EleccionPendiente actualizada = eleccion.conSeleccion(
                EleccionPendiente.Etapa.ELEGIR_DESTINATARIO,
                identificadoresCartas);

        contexto.actualizarEleccion(
                eleccion.identificador(), actualizada);

        // No publicamos qué carta eligió.
        contexto.registrarEvento(
                eleccion.iniciador(),
                "eligió su carta y está eligiendo el destinatario del regalo.",
                null);

        return true;
    }

    @Override
    public List<String> getDestinatariosDisponibles(
            ContextoEfectoCarta contexto,
            EleccionPendiente eleccion) {

        // Nunca se puede regalar a uno mismo.
        // El contexto excluye eliminados y abandonados.
        return contexto.getParticipantesActivos().stream()
                .filter(participante ->
                        !participante.equals(eleccion.iniciador()))
                .toList();
    }

    @Override
    public boolean seleccionarDestinatario(
            ContextoEfectoCarta contexto,
            EleccionPendiente eleccion,
            String destinatario) {

        if (eleccion.etapa()
                    != EleccionPendiente.Etapa.ELEGIR_DESTINATARIO
                || eleccion.identificadoresSeleccionados().size() != 1) {
            return false;
        }

        List<String> activos = contexto.getParticipantesActivos();

        // El regalo nunca puede dirigirse al propio iniciador,
        // a un eliminado o a alguien que abandonó.
        if (!activos.contains(eleccion.iniciador())
                || !activos.contains(destinatario)
                || eleccion.iniciador().equals(destinatario)) {
            return false;
        }

        entregarCartas(contexto, eleccion, destinatario);
        return true;
    }

    @Override
    public void resolverPorTiempo(
            ContextoEfectoCarta contexto,
            EleccionPendiente eleccion) {

        List<String> destinatarios = new ArrayList<>(
                contexto.getParticipantesActivos().stream()
                        .filter(participante ->
                                !participante.equals(eleccion.iniciador()))
                        .toList());

        // Partida debe cancelar la elección antes si su dueño abandona
        // o si la partida termina. Esto protege esa condición interna.
        if (!contexto.getParticipantesActivos().contains(eleccion.iniciador())
                || destinatarios.isEmpty()) {
            throw new IllegalStateException(
                    "La elección no tiene participantes válidos");
        }

        EleccionPendiente resuelta = eleccion;

        if (!eleccion.tieneSeleccion()) {
            // Solo sorteamos nuestra carta si todavía no la elegimos.
            List<Carta> opciones =
                    new ArrayList<>(eleccion.cartasReservadas());

            Collections.shuffle(opciones);

            resuelta = eleccion.conSeleccion(
                    EleccionPendiente.Etapa.ELEGIR_DESTINATARIO,
                    List.of(opciones.get(0).identificador()));

            contexto.actualizarEleccion(
                    eleccion.identificador(), resuelta);
        }

        // Conservamos cualquier elección previa del jugador.
        // Únicamente sorteamos al destinatario que falta.
        Collections.shuffle(destinatarios);
        String destinatario = destinatarios.get(0);

        contexto.registrarEvento(
                eleccion.iniciador(),
                "resuelve Amigo invisible automáticamente por tiempo.",
                null);

        entregarCartas(contexto, resuelta, destinatario);
    }

    private void entregarCartas(
            ContextoEfectoCarta contexto,
            EleccionPendiente eleccion,
            String destinatario) {

        Carta conservada = eleccion.getCartasSeleccionadas().get(0);

        Carta regalo = eleccion.cartasReservadas().stream()
                .filter(carta ->
                        !carta.identificador().equals(
                                conservada.identificador()))
                .findFirst()
                .orElseThrow();

        // Primero recibimos nuestra carta.
        contexto.entregarCarta(eleccion.iniciador(), conservada);

        // Anunciamos la entrega antes del evento de recepción.
        contexto.registrarEvento(
                eleccion.iniciador(),
                "entrega el regalo de Amigo invisible a",
                destinatario);

        contexto.entregarCarta(destinatario, regalo);

        // Ambas cartas ya tienen destino.
        contexto.cerrarEleccion(eleccion.identificador());
    }
}