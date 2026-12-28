package com.icarucci.caosennochebuena.modelo;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class TransferenciasPartidaTest {
    @Test
    void robarComidaConservaElEjemplarYNoRepiteUnaTransferenciaRechazada() throws Exception {
        var roles = Map.of("papa", Rol.PAPA_NOEL, "rodolfo", Rol.RODOLFO,
                "ladron", Rol.LADRON, "krampus", Rol.KRAMPUS);
        var partida = new Partida(roles);
        for (String jugador : roles.keySet()) partida.confirmarRol(jugador);
        for (String jugador : roles.keySet()) partida.elegirHabilidad(jugador,
                partida.opcionesDe(jugador).stream().filter(h -> h != Habilidad.TURBOMAN).findFirst().orElseThrow());
        partida.retirarRobosMazoPendientes();
        var campo = Partida.class.getDeclaredField("manosPorJugador"); campo.setAccessible(true);
        @SuppressWarnings("unchecked") var manos = (Map<String, List<Carta>>) campo.get(partida);
        var comida = new Carta("comida-fixture", TipoCarta.PAN_DULCE);
        manos.get("ladron").clear(); manos.get("ladron").add(comida);
        int cantidadAnterior = manos.values().stream().mapToInt(List::size).sum();
        var operacion = Partida.class.getDeclaredMethod("robarRecuperacionAlAzar", String.class, String.class);
        operacion.setAccessible(true);
        exigir((boolean) operacion.invoke(partida, "papa", "ladron"), "El efecto real roba la comida disponible");
        var eventos = partida.retirarTransferenciasPendientes();
        exigir(eventos.size() == 1, "Una sola transferencia");
        var evento = eventos.getFirst();
        exigir(evento.origen().equals("ladron") && evento.destino().equals("papa"), "Dueños reales");
        exigir(evento.zonaOrigen().equals("MANO") && evento.carta() == comida, "Mismo ejemplar de la mano");
        exigir(partida.getManoDe("papa").contains(comida) && partida.getManoDe("ladron").isEmpty(), "Cambio real de dueño");
        exigir(manos.values().stream().mapToInt(List::size).sum() == cantidadAnterior, "No crea ni duplica cartas");
        exigir(!(boolean) operacion.invoke(partida, "papa", "ladron"), "Sin comidas no hay robo");
        exigir(partida.retirarTransferenciasPendientes().isEmpty(), "El rechazo no produce vuelos");
        exigir(partida.retirarRobosMazoPendientes().isEmpty(), "No se confunde con un robo del mazo");
    }
    private void exigir(boolean condicion, String texto) {
        if (!condicion) throw new AssertionError(texto);
    }
}
