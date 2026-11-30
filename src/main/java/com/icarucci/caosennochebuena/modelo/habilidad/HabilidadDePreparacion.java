package com.icarucci.caosennochebuena.modelo.habilidad;

// Contrato reutilizable para habilidades que se aplican
// una sola vez al confirmar su elección durante la preparación.
public interface HabilidadDePreparacion {

    void aplicar(ContextoHabilidad contexto, String jugador);
}