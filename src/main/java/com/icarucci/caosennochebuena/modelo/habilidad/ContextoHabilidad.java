package com.icarucci.caosennochebuena.modelo.habilidad;

import java.util.List;

// Operaciones que las habilidades pueden solicitar a Partida.
// No expone las colecciones internas del juego.
public interface ContextoHabilidad {

    // Aumenta las vidas actuales y máximas durante la preparación.
    void aumentarVidasIniciales(String jugador, int cantidad);

    // Incorpora cartas del mazo a la mano y devuelve cuántas se robaron.
    int robarCartas(String jugador, int cantidad);

    // Incluye a quienes están reconectando, pero no a eliminados
    // ni a quienes abandonaron.
    List<String> getParticipantesActivos();

    int getCantidadCartasDe(String jugador);

    // Transfiere una carta aleatoria de la mano del objetivo.
    // No afecta su equipo ni revela públicamente la carta.
    boolean robarCartaAlAzar(String jugador, String objetivo);

    // Conserva identificadores; WebSocket resuelve los nombres.
    void registrarEvento(
            String jugador,
            String descripcion,
            String objetivo);

    // Registra el uso de una habilidad limitada a una vez por turno propio.
    // Devuelve false si ya se utilizó o el jugador no puede activarla.
    boolean registrarUsoUnicoEnTurno(String jugador);

    // Descarta una carta aleatoria de la mano del objetivo.
    // Devuelve false si no tiene una carta disponible.
    boolean descartarCartaAlAzar(String objetivo);
}