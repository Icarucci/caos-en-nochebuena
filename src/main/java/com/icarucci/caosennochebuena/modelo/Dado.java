package com.icarucci.caosennochebuena.modelo;

import java.util.concurrent.ThreadLocalRandom;

// Genera resultados en el servidor.
// No conoce habilidades, jugadores ni reglas de la partida.
public final class Dado {

    private final int caras;

    // Las habilidades actuales utilizan un dado de seis caras.
    public Dado() {
        this(6);
    }

    // Permite reutilizarlo con otra cantidad de caras.
    public Dado(int caras) {
        if (caras < 2) {
            throw new IllegalArgumentException(
                    "El dado debe tener al menos dos caras");
        }

        this.caras = caras;
    }

    public int tirar() {
        // nextInt excluye el límite superior.
        // Sumamos uno para obtener valores entre 1 y caras.
        return ThreadLocalRandom.current().nextInt(caras) + 1;
    }

    public int getCaras() {
        return caras;
    }
}