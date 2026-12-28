package com.icarucci.caosennochebuena.websocket;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.web.socket.TextMessage;
import com.icarucci.caosennochebuena.modelo.Carta;
import com.icarucci.caosennochebuena.modelo.Partida;
import com.icarucci.caosennochebuena.modelo.TipoCarta;
import com.icarucci.caosennochebuena.modelo.TipoSala;
import com.icarucci.caosennochebuena.servicio.RegistroSalas;

class CombateVisualWebSocketTest {
    private void exigir(boolean condicion, String mensaje) {
        if (!condicion) throw new AssertionError(mensaje);
    }

    @Test
    void devolverPublicaPrimeroLaDefensaYDespuesElVueloDeRegreso() throws Exception {
        var registro = new RegistroSalas();
        var ws = new JuegoWebSocket(registro);
        String sala = registro.crear(TipoSala.PRIVADA);
        String[] nombres = { "Ignacio", "Julieta", "Omar", "Male" };
        var conexiones = new ArrayList<MesaWebSocketTest.Conexion>();
        var ids = new ArrayList<String>();
        for (String nombre : nombres) {
            var c = new MesaWebSocketTest.Conexion("ws://localhost/ws?sala=" + sala + "&nombre=" + nombre);
            ws.afterConnectionEstablished(c.sesion);
            conexiones.add(c);
            ids.add(c.ultimo("identificador:"));
        }
        ws.handleTextMessage(conexiones.getFirst().sesion, new TextMessage("iniciar-partida"));
        for (var c : conexiones) ws.handleTextMessage(c.sesion, new TextMessage("confirmar-rol"));
        for (var c : conexiones) {
            String[] opciones = c.ultimo("opciones-habilidad:").split("\n");
            ws.handleTextMessage(c.sesion, new TextMessage("elegir-habilidad:" + (opciones[0].equals("TURBOMAN") ? opciones[3] : opciones[0])));
        }
        Partida partida = registro.partidaDe(sala);
        String atacante = partida.getJugadorDeTurno();
        int ia = ids.indexOf(atacante), ib = (ia + 1) % ids.size();
        var a = conexiones.get(ia);
        var b = conexiones.get(ib);
        var campo = Partida.class.getDeclaredField("manosPorJugador");
        campo.setAccessible(true);
        @SuppressWarnings("unchecked")
        var manos = (Map<String, List<Carta>>) campo.get(partida);
        manos.put(atacante, new ArrayList<>(List.of(new Carta("bola", TipoCarta.BOLA_DE_NIEVE), new Carta("esquivar", TipoCarta.ESQUIVAR))));
        manos.put(ids.get(ib), new ArrayList<>(List.of(new Carta("devolver", TipoCarta.DEVOLVER))));

        ws.handleTextMessage(a.sesion, new TextMessage("lanzar-bola:bola\n" + nombres[ib]));
        String primerAtaque = partida.getAtaquePendiente().identificador();
        long cantidad = a.mensajes.stream().filter(m -> m.startsWith("combate-visual:")).count();
        ws.handleTextMessage(a.sesion, new TextMessage("responder-ataque:" + primerAtaque + "\nesquivar"));
        exigir(a.mensajes.stream().filter(m -> m.startsWith("combate-visual:")).count() == cantidad, "Una respuesta ajena no genera escudo");

        ws.handleTextMessage(b.sesion, new TextMessage("responder-ataque:" + primerAtaque + "\ndevolver"));
        String segundoAtaque = partida.getAtaquePendiente().identificador();
        String[] visual = a.ultimo("combate-visual:").split("\n");
        exigir(visual.length == 9, "La respuesta tiene dos eventos");
        exigir(visual[1].equals("DEVOLVER") && visual[2].equals(primerAtaque), "Primero se confirma la defensa anterior");
        exigir(visual[3].equals(nombres[ib]), "El escudo corresponde a quien respondió");
        exigir(visual[5].equals("BOLA") && visual[6].equals(segundoAtaque), "Luego comienza el vuelo de regreso");
        exigir(visual[7].equals(nombres[ib]) && visual[8].equals(nombres[ia]), "El vuelo invierte correctamente origen y objetivo");

        ws.handleTextMessage(a.sesion, new TextMessage("responder-ataque:" + segundoAtaque + "\nesquivar"));
        exigir(partida.getAtaquePendiente() == null, "Esquivar termina la cadena");
        exigir(a.ultimo("combate-visual:").contains("ESQUIVAR\n" + segundoAtaque), "Se publica el escudo final");
        exigir(!a.ultimo("combate-visual:").contains("BOLA\n"), "No se inventa otro vuelo al terminar");
    }
}
