package com.icarucci.caosennochebuena.modelo.efecto;

import java.util.ArrayList;
import java.util.List;

import com.icarucci.caosennochebuena.modelo.Carta;

public final class EfectoCartaAlPoloNorte implements EfectoCarta {

    @Override
    public void aplicar(
            ContextoEfectoCarta contexto,
            String jugador,
            String objetivo) {

        // Partida ya descartó la acción antes de ejecutar este efecto.
        contexto.registrarEvento(
                jugador,
                "usa Carta al Polo Norte.",
                null);

        List<Carta> aportadas = new ArrayList<>();
        List<String> aportantes = new ArrayList<>();

        // Primero retiramos todos los aportes.
        // Nadie recibe cartas hasta que termine esta etapa.
        for (String participante : contexto.getParticipantesActivos()) {
            Carta carta = contexto.retirarCartaAleatoriaDeMano(participante);

            if (carta != null) {
                aportadas.add(carta);
                aportantes.add(participante);

                // No revelamos qué carta salió de su mano.
                contexto.registrarEvento(
                        participante,
                        "envía una carta al Polo Norte.",
                        null);
            }
        }

        // Las cartas enviadas se mezclan con el mazo completo.
        contexto.incorporarCartasAlMazoYMezclar(aportadas);

        contexto.registrarEvento(
                jugador,
                "mezcla los aportes con el mazo.",
                null);

        // Solo reciben quienes efectivamente enviaron una carta.
        for (String participante : aportantes) {
            contexto.robarCartas(participante, 1);
        }
    }
}