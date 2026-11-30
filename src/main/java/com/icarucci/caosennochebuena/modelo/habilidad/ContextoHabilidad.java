package com.icarucci.caosennochebuena.modelo.habilidad;

// Operaciones que las habilidades pueden solicitar a Partida.
// No expone las colecciones internas del juego.
public interface ContextoHabilidad {

    // Aumenta las vidas actuales y máximas durante la preparación.
    void aumentarVidasIniciales(String jugador, int cantidad);
}