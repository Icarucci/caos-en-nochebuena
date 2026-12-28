package com.icarucci.caosennochebuena.websocket;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.web.socket.TextMessage;
import com.icarucci.caosennochebuena.modelo.*;
import com.icarucci.caosennochebuena.servicio.RegistroSalas;

class TransferenciasVisualesWebSocketTest {
    private void exigir(boolean condicion, String texto) {
        if (!condicion) throw new AssertionError(texto);
    }
    @SuppressWarnings("unchecked")
    private <T> T campo(Partida partida, String nombre) throws Exception {
        var f = Partida.class.getDeclaredField(nombre); f.setAccessible(true); return (T) f.get(partida);
    }
    private List<String[]> entradas(String mensaje) {
        exigir(mensaje != null, "Existe el evento confirmado");
        String[] campos = mensaje.split("\n");
        var resultado = new ArrayList<String[]>();
        for (int i = 1; i < campos.length;) {
            int largo = campos[i].equals("OCULTO") ? 5 : 9;
            exigir(i + largo <= campos.length, "Entrada completa");
            resultado.add(Arrays.copyOfRange(campos, i, i + largo)); i += largo;
        }
        return resultado;
    }
    private void verificar(List<MesaWebSocketTest.Conexion> conexiones, List<String> ids,
            String[] nombres, Partida partida) {
        var referencia = entradas(conexiones.getFirst().ultimo("transferencias-cartas:"));
        for (int j = 0; j < conexiones.size(); j++) {
            var observadas = entradas(conexiones.get(j).ultimo("transferencias-cartas:"));
            exigir(observadas.size() == referencia.size(), "Mismos vuelos para todos");
            for (int i = 0; i < observadas.size(); i++) {
                var e = observadas.get(i);
                exigir(e[1].equals(referencia.get(i)[1]), "Mismo nonce visual");
                String esperado = e[4].equals(nombres[j]) ? "ENTRANTE"
                        : e[3].equals(nombres[j]) ? "SALIENTE" : "OCULTO";
                exigir(e[0].equals(esperado), "Visibilidad por participación, no por sala");
                if (esperado.equals("OCULTO")) exigir(e.length == 5, "Terceros sin UUID ni cara");
                else {
                    exigir(e.length == 9 && !e[1].equals(e[5]), "Identidad privada separada del nonce");
                    int receptor = List.of(nombres).indexOf(e[4]);
                    exigir(partida.getManoDe(ids.get(receptor)).stream()
                            .anyMatch(c -> c.identificador().equals(e[5])), "El ejemplar está en la mano real de destino");
                    for (int k = 0; k < nombres.length; k++) if (!nombres[k].equals(e[3]) && !nombres[k].equals(e[4])) {
                        exigir(!conexiones.get(k).ultimo("transferencias-cartas:").contains(e[5]), "No filtra UUID a terceros");
                    }
                }
            }
        }
    }
    private void terminar(JuegoWebSocket ws, Partida partida, List<String> ids,
            List<MesaWebSocketTest.Conexion> conexiones) {
        String actual = partida.getJugadorDeTurno();
        var mano = partida.getManoDe(actual);
        String exceso = mano.stream().limit(Math.max(0, mano.size() - 4)).map(Carta::identificador)
                .collect(java.util.stream.Collectors.joining(","));
        ws.handleTextMessage(conexiones.get(ids.indexOf(actual)).sesion, new TextMessage("terminar-turno:" + exceso));
    }
    @Test
    void publicaTurbomanGrinchEIntercambioSinFiltrarLasManos() throws Exception {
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
        Partida partida = registro.partidaDe(sala); String primero = partida.getJugadorDeTurno();
        Map<String, Habilidad> habilidades = campo(partida, "habilidadesElegidas");
        // La fixture fija la habilidad; la resolución posterior usa el turno real.
        habilidades.put(primero, Habilidad.TURBOMAN);
        for (int i = 0; i < 4; i++) terminar(ws, partida, ids, conexiones);
        exigir(partida.getJugadorDeTurno().equals(primero), "Regresa el turno de Turboman");
        verificar(conexiones, ids, nombres, partida);
        exigir(entradas(conexiones.getFirst().ultimo("transferencias-cartas:")).size() == 1, "Turboman transfiere una carta");
        exigir(conexiones.get(ids.indexOf(primero)).ultimo("robos-mazo:").split("\n").length == 8,
                "Su otra carta proviene del mazo y se publica por separado");

        String objetivo = ids.stream().filter(id -> !id.equals(primero)).findFirst().orElseThrow();
        String nombreObjetivo = nombres[ids.indexOf(objetivo)];
        Map<String, List<Carta>> manos = campo(partida, "manosPorJugador");
        Equipamiento equipos = campo(partida, "equipamiento");
        var equipo = new Carta("equipo-fixture", TipoCarta.ARBOL_NAVIDENO);
        equipos.colocarEquipo(objetivo, equipo);
        manos.get(primero).add(new Carta("grinch-fixture", TipoCarta.GRINCH));
        ws.handleTextMessage(conexiones.get(ids.indexOf(primero)).sesion,
                new TextMessage("usar-carta-contra-equipo:grinch-fixture\n" + nombreObjetivo));
        exigir(partida.getEquipoDe(objetivo) == null && partida.getManoDe(primero).contains(equipo), "Grinch conserva el ejemplar y cambia su zona");
        verificar(conexiones, ids, nombres, partida);
        exigir(entradas(conexiones.getFirst().ultimo("transferencias-cartas:")).getFirst()[2].equals("EQUIPO"), "Origen equipo");

        manos.get(primero).add(new Carta("intercambio-fixture", TipoCarta.INTERCAMBIO_DE_REGALOS));
        var originalesPrimero = partida.getManoDe(primero).stream().filter(c -> !c.identificador().equals("intercambio-fixture")).toList();
        var originalesObjetivo = partida.getManoDe(objetivo);
        ws.handleTextMessage(conexiones.get(ids.indexOf(primero)).sesion,
                new TextMessage("usar-intercambio-de-regalos:intercambio-fixture\n" + nombreObjetivo));
        exigir(partida.getManoDe(primero).equals(originalesObjetivo), "La mano recibida es la original del otro jugador");
        exigir(partida.getManoDe(objetivo).equals(originalesPrimero), "La acción usada no se entrega");
        verificar(conexiones, ids, nombres, partida);
        exigir(entradas(conexiones.getFirst().ultimo("transferencias-cartas:")).size()
                == originalesPrimero.size() + originalesObjetivo.size(), "Un traslado por ejemplar en ambas direcciones");

        long antes = conexiones.getFirst().mensajes.stream().filter(m -> m.startsWith("transferencias-cartas:")).count();
        ws.actualizarTurnos();
        ws.handleTextMessage(conexiones.get(ids.indexOf(primero)).sesion,
                new TextMessage("usar-intercambio-de-regalos:intercambio-fixture\n" + nombreObjetivo));
        exigir(conexiones.getFirst().mensajes.stream().filter(m -> m.startsWith("transferencias-cartas:")).count() == antes, "Reloj y solicitud rechazada no crean vuelos");
        var nueva = new MesaWebSocketTest.Conexion("ws://localhost/ws?sala=" + sala + "&accion=reconectar&identificador=" + primero);
        ws.afterConnectionEstablished(nueva.sesion);
        exigir(nueva.ultimo("transferencias-cartas:") == null, "Reconectar no repite transferencias anteriores");
        exigir(partida.retirarTransferenciasPendientes().isEmpty(), "Los eventos se consumen una sola vez");
    }
}
