package com.icarucci.caosennochebuena.modelo.habilidad;

// Se consulta después de resolver todas las curaciones de una comida.
public interface HabilidadAlUsarComida {

    void aplicar(
            ContextoHabilidad contexto,
            String jugador,
            int vidasRecuperadas);
}