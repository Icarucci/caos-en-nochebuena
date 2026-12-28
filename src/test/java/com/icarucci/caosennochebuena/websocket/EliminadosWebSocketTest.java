package com.icarucci.caosennochebuena.websocket;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import com.icarucci.caosennochebuena.modelo.Carta;
import com.icarucci.caosennochebuena.modelo.Partida;
import com.icarucci.caosennochebuena.modelo.Rol;
import com.icarucci.caosennochebuena.modelo.TipoCarta;
import com.icarucci.caosennochebuena.modelo.TipoSala;
import com.icarucci.caosennochebuena.servicio.RegistroSalas;
import org.junit.jupiter.api.Test;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;

class EliminadosWebSocketTest {
    private void exigir(boolean condicion, String mensaje) {
        if (!condicion) throw new AssertionError(mensaje);
    }

    @Test
    void conservaLaRondaYRevelaSoloRolesDeQuienesQuedaronFuera() throws Exception {
        var registro = new RegistroSalas();
        var ws = new JuegoWebSocket(registro);
        String sala = registro.crear(TipoSala.PRIVADA);
        var conexiones = new ArrayList<MesaWebSocketTest.Conexion>();
        var ids = new ArrayList<String>();
        String[] nombres = { "Ignacio", "Julieta", "Omar", "Male" };
        for (String nombre : nombres) {
            var conexion = new MesaWebSocketTest.Conexion("ws://localhost/ws?sala=" + sala + "&nombre=" + nombre);
            ws.afterConnectionEstablished(conexion.sesion);
            conexiones.add(conexion);
            ids.add(conexion.ultimo("identificador:"));
        }
        ws.handleTextMessage(conexiones.getFirst().sesion, new TextMessage("iniciar-partida"));
        for (var conexion : conexiones) ws.handleTextMessage(conexion.sesion, new TextMessage("confirmar-rol"));
        for (var conexion : conexiones) {
            String[] opciones = conexion.ultimo("opciones-habilidad:").split("\n");
            String elegida = opciones[0].equals("TURBOMAN") ? opciones[3] : opciones[0];
            ws.handleTextMessage(conexion.sesion, new TextMessage("elegir-habilidad:" + elegida));
        }
        Partida partida = registro.partidaDe(sala);
        String actor = partida.getJugadorDeTurno();
        String victima = ids.stream().filter(id -> partida.rolDe(id) == Rol.RODOLFO).findFirst().orElseThrow();
        String abandona = ids.stream().filter(id -> partida.rolDe(id) == Rol.LADRON).findFirst().orElseThrow();
        String nombreVictima = nombres[ids.indexOf(victima)];
        String nombreAbandona = nombres[ids.indexOf(abandona)];
        var receptor = conexiones.get(ids.indexOf(actor));
        String ordenOriginal = receptor.ultimo("orden-turnos:");

        // Fixture determinista: una bola normal contra Rodolfo con una vida.
        var campoManos = Partida.class.getDeclaredField("manosPorJugador");
        campoManos.setAccessible(true);
        @SuppressWarnings("unchecked")
        var manos = (Map<String, List<Carta>>) campoManos.get(partida);
        manos.put(actor, new ArrayList<>(List.of(new Carta("bola-final", TipoCarta.BOLA_DE_NIEVE))));
        // Una defensa disponible habilita responder; elegimos aceptar el daño.
        manos.put(victima, new ArrayList<>(List.of(new Carta("defensa-no-usada", TipoCarta.ESQUIVAR))));
        var campoVidas = Partida.class.getDeclaredField("vidasPorJugador");
        campoVidas.setAccessible(true);
        @SuppressWarnings("unchecked")
        var vidas = (Map<String, Integer>) campoVidas.get(partida);
        vidas.put(victima, 1);
        ws.handleTextMessage(receptor.sesion, new TextMessage("lanzar-bola:bola-final\n" + nombreVictima));
        String ataque = partida.getAtaquePendiente().identificador();
        ws.handleTextMessage(conexiones.get(ids.indexOf(victima)).sesion, new TextMessage("responder-ataque:" + ataque + "\n"));

        exigir(partida.estaEliminado(victima), "El daño eliminó a Rodolfo");
        exigir(receptor.ultimo("orden-turnos:").equals(ordenOriginal), "El eliminado conserva su posición");
        exigir(receptor.ultimo("roles-revelados:").equals(nombreVictima + "\n" + partida.rolDe(victima).getNombre()), "Solo se reveló el rol eliminado");
        exigir(receptor.mensajes.stream().anyMatch(m -> m.contains(nombreVictima + " queda eliminado. Su rol era ")), "La actividad anuncia la eliminación y el rol");

        // El abandono invalida el acceso, pero no borra la ficha pública.
        var salida = new MesaWebSocketTest.Conexion("ws://localhost/ws?sala=" + sala + "&accion=abandonar&identificador=" + abandona);
        ws.afterConnectionEstablished(salida.sesion);
        exigir(partida.estaFueraDeLaPartida(abandona), "El abandono queda fuera del juego");
        exigir(receptor.ultimo("orden-turnos:").equals(ordenOriginal), "El abandono no reduce la fila superior");
        exigir(receptor.ultimo("vidas:").contains(nombreAbandona + "\n0"), "El abandonado se presenta sin vidas");
        exigir(receptor.ultimo("roles-revelados:").contains(nombreAbandona + "\n" + partida.rolDe(abandona).getNombre()), "Se revela su rol público");
        exigir(receptor.mensajes.stream().filter(m -> m.contains(nombreAbandona + " abandona la partida. Su rol era ")).count() == 1, "El rol se anuncia una sola vez");

        // Reconectar recupera también a quien ya no tiene un acceso válido.
        ws.afterConnectionClosed(receptor.sesion, CloseStatus.NORMAL);
        exigir(!partida.estaFueraDeLaPartida(actor), "Una desconexión temporal no revela ni elimina");
        var recuperada = new MesaWebSocketTest.Conexion("ws://localhost/ws?sala=" + sala + "&accion=reconectar&identificador=" + actor);
        ws.afterConnectionEstablished(recuperada.sesion);
        exigir(recuperada.ultimo("orden-turnos:").equals(ordenOriginal), "La ronda completa se recupera al reconectar");
        exigir(recuperada.ultimo("roles-revelados:").split("\n").length == 4, "Solo se revelan los dos roles que quedaron fuera");
        exigir(recuperada.ultimo("historial-sala:").contains("Su rol era"), "La revelación también queda en el historial");
    }
}
