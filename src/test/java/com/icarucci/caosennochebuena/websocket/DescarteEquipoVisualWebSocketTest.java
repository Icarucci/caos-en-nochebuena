package com.icarucci.caosennochebuena.websocket;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.web.socket.TextMessage;
import com.icarucci.caosennochebuena.modelo.*;
import com.icarucci.caosennochebuena.servicio.RegistroSalas;

class DescarteEquipoVisualWebSocketTest {
    private void exigir(boolean valor, String texto) {
        if (!valor) throw new AssertionError(texto);
    }
    @Test
    void publicaElEquipoReemplazadoYElDesequipadoAntesDeActualizarLaMesa() throws Exception {
        var registro = new RegistroSalas(); var ws = new JuegoWebSocket(registro);
        String sala = registro.crear(TipoSala.PRIVADA);
        String[] nombres = {"Ignacio", "Julieta", "Omar", "Male"};
        var conexiones = new ArrayList<MesaWebSocketTest.Conexion>(); var ids = new ArrayList<String>();
        for (String nombre : nombres) {
            var c = new MesaWebSocketTest.Conexion("ws://localhost/ws?sala=" + sala + "&nombre=" + nombre);
            ws.afterConnectionEstablished(c.sesion); conexiones.add(c); ids.add(c.ultimo("identificador:"));
        }
        ws.handleTextMessage(conexiones.getFirst().sesion, new TextMessage("iniciar-partida"));
        for (var c : conexiones) ws.handleTextMessage(c.sesion, new TextMessage("confirmar-rol"));
        for (var c : conexiones) {
            String[] opciones = c.ultimo("opciones-habilidad:").split("\n");
            ws.handleTextMessage(c.sesion, new TextMessage("elegir-habilidad:" + (opciones[0].equals("TURBOMAN") ? opciones[3] : opciones[0])));
        }
        Partida partida = registro.partidaDe(sala); String actor = partida.getJugadorDeTurno();
        var f = Partida.class.getDeclaredField("manosPorJugador"); f.setAccessible(true);
        @SuppressWarnings("unchecked") var manos = (Map<String, List<Carta>>) f.get(partida);
        var anterior = new Carta("equipo-anterior-fixture", TipoCarta.ARBOL_NAVIDENO);
        var nuevo = new Carta("equipo-nuevo-fixture", TipoCarta.PINZA_DEL_ASADOR);
        manos.get(actor).add(anterior); manos.get(actor).add(nuevo);
        var conexionActor = conexiones.get(ids.indexOf(actor));
        ws.handleTextMessage(conexionActor.sesion, new TextMessage("equipar-carta:" + anterior.identificador()));
        exigir(partida.getEquipoDe(actor).equals(anterior), "Primer equipo colocado");
        for (var c : conexiones) c.mensajes.clear();
        ws.handleTextMessage(conexionActor.sesion, new TextMessage("equipar-carta:" + nuevo.identificador()));
        exigir(partida.getEquipoDe(actor).equals(nuevo), "Nuevo equipo confirmado");
        exigir(partida.getUltimaDescartada().orElseThrow().equals(anterior), "El anterior está realmente en descarte");
        String nombreActor = nombres[ids.indexOf(actor)];
        for (var c : conexiones) {
            String evento = c.ultimo("cartas-descartadas:");
            exigir(evento != null && evento.contains(nombreActor + "\n" + anterior.identificador()), "Todos reciben el vuelo del equipo anterior");
            int indice = -1, detalle = -1;
            for (int i = 0; i < c.mensajes.size(); i++) {
                String m = c.mensajes.get(i);
                if (m.startsWith("cartas-descartadas:")) indice = i;
                if (m.startsWith("equipos-detalle:") && m.contains(nuevo.identificador())) detalle = i;
            }
            exigir(indice >= 0 && detalle > indice, "El evento llega antes del equipo nuevo");
            int colocacion = -1;
            for (int i = 0; i < c.mensajes.size(); i++) if (c.mensajes.get(i).startsWith("equipos-colocados:")) colocacion = i;
            exigir(colocacion >= 0 && colocacion < indice && colocacion < detalle, "Primero se coloca la nueva, luego sale la anterior y después llegan las instantáneas");
            exigir(c.ultimo("equipos-colocados:").contains(nuevo.identificador()), "El nuevo equipo conserva su identidad pública");
        }
        long antes = conexionActor.mensajes.stream().filter(m -> m.startsWith("cartas-descartadas:")).count();
        ws.actualizarTurnos();
        ws.handleTextMessage(conexionActor.sesion, new TextMessage("equipar-carta:" + nuevo.identificador()));
        exigir(conexionActor.mensajes.stream().filter(m -> m.startsWith("cartas-descartadas:")).count() == antes, "No repite vuelo ante reloj o rechazo");
        exigir(nuevo.identificador().equals(conexionActor.ultimo("equipar-rechazado:")), "Rechazar equipar libera la pose pendiente");

        var mano = partida.getManoDe(actor);
        String exceso = mano.stream().limit(Math.max(0, mano.size() - 4)).map(Carta::identificador)
                .collect(java.util.stream.Collectors.joining(","));
        ws.handleTextMessage(conexionActor.sesion, new TextMessage("terminar-turno:" + exceso));
        String otro = partida.getJugadorDeTurno();
        manos.get(otro).add(new Carta("tarlipes-fixture", TipoCarta.EN_TARLIPES));
        ws.handleTextMessage(conexiones.get(ids.indexOf(otro)).sesion,
                new TextMessage("usar-carta-contra-equipo:tarlipes-fixture\n" + nombreActor));
        exigir(partida.getEquipoDe(actor) == null, "En tarlipes retira el equipo");
        for (var c : conexiones) exigir(c.ultimo("cartas-descartadas:").contains(nombreActor + "\n" + nuevo.identificador()),
                "También anima el equipo retirado por otro jugador");
        var reconexion = new MesaWebSocketTest.Conexion("ws://localhost/ws?sala=" + sala + "&accion=reconectar&identificador=" + actor);
        ws.afterConnectionEstablished(reconexion.sesion);
        exigir(reconexion.ultimo("equipos-colocados:") == null && reconexion.ultimo("cartas-descartadas:") == null,
                "Reconectar muestra el estado actual sin repetir la secuencia");
    }
}
