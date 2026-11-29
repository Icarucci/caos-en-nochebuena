package com.icarucci.caosennochebuena.modelo;

import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

// Estado inmutable de una elección.
// Cada efecto decide las reglas, las cantidades y cuándo avanzar.
public record EleccionPendiente(
        String identificador,
        String iniciador,
        Tipo tipo,
        Etapa etapa,
        List<Carta> cartasReservadas,
        List<String> identificadoresSeleccionados,
        List<String> ordenParticipantes,
        int posicionActual) {

    public enum Tipo {
        AMIGO_INVISIBLE
    }

    public enum Etapa {
        ELEGIR_CARTA,
        ELEGIR_DESTINATARIO
    }

    public EleccionPendiente {
        Objects.requireNonNull(identificador);
        Objects.requireNonNull(iniciador);
        Objects.requireNonNull(tipo);
        Objects.requireNonNull(etapa);

        // Copias inmutables para proteger el estado.
        cartasReservadas = List.copyOf(cartasReservadas);
        identificadoresSeleccionados =
                List.copyOf(identificadoresSeleccionados);
        ordenParticipantes = List.copyOf(ordenParticipantes);

        if (ordenParticipantes.isEmpty()
                || posicionActual < 0
                || posicionActual >= ordenParticipantes.size()) {
            throw new IllegalArgumentException(
                    "La posición debe identificar a un participante");
        }

        if (new HashSet<>(ordenParticipantes).size()
                != ordenParticipantes.size()) {
            throw new IllegalArgumentException(
                    "El orden no puede repetir participantes");
        }

        Set<String> identificadoresReservados = new HashSet<>();

        for (Carta carta : cartasReservadas) {
            if (!identificadoresReservados.add(carta.identificador())) {
                throw new IllegalArgumentException(
                        "Las cartas reservadas no pueden repetirse");
            }
        }

        Set<String> seleccionados =
                new HashSet<>(identificadoresSeleccionados);

        if (seleccionados.size() != identificadoresSeleccionados.size()
                || !identificadoresReservados.containsAll(seleccionados)) {
            throw new IllegalArgumentException(
                    "La selección debe contener cartas reservadas sin repetir");
        }
    }

    public String jugadorActual() {
        // Quien responde puede ser distinto de quien inició el efecto.
        return ordenParticipantes.get(posicionActual);
    }

    public boolean tieneSeleccion() {
        return !identificadoresSeleccionados.isEmpty();
    }

    public List<Carta> getCartasSeleccionadas() {
        // Conservamos el orden en que se seleccionaron.
        return identificadoresSeleccionados.stream()
                .map(identificadorCarta -> cartasReservadas.stream()
                        .filter(carta -> carta.identificador()
                                .equals(identificadorCarta))
                        .findFirst()
                        .orElseThrow())
                .toList();
    }

    public EleccionPendiente conSeleccion(
            Etapa nuevaEtapa,
            List<String> seleccion) {

        // Un identificador nuevo invalida respuestas del paso anterior.
        // El efecto valida cuántas cartas se pueden elegir.
        return new EleccionPendiente(
                UUID.randomUUID().toString(),
                iniciador,
                tipo,
                nuevaEtapa,
                cartasReservadas,
                seleccion,
                ordenParticipantes,
                posicionActual);
    }

    public boolean tieneSiguienteParticipante() {
        return posicionActual + 1 < ordenParticipantes.size();
    }

    public EleccionPendiente pasarAlSiguiente(
            Etapa nuevaEtapa,
            List<Carta> cartasRestantes) {

        if (!tieneSiguienteParticipante()) {
            throw new IllegalStateException(
                    "No quedan participantes en esta elección");
        }

        // El efecto entrega las cartas elegidas antes de avanzar.
        // El siguiente recibe las reservas restantes y empieza sin selección.
        return new EleccionPendiente(
                UUID.randomUUID().toString(),
                iniciador,
                tipo,
                nuevaEtapa,
                cartasRestantes,
                List.of(),
                ordenParticipantes,
                posicionActual + 1);
    }
}