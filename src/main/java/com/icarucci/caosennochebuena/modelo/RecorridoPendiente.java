package com.icarucci.caosennochebuena.modelo;

import java.util.List;
import java.util.Objects;

// Conserva el progreso de un efecto que recorre varios participantes.
// No decide qué acción ejecutar ni cuándo avanzar.
public record RecorridoPendiente(
        String iniciador,
        List<String> participantes,
        int posicionSiguiente) {

    public RecorridoPendiente {
        Objects.requireNonNull(iniciador);

        // El efecto recibe un orden preparado por Partida.
        // Conservamos una copia que no pueda modificarse desde afuera.
        participantes = List.copyOf(participantes);

        // Alcanzar el tamaño de la lista representa un recorrido terminado.
        if (posicionSiguiente < 0
                || posicionSiguiente > participantes.size()) {
            throw new IllegalArgumentException(
                    "La posición está fuera del recorrido");
        }
    }

    public boolean hayParticipantesPendientes() {
        return posicionSiguiente < participantes.size();
    }

    public String getSiguienteParticipante() {
        if (!hayParticipantesPendientes()) {
            return null;
        }

        return participantes.get(posicionSiguiente);
    }

    public RecorridoPendiente avanzar() {
        if (!hayParticipantesPendientes()) {
            throw new IllegalStateException(
                    "No quedan participantes pendientes");
        }

        // Devolvemos un nuevo estado con la posición actualizada.
        return new RecorridoPendiente(
                iniciador,
                participantes,
                posicionSiguiente + 1);
    }
}