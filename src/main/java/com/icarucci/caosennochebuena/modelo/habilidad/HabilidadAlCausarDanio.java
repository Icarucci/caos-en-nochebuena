package com.icarucci.caosennochebuena.modelo.habilidad;

// Comportamientos que reaccionan al daño efectivo de una bola.
// Partida determina qué ataques pueden activar estas habilidades.
public interface HabilidadAlCausarDanio {

    void aplicar(
            ContextoHabilidad contexto,
            String jugador,
            String objetivo,
            int danioAplicado);
}