package com.icarucci.caosennochebuena.modelo;

import java.util.LinkedHashMap;
import java.util.HashSet;
import org.junit.jupiter.api.Test;

class RepartoVisualTest {
    @Test
    void registraTodoElRepartoSinDuplicarloNiModificarLasManos() {
        for (int cantidad : new int[] {4, 8}) {
            var roles = new LinkedHashMap<String, Rol>();
            roles.put("papa", Rol.PAPA_NOEL);
            roles.put("rodolfo", Rol.RODOLFO);
            roles.put("ladron", Rol.LADRON);
            roles.put("krampus", Rol.KRAMPUS);
            for (int i = 4; i < cantidad; i++) roles.put("jugador-" + i, Rol.ELFO);
            var partida = new Partida(roles);
            for (String jugador : roles.keySet()) exigir(partida.confirmarRol(jugador), "Confirma el rol");
            for (String jugador : roles.keySet()) {
                var habilidad = partida.opcionesDe(jugador).stream()
                        .filter(h -> h != Habilidad.TURBOMAN).findFirst().orElseThrow();
                exigir(partida.elegirHabilidad(jugador, habilidad), "Elige habilidad");
            }
            var eventos = partida.retirarRobosMazoPendientes();
            exigir(eventos.size() == cantidad * 4 + 2, "Reparto completo más primer robo");
            var ids = new HashSet<String>();
            for (var evento : eventos) {
                exigir(ids.add(evento.carta().identificador()), "Un vuelo por carta");
                exigir(partida.getManoDe(evento.jugador()).contains(evento.carta()), "Dueño real del vuelo");
            }
            for (String jugador : roles.keySet()) {
                long recibidas = eventos.stream().filter(e -> e.jugador().equals(jugador)).count();
                exigir(recibidas == (jugador.equals("papa") ? 6 : 4), "Cantidad por jugador");
                exigir(partida.getManoDe(jugador).size() == recibidas, "El registro no cambia la mano");
            }
            exigir(partida.retirarRobosMazoPendientes().isEmpty(), "No repite el reparto");
        }
    }
    private void exigir(boolean condicion, String mensaje) {
        if (!condicion) throw new AssertionError(mensaje);
    }
}
