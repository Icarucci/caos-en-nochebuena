package com.icarucci.caosennochebuena.modelo;

import java.util.Objects;

// Conserva quién inició el ataque y qué recurso comprometió.
// No cambia cuando una devolución modifica al atacante y al objetivo.
public record AtaqueDeHabilidadPendiente(
        String iniciador,
        Habilidad habilidad,
        Carta recursoComprometido) {

    public AtaqueDeHabilidadPendiente {
        Objects.requireNonNull(iniciador);
        Objects.requireNonNull(habilidad);

        // El recurso puede ser null para futuras habilidades
        // que generen ataques sin comprometer una carta.
    }
}