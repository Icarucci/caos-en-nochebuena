package com.icarucci.caosennochebuena.modelo.habilidad;

// Reemplaza el robo habitual de dos cartas al comenzar el turno.
// Los robos adicionales del equipo se resuelven después.
public interface HabilidadDeRoboInicial {

    void aplicar(ContextoHabilidad contexto, String jugador);
}