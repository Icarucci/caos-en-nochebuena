package com.icarucci.caosennochebuena.modelo.efecto;

public final class EfectoCarbon implements EfectoCarta {

    @Override
    public void aplicar(
            ContextoEfectoCarta contexto,
            String jugador,
            String objetivo) {

        // Partida comprobará que el objetivo tenga cartas
        // antes de consumir Carbón.
        contexto.registrarEvento(
                jugador,
                "usa Carbón contra",
                objetivo);

        // No abre una espera ni afecta al equipo colocado.
        contexto.descartarCartaAlAzar(objetivo);
    }
}