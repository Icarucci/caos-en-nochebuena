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

class RoboMazoVisualWebSocketTest {
    private void exigir(boolean condicion, String mensaje) {
        if (!condicion) throw new AssertionError(mensaje);
    }

    private void verificarPrivacidad(List<MesaWebSocketTest.Conexion> conexiones, List<String> ids,
            String[] nombres, Partida partida, String receptor, int cantidad) {
        int indice = ids.indexOf(receptor);
        var propios = entradas(conexiones.get(indice).ultimo("robos-mazo:"));
        var cartas = propios.stream().filter(e -> e[0].equals("PROPIO") && e[2].equals(nombres[indice])).toList();
        exigir(cartas.size() == cantidad, "Cantidad correcta para el receptor");
        for (var propia : cartas) {
            String idCarta = propia[3];
            exigir(!propia[1].equals(idCarta), "La identidad visual no es la de la carta");
            exigir(partida.getManoDe(receptor).stream().anyMatch(c -> c.identificador().equals(idCarta)), "Carta realmente recibida");
            for (int j = 0; j < conexiones.size(); j++) if (j != indice) {
                var observadas = entradas(conexiones.get(j).ultimo("robos-mazo:"));
                var oculta = observadas.stream().filter(e -> e[1].equals(propia[1])).findFirst().orElseThrow();
                exigir(oculta.length == 3 && oculta[0].equals("OCULTO"), "Solo nonce y nombre para rivales");
                exigir(oculta[2].equals(nombres[indice]), "Destino público correcto");
                exigir(!conexiones.get(j).ultimo("robos-mazo:").contains(idCarta), "No filtra UUID ajeno");
            }
        }
    }

    private List<String[]> entradas(String mensaje) {
        String[] campos = mensaje.split("\n");
        List<String[]> eventos = new ArrayList<>();
        for (int i = 1; i < campos.length;) {
            int largo = campos[i].equals("PROPIO") ? 7 : 3;
            exigir(i + largo <= campos.length, "Evento completo");
            eventos.add(java.util.Arrays.copyOfRange(campos, i, i + largo));
            i += largo;
        }
        return eventos;
    }

    private void terminar(JuegoWebSocket ws, Partida partida, List<String> ids,
            List<MesaWebSocketTest.Conexion> conexiones) throws Exception {
        String actual = partida.getJugadorDeTurno();
        List<Carta> mano = partida.getManoDe(actual);
        String descarte = mano.stream().limit(Math.max(0, mano.size() - 4))
                .map(Carta::identificador).collect(java.util.stream.Collectors.joining(","));
        ws.handleTextMessage(conexiones.get(ids.indexOf(actual)).sesion, new TextMessage("terminar-turno:" + descarte));
    }

    @Test
    void publicaRobosPrivadosYOcultosIncluidoElBeneficioDeArbol() throws Exception {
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
        String primero = partida.getJugadorDeTurno();
        // Todos reciben su reparto inicial; Papá Noel además roba por su primer turno.
        exigir(entradas(conexiones.getFirst().ultimo("robos-mazo:")).size() == 18, "16 iniciales más 2 de turno");
        for (String id : ids) verificarPrivacidad(conexiones, ids, nombres, partida, id, id.equals(primero) ? 6 : 4);
        long antes = conexiones.getFirst().mensajes.stream().filter(m -> m.startsWith("robos-mazo:")).count();
        ws.actualizarTurnos();
        exigir(conexiones.getFirst().mensajes.stream().filter(m -> m.startsWith("robos-mazo:")).count() == antes, "El reloj no repite los robos");

        // Equipo real, con fixture de la carta necesaria para probar el beneficio.
        var campo = Partida.class.getDeclaredField("manosPorJugador");
        campo.setAccessible(true);
        @SuppressWarnings("unchecked")
        var manos = (Map<String, List<Carta>>) campo.get(partida);
        manos.get(primero).add(new Carta("arbol-fixture", TipoCarta.ARBOL_NAVIDENO));
        ws.handleTextMessage(conexiones.get(ids.indexOf(primero)).sesion, new TextMessage("equipar-carta:arbol-fixture"));
        terminar(ws, partida, ids, conexiones);
        verificarPrivacidad(conexiones, ids, nombres, partida, partida.getJugadorDeTurno(), 2);
        for (int i = 0; i < 3; i++) terminar(ws, partida, ids, conexiones);
        exigir(partida.getJugadorDeTurno().equals(primero), "Volvió el turno del dueño del equipo");
        verificarPrivacidad(conexiones, ids, nombres, partida, primero, 3);

        var reconexion = new MesaWebSocketTest.Conexion("ws://localhost/ws?sala=" + sala + "&accion=reconectar&identificador=" + primero);
        ws.afterConnectionEstablished(reconexion.sesion);
        exigir(reconexion.ultimo("robos-mazo:") == null, "Reconectar no reproduce robos históricos");
        exigir(reconexion.ultimo("mano:").split("\n").length == partida.getManoDe(primero).size() * 4, "Recupera la mano real completa");
    }
}
