package com.icarucci.caosennochebuena.websocket;

import java.io.IOException;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.time.Duration;

import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.util.UriComponentsBuilder;
import org.springframework.scheduling.annotation.Scheduled;

import com.icarucci.caosennochebuena.modelo.Habilidad;
import com.icarucci.caosennochebuena.modelo.Partida;
import com.icarucci.caosennochebuena.modelo.ResultadoPartida;
import com.icarucci.caosennochebuena.modelo.Rol;
import com.icarucci.caosennochebuena.servicio.RegistroSalas;
import com.icarucci.caosennochebuena.modelo.AtaquePendiente;
import com.icarucci.caosennochebuena.modelo.MensajeSala;
import com.icarucci.caosennochebuena.modelo.TipoCarta;
import com.icarucci.caosennochebuena.modelo.CategoriaCarta;
import com.icarucci.caosennochebuena.modelo.EleccionPendiente;




@Component
public class JuegoWebSocket extends TextWebSocketHandler {

    private static final int MIN_JUGADORES = 4;
    private static final int MAX_JUGADORES = 8;
    // Tiempo que conservamos una sala sin jugadores conectados.
    private static final long TIEMPO_SIN_CONEXIONES =
            Duration.ofMinutes(5).toNanos();

    // Guarda desde cuándo cada sala está sin conexiones.
    // Usamos nanoTime para medir tiempo transcurrido sin depender
    // de los cambios de fecha u hora del servidor.
    private final Map<String, Long> sinConexionesDesde = new LinkedHashMap<>();
    private final RegistroSalas registroSalas;

    // La clave identifica al jugador aunque cambie su conexión.
    // El orden de ingreso se usa para elegir al anfitrión en el lobby.
    private final Map<String, Jugador> jugadores = new LinkedHashMap<>();
    // El asiento público de la ronda sobrevive al cierre definitivo del acceso.
    // No conservamos aquí conexiones ni roles: solo el nombre original.
    private final Map<String, Map<String, String>> nombresPorPartida = new LinkedHashMap<>();
    // Solo el servidor conserva la relación entre ejemplares privados y dueños.
    // Al descartar, publica únicamente las cartas que ya pasaron a ser visibles.
    private record EstadoVisualDescartes(Map<String, String> duenos, Map<String, String> equipos, long secuencia) {}
    private final Map<String, EstadoVisualDescartes> estadoVisualDescartes = new LinkedHashMap<>();
    private record DefensaConfirmada(String tipo, String ataque, String jugador) {}
    private final Map<String, List<DefensaConfirmada>> defensasPorPublicar = new LinkedHashMap<>();
    private final Map<String, String> ultimaBolaPublicada = new LinkedHashMap<>();
    private final Map<String, Long> secuenciaCombateVisual = new LinkedHashMap<>();
    private record RoboVisual(String idVisual, Partida.RoboMazoConfirmado robo) {}
    private final Map<String, Long> secuenciaRobosVisual = new LinkedHashMap<>();
    private final Map<String, Long> secuenciaTransferenciasVisual = new LinkedHashMap<>();



    // Permite avisar de la expulsión aunque ese jugador estuviera desconectado.
    private final Map<String, String> salaPorIdentificadorExpulsado = new LinkedHashMap<>();
    // Conservamos conversaciones y eventos en una misma lista por sala.
    // Las operaciones se realizan desde los métodos sincronizados del handler.
    private final Map<String, List<MensajeSala>> mensajesPorSala = new LinkedHashMap<>();

    public JuegoWebSocket(RegistroSalas registroSalas) {
        this.registroSalas = registroSalas;
    }

    @Override
    public synchronized void afterConnectionEstablished(WebSocketSession conexion)
            throws IOException {
        URI uri = conexion.getUri();

        if (uri == null) {
            conexion.close(CloseStatus.POLICY_VIOLATION);
            return;
        }

        var parametros = UriComponentsBuilder.fromUri(uri).build().getQueryParams();
        String codigoSala = parametros.getFirst("sala");

        if (codigoSala == null || !registroSalas.existe(codigoSala)) {
            conexion.close(CloseStatus.POLICY_VIOLATION);
            return;
        }

        String accion = parametros.getFirst("accion");
        if (accion != null) {
            recuperarSesion(conexion, codigoSala, parametros.getFirst("identificador"), accion);
            return;
        }

        // Las conexiones nuevas entran al lobby. Una partida iniciada requiere
        // un identificador que ya pertenezca a esa partida.
        if (registroSalas.estaIniciada(codigoSala)) {
            conexion.close(new CloseStatus(4010, "Partida iniciada"));
            return;
        }

        String nombreCodificado = parametros.getFirst("nombre");
        String nombre = nombreCodificado == null ? ""
                : URLDecoder.decode(nombreCodificado, StandardCharsets.UTF_8).strip();

        if (!textoValido(nombre, 20)) {
            conexion.close(new CloseStatus(4009, "Nombre invalido"));
            return;
        }

        // El nombre no sirve de contraseña. Aunque coincida, solo el navegador
        // que tiene el identificador original puede recuperar ese asiento.
        if (jugadoresEnSala(codigoSala).stream()
                .anyMatch(jugador -> jugador.nombre().equalsIgnoreCase(nombre))) {
            conexion.close(new CloseStatus(4012, "Nombre ocupado"));
            return;
        }

        // Los lugares reservados cuentan para el cupo, aunque se cierre un WebSocket.
        if (jugadoresEnSala(codigoSala).size() >= MAX_JUGADORES) {
            conexion.close(new CloseStatus(4008, "Sala llena"));
            return;
        }

        registrar(UUID.randomUUID().toString(), new Jugador(codigoSala, nombre, conexion));
        // Solo abandonamos la sala anterior después de aceptar la nueva conexión.
        if (conexion.isOpen()) {
            abandonarSalaAnterior(
                    parametros.getFirst("salaAnterior"),
                    parametros.getFirst("identificadorAnterior"),
                    codigoSala);
        }
    }

    private void abandonarSalaAnterior(String codigoAnterior, String identificadorAnterior, String codigoNuevo) {
        if (codigoAnterior == null || identificadorAnterior == null
                || codigoAnterior.equals(codigoNuevo)) {
            return;
        }

        Jugador anterior = jugadores.get(identificadorAnterior);

        // Verificamos el acceso anterior antes de retirar ese asiento.
        if (anterior == null || !codigoAnterior.equals(anterior.codigoSala())) {
            return;
        }

        // En la sala anterior queda registrado que liberó su lugar.
        registrarActividad(codigoAnterior,anterior.nombre() + " abandonó la sala para entrar a otra.");

        Partida partida = registroSalas.partidaDe(codigoAnterior);

        if (partida != null) {
            // Cambiar de sala cuenta como abandonar la partida anterior.
            partida.registrarAbandono(identificadorAnterior);
        }

        jugadores.remove(identificadorAnterior);
        cerrarConexion(
                anterior.conexion(),
                new CloseStatus(4011, "El jugador cambio de sala"));

        if (partida != null) {
            avisarPreparacionSala(codigoAnterior);
        }

        // Actualizamos los lugares ocupados y el anfitrión de la sala anterior.
        avisarJugadores(codigoAnterior);
    }

    private void recuperarSesion(WebSocketSession conexion, String codigoSala,
            String identificador, String accion) throws IOException {
        if (codigoSala.equals(salaPorIdentificadorExpulsado.get(identificador))) {
            conexion.close(new CloseStatus(4013, "Jugador expulsado"));
            return;
        }

        Jugador anterior = jugadores.get(identificador);
        if (anterior == null || !codigoSala.equals(anterior.codigoSala())) {
            conexion.close(CloseStatus.POLICY_VIOLATION);
            return;
        }

        if ("abandonar".equals(accion)) {
            // Registramos el abandono antes de evaluar si termina la partida.
            registrarActividad(
                    codigoSala,
                    anterior.nombre() + " abandonó la sala.");

            Partida partida = registroSalas.partidaDe(codigoSala);
            if (partida != null) {
                // Siempre comprobamos el resultado después de un abandono,
                // aunque todavía queden confirmaciones pendientes.
                partida.registrarAbandono(identificador);
                avisarPreparacionSala(codigoSala);
            }
            jugadores.remove(identificador);
            cerrarConexion(anterior.conexion(), new CloseStatus(4011, "Sala abandonada"));
            avisarJugadores(codigoSala);
            if (registroSalas.partidaDe(codigoSala) != null) avisarPreparacionSala(codigoSala);
            conexion.sendMessage(new TextMessage("sala-abandonada"));
            conexion.close(CloseStatus.NORMAL);
            return;
        }

        if (!"reconectar".equals(accion)) {
            conexion.close(CloseStatus.POLICY_VIOLATION);
            return;
        }

        // El jugador ya tiene un asiento. Solo se actualiza su conexión.
        registrar(identificador, anterior.conectar(conexion));
        cerrarConexion(anterior.conexion(), new CloseStatus(4011, "Conexion reemplazada"));
    }

    private void registrar(String identificador, Jugador jugador)throws IOException {

        // Comprobamos si ya tenía un asiento antes de actualizar su conexión.
        boolean reconexion = jugadores.containsKey(identificador);
        String codigoSala = jugador.codigoSala();

        // Estas confirmaciones son privadas.
        jugador.conexion().sendMessage(
                new TextMessage("identificador:" + identificador));
        jugador.conexion().sendMessage(new TextMessage("sala-confirmada"));

        jugadores.put(identificador, jugador);

        if (registroSalas.estaIniciada(codigoSala)) {
            enviar(jugador, "partida-iniciada");

            // Recuperamos únicamente el rol y el estado privado de este jugador.
            enviarRolPropio(identificador, jugador);
        }

        // Recuperamos el mismo historial tanto en el lobby como en la partida.
        String historial = mensajesPorSala
                .getOrDefault(codigoSala, List.of())
                .stream()
                .map(this::serializarMensajeSala)
                .collect(java.util.stream.Collectors.joining("\n"));

        enviar(jugador, "historial-sala:" + historial);

        // Lo registramos después del historial para evitar duplicarlo
        // en el navegador que acaba de ingresar.
        registrarActividad(
                codigoSala,
                jugador.nombre() + (reconexion
                        ? " se reconectó a la sala."
                        : " se unió a la sala."));

        avisarJugadores(codigoSala);
    }

    @Override
    public synchronized void afterConnectionClosed(
            WebSocketSession conexion, CloseStatus estado) {
        String identificador = buscarIdentificador(conexion);
        if (identificador == null) {
            return;
        }

        // Marcamos la desconexión y conservamos el asiento hasta que se abandone.
        // El cierre de una conexión que ya fue reemplazada se ignora arriba.
        Jugador jugador = jugadores.get(identificador);
        jugadores.put(identificador, jugador.conectar(null));

        // Perder la conexión no significa abandonar: conserva su asiento.
        registrarActividad(
                jugador.codigoSala(),
                jugador.nombre() + " perdió la conexión. Reconectando…");

        avisarJugadores(jugador.codigoSala());
    }

    @Override
    protected synchronized void handleTextMessage(WebSocketSession origen, TextMessage mensaje) {
        Jugador jugador = jugadores.get(buscarIdentificador(origen));
        if (jugador == null) {
            return;
        }

        String codigoSala = jugador.codigoSala();
        String texto = mensaje.getPayload();
        // El chat está disponible antes y después de iniciar la partida.
        // La identidad del autor se obtiene de su conexión.
        if (texto.startsWith("chat:")) {
            String contenido = texto.substring("chat:".length()).strip();

            // También impide saltos de línea que alterarían nuestro protocolo.
            if (textoValido(contenido, 200)) {
                registrarMensajeSala(
                        codigoSala,
                        MensajeSala.Tipo.CHAT,
                        jugador.nombre() + ": " + contenido);
            }

            // Un mensaje de chat nunca se procesa como una jugada.
            return;
        }

        // Después del inicio se procesan jugadas públicas.
        if (registroSalas.estaIniciada(codigoSala)) {
            Partida partida = registroSalas.partidaDe(codigoSala);
            String identificador = buscarIdentificador(origen);

        if (texto.startsWith("usar-habilidad:")) {
        // Tres líneas: habilidad, turno y nombre del objetivo.
        // La tercera línea queda vacía para habilidades sin objetivo.
        String[] datos = texto.substring("usar-habilidad:".length())
                .split("\n", -1);

        if (datos.length != 3) {
            enviarEstadoPreparacion(identificador, jugador);
            return;
        }

        Habilidad habilidadSolicitada;
        int turnoEsperado;

        try {
            habilidadSolicitada = Habilidad.valueOf(datos[0]);
            turnoEsperado = Integer.parseInt(datos[1]);
        } catch (IllegalArgumentException error) {
            enviarEstadoPreparacion(identificador, jugador);
            return;
        }

        String objetivo = null;

        if (!datos[2].isEmpty()) {
            // Resolvemos el nombre únicamente dentro de esta sala.
            // El autor de la solicitud siempre proviene de la conexión.
            objetivo = jugadores.entrySet().stream()
                    .filter(entrada ->
                            codigoSala.equals(
                                    entrada.getValue().codigoSala())
                            && datos[2].equals(
                                    entrada.getValue().nombre()))
                    .map(Map.Entry::getKey)
                    .findFirst()
                    .orElse(null);

            if (objetivo == null) {
                enviarEstadoPreparacion(identificador, jugador);
                return;
            }
        }

        if (partida.usarHabilidad(
                identificador,
                habilidadSolicitada,
                turnoEsperado,
                objetivo)) {

            // Todos reciben el ataque y los cambios públicos.
            avisarPreparacionSala(codigoSala);
        } else {
            // Una solicitud inválida no consume la activación.
            enviarEstadoPreparacion(identificador, jugador);
        }

        return;
    }    

            if (texto.startsWith("usar-apagon-navideno:")) {
                // Dos líneas: carta propia y ataque que se quiere cancelar.
                String[] datos = texto
                        .substring("usar-apagon-navideno:".length())
                        .split("\n", -1);

                if (datos.length != 2) {
                    enviarEstadoPreparacion(identificador, jugador);
                    return;
                }

                // El servidor conoce al autor para validar y consumir la carta,
                // pero no lo incorpora a los eventos públicos de Apagón.
                if (partida.usarApagonNavideno(
                        identificador,
                        datos[0],
                        datos[1])) {

                    // Actualizamos a todos después de cancelar y cambiar turno.
                    avisarPreparacionSala(codigoSala);
                } else {
                    // Una solicitud atrasada o inválida no consume la carta.
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }

            if (texto.startsWith("usar-guerra-de-nieve:")) {
                String identificadorCarta = texto.substring(
                        "usar-guerra-de-nieve:".length());

                // La identidad proviene de la conexión.
                // Partida valida la carta y comienza el recorrido.
                if (partida.usarGuerraDeNieve(
                        identificador, identificadorCarta)) {

                    avisarPreparacionSala(codigoSala);
                } else {
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }

            if (texto.startsWith("usar-amigo-invisible:")) {
                String identificadorCarta = texto.substring(
                        "usar-amigo-invisible:".length());

                if (partida.usarAmigoInvisible(
                        identificador, identificadorCarta)) {

                    avisarPreparacionSala(codigoSala);
                } else {
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }

            if (texto.startsWith("elegir-cartas-eleccion:")) {
                // Dos líneas: elección vigente y cartas elegidas.
                // Varias cartas se separarían por comas.
                String[] datos = texto
                        .substring("elegir-cartas-eleccion:".length())
                        .split("\n", -1);

                if (datos.length != 2) {
                    enviarEstadoPreparacion(identificador, jugador);
                    return;
                }

                List<String> seleccion = datos[1].isEmpty()
                        ? List.of()
                        : List.of(datos[1].split(",", -1));

                // La identidad proviene de la conexión.
                // Partida comprueba dueño, identificador y plazo;
                // el efecto comprueba las opciones y la cantidad.
                if (partida.seleccionarCartasDeEleccion(
                        identificador, datos[0], seleccion)) {

                    avisarPreparacionSala(codigoSala);
                } else {
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }

            if (texto.startsWith("elegir-destinatario-eleccion:")) {
                // Dos líneas: elección vigente y nombre del destinatario.
                String[] datos = texto
                        .substring("elegir-destinatario-eleccion:".length())
                        .split("\n", -1);

                if (datos.length != 2) {
                    enviarEstadoPreparacion(identificador, jugador);
                    return;
                }

                // No enviamos ni aceptamos identificadores de acceso ajenos
                // como forma de seleccionar jugadores desde la interfaz.
                String destinatario = jugadores.entrySet().stream()
                        .filter(entrada ->
                                codigoSala.equals(
                                        entrada.getValue().codigoSala())
                                && datos[1].equals(
                                        entrada.getValue().nombre()))
                        .map(Map.Entry::getKey)
                        .findFirst()
                        .orElse(null);

                if (destinatario != null
                        && partida.seleccionarDestinatarioDeEleccion(
                                identificador,
                                datos[0],
                                destinatario)) {

                    avisarPreparacionSala(codigoSala);
                } else {
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }

            if (texto.startsWith("usar-carta-al-polo-norte:")) {
                String identificadorCarta = texto.substring(
                        "usar-carta-al-polo-norte:".length());

                // La identidad proviene de la conexión.
                // Partida comprueba turno, plazo y propiedad de la carta.
                if (partida.usarCartaAlPoloNorte(
                        identificador, identificadorCarta)) {

                    // Cada participante recupera su mano privada actualizada.
                    // También se actualizan cantidades, mazo y actividad.
                    avisarPreparacionSala(codigoSala);
                } else {
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }

            if (texto.startsWith("usar-te-guarde-un-plato:")) {
                // Tres líneas: acción propia, comida propia y objetivo.
                String[] datos = texto
                        .substring("usar-te-guarde-un-plato:".length())
                        .split("\n", -1);

                if (datos.length != 3) {
                    enviarEstadoPreparacion(identificador, jugador);
                    return;
                }

                // Resolvemos el objetivo únicamente dentro de esta sala.
                String objetivo = jugadores.entrySet().stream()
                        .filter(entrada ->
                                codigoSala.equals(
                                        entrada.getValue().codigoSala())
                                && datos[2].equals(
                                        entrada.getValue().nombre()))
                        .map(Map.Entry::getKey)
                        .findFirst()
                        .orElse(null);

                if (objetivo != null
                        && partida.usarTeGuardeUnPlato(
                                identificador,
                                datos[0],
                                datos[1],
                                objetivo)) {

                    // Actualizamos mano, descarte, vidas y actividad.
                    avisarPreparacionSala(codigoSala);
                } else {
                    // Una combinación inválida no consume ninguna carta.
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }

            if (texto.startsWith("usar-carbon:")) {
                // Dos líneas: carta propia y nombre del objetivo.
                String[] datos = texto.substring("usar-carbon:".length())
                        .split("\n", -1);

                if (datos.length != 2) {
                    enviarEstadoPreparacion(identificador, jugador);
                    return;
                }

                // Buscamos al objetivo únicamente dentro de esta sala.
                String objetivo = jugadores.entrySet().stream()
                        .filter(entrada ->
                                codigoSala.equals(
                                        entrada.getValue().codigoSala())
                                && datos[1].equals(
                                        entrada.getValue().nombre()))
                        .map(Map.Entry::getKey)
                        .findFirst()
                        .orElse(null);

                // Partida comprueba turno, carta propia y mano del objetivo.
                if (objetivo != null
                        && partida.usarCarbon(
                                identificador, datos[0], objetivo)) {

                    // Actualizamos manos, cantidades, descarte y actividad.
                    avisarPreparacionSala(codigoSala);
                } else {
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }

            if (texto.startsWith("usar-intercambio-de-regalos:")) {
                // Dos líneas: identificador de la carta y nombre del objetivo.
                String[] datos = texto
                        .substring("usar-intercambio-de-regalos:".length())
                        .split("\n", -1);

                if (datos.length != 2) {
                    enviarEstadoPreparacion(identificador, jugador);
                    return;
                }

                // Resolvemos el objetivo dentro de la misma sala.
                // Su identificador de reconexión permanece privado.
                String objetivo = jugadores.entrySet().stream()
                        .filter(entrada ->
                                codigoSala.equals(
                                        entrada.getValue().codigoSala())
                                && datos[1].equals(
                                        entrada.getValue().nombre()))
                        .map(Map.Entry::getKey)
                        .findFirst()
                        .orElse(null);

                if (objetivo != null
                        && partida.usarIntercambioDeRegalos(
                                identificador, datos[0], objetivo)) {

                    // Cada participante recibe únicamente su mano actual.
                    // También actualizamos cantidades y actividad pública.
                    avisarPreparacionSala(codigoSala);
                } else {
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }

            if (texto.startsWith("usar-regalo-equivocado:")) {
                String identificadorCarta = texto.substring(
                        "usar-regalo-equivocado:".length());

                // La identidad se obtiene de la conexión.
                // Partida valida turno, plazo, propiedad y cantidad de cartas.
                if (partida.usarRegaloEquivocado(
                        identificador, identificadorCarta)) {

                    // Publicamos los eventos y actualizamos mano,
                    // cantidades, mazo y descarte.
                    avisarPreparacionSala(codigoSala);
                } else {
                    // Una solicitud rechazada recupera el estado real.
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }

            if (texto.startsWith("usar-carta-contra-equipo:")) {
                // Recibimos dos líneas: carta propia y nombre del objetivo.
                String[] datos = texto
                        .substring("usar-carta-contra-equipo:".length())
                        .split("\n", -1);

                if (datos.length != 2) {
                    enviarEstadoPreparacion(identificador, jugador);
                    return;
                }

                // Resolvemos el objetivo únicamente dentro de esta sala.
                // No compartimos sus identificadores de reconexión.
                String objetivo = jugadores.entrySet().stream()
                        .filter(entrada ->
                                codigoSala.equals(
                                        entrada.getValue().codigoSala())
                                && datos[1].equals(
                                        entrada.getValue().nombre()))
                        .map(Map.Entry::getKey)
                        .findFirst()
                        .orElse(null);

                // Partida valida turno, carta, participantes y equipo activo.
                if (objetivo != null
                        && partida.usarCartaContraEquipo(
                                identificador, datos[0], objetivo)) {

                    avisarPreparacionSala(codigoSala);
                } else {
                    // No consumimos la carta si la solicitud es rechazada.
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }

            if (texto.startsWith("equipar-carta:")) {
                String identificadorCarta =
                        texto.substring("equipar-carta:".length());

                // Partida valida la carta, el turno y el plazo.
                // La identidad del jugador proviene de la conexión.
                if (partida.equiparCarta(identificador, identificadorCarta)) {
                    // Actualizamos manos, descarte, equipos y actividad.
                    avisarPreparacionSala(codigoSala);
                } else {
                    // Libera la pose de espera si Java rechaza equipar.
                    enviar(jugador, "equipar-rechazado:" + identificadorCarta);
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }

            if (texto.startsWith("usar-comida:")) {
                String identificadorCarta =
                        texto.substring("usar-comida:".length());

                // La identidad se obtiene de la conexión.
                // Partida comprueba turno, plazo, propiedad de la carta
                // y que alguien pueda recuperar vidas.
                if (partida.usarComida(identificador, identificadorCarta)) {
                    // Publicamos la actividad y actualizamos manos,
                    // descarte y vidas de todos los participantes.
                    avisarPreparacionSala(codigoSala);
                } else {
                    // Ante una solicitud inválida, recuperamos
                    // el estado real de quien la envió.
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }
            if ("terminar-turno".equals(texto)|| texto.startsWith("terminar-turno:")) {

                // Los clientes pueden enviar los identificadores de las cartas
                // elegidas para descartar, separados por comas.
                String seleccion = texto.startsWith("terminar-turno:")
                        ? texto.substring("terminar-turno:".length())
                        : "";

                List<String> cartasADescartar = seleccion.isEmpty()
                        ? List.of()
                        : List.of(seleccion.split(",", -1));

                // Partida valida el turno, la propiedad de las cartas
                // y que se descarte exactamente la cantidad necesaria.
                if (partida.terminarTurno(identificador, cartasADescartar)) {
                    avisarPreparacionSala(codigoSala);
                } else {
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }
            if (texto.startsWith("lanzar-bola:")) {
                // El navegador envía la carta propia y el nombre del objetivo.
                // El atacante siempre se obtiene de la conexión, no del mensaje.
                String[] datos = texto.substring("lanzar-bola:".length())
                        .split("\n", -1);

                if (datos.length != 2) {
                    enviarEstadoPreparacion(identificador, jugador);
                    return;
                }

                // Resolvemos el nombre únicamente entre los jugadores de esta sala.
                // No enviamos los identificadores de acceso de otros jugadores.
                String objetivo = jugadores.entrySet().stream()
                        .filter(entrada ->
                                codigoSala.equals(entrada.getValue().codigoSala())
                                && datos[1].equals(entrada.getValue().nombre()))
                        .map(Map.Entry::getKey)
                        .findFirst()
                        .orElse(null);

                if (objetivo != null
                        && partida.lanzarBolaDeNieve(
                                identificador, datos[0], objetivo)) {
                    avisarPreparacionSala(codigoSala);
                } else {
                    // Reenviamos el estado real si el ataque fue rechazado.
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }

            if (texto.startsWith("responder-ataque:")) {
                // Recibimos el identificador del ataque y el de la defensa.
                // Una segunda línea vacía significa aceptar el daño.
                String[] datos = texto.substring("responder-ataque:".length())
                        .split("\n", -1);

                if (datos.length != 2) {
                    enviarEstadoPreparacion(identificador, jugador);
                    return;
                }

                // Capturamos la carta antes de consumirla; no publicamos nada
                // hasta que Partida acepte la respuesta exacta a este ataque.
                var defensa = partida.getManoDe(identificador).stream()
                        .filter(c -> c.identificador().equals(datos[1]))
                        .findFirst().orElse(null);
                if (partida.responderAtaque(identificador, datos[0], datos[1])) {
                    if (defensa != null && (defensa.tipo() == TipoCarta.ESQUIVAR
                            || defensa.tipo() == TipoCarta.DEVOLVER)) {
                        defensasPorPublicar.computeIfAbsent(codigoSala, k -> new ArrayList<>())
                                .add(new DefensaConfirmada(defensa.tipo().name(), datos[0], jugador.nombre()));
                    }
                    avisarPreparacionSala(codigoSala);
                } else {
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }
            if (texto.startsWith("elegir-habilidad:")) {
                String nombreHabilidad = texto.substring("elegir-habilidad:".length());

                try {
                    Habilidad habilidad = Habilidad.valueOf(nombreHabilidad);

                    // Partida valida la etapa, las opciones asignadas y que no haya elegido antes.
                    partida.elegirHabilidad(identificador, habilidad);

                    // Todos reciben su estado privado actualizado al confirmar una elección.
                    avisarPreparacionSala(codigoSala);
                } catch (IllegalArgumentException error) {
                    // Si el identificador no existe, conservamos el estado actual.
                    enviarEstadoPreparacion(identificador, jugador);
                }

                return;
            }

            if ("confirmar-rol".equals(texto)) {
                // Cada jugador confirma su propio rol.
                // Partida evita contar dos veces al mismo jugador.
                partida.confirmarRol(identificador);
                enviarEstadoPreparacion(identificador, jugador);

                if (partida.getFase() == Partida.Fase.ELECCION_DE_HABILIDAD) {
                    // Actualizamos la etapa y las opciones privadas de quienes siguen en la sala.
                    avisarPreparacionSala(codigoSala);
                }
            }

            // Durante estas etapas, el servidor espera las confirmaciones.
            return;
        }

        // En el lobby se aceptan mensajes de chat y acciones del anfitrión.
        if (texto.startsWith("expulsar:")) {
            expulsarJugador(jugador, texto.substring("expulsar:".length()));
        } else if ("iniciar-partida".equals(texto)
            && buscarAnfitrion(codigoSala) == jugador
            && contarConectados(codigoSala) >= MIN_JUGADORES) {
            iniciarPartida(codigoSala);
            }
    }

    private void iniciarPartida(String codigoSala) {
        // El reparto incluye a quienes tienen un asiento reservado en la sala.
        List<String> participantes = jugadores.entrySet().stream()
                .filter(entrada -> codigoSala.equals(entrada.getValue().codigoSala()))
                .map(Map.Entry::getKey)
                .toList();

        if (!registroSalas.iniciar(codigoSala, participantes)) {
            return;
        }

        Map<String, String> nombres = new LinkedHashMap<>();
        for (String id : participantes) nombres.put(id, jugadores.get(id).nombre());
        nombresPorPartida.put(codigoSala, Map.copyOf(nombres));

        registrarActividad(codigoSala,"Comenzó la partida. Los jugadores están confirmando sus roles.");
        enviarASala(codigoSala, "partida-iniciada");

        for (String identificador : participantes) {
            enviarRolPropio(identificador, jugadores.get(identificador));
        }

        avisarJugadores(codigoSala);
    }

    private void enviarTurnoPropio(String identificador, Jugador jugador) {
        Partida partida = registroSalas.partidaDe(jugador.codigoSala());

        if (partida == null || partida.getFase() != Partida.Fase.EN_JUEGO) {
            return;
        }

        String identificadorDeTurno = partida.getJugadorDeTurno();
        Jugador jugadorDeTurno = jugadores.get(identificadorDeTurno);

        if (jugadorDeTurno == null) {
            return;
        }

        boolean pausado = partida.estaTurnoPausado();

        // No permitimos terminar voluntariamente con un ataque
        // o una elección pendiente.
        boolean puedeFinalizar =
                identificador.equals(identificadorDeTurno)
                && !pausado
                && !partida.hayEleccionPendiente();

        // Conservamos las primeras cuatro líneas del mensaje anterior
        // y agregamos el permiso de ataque y el estado de pausa.
        enviar(jugador, "turno:"
                + partida.getNumeroDeTurno() + "\n"
                + jugadorDeTurno.nombre() + "\n"
                + puedeFinalizar + "\n"
                + partida.getSegundosRestantesDelTurno() + "\n"
                + partida.puedeLanzarBolaDeNieve(identificador) + "\n"
                + pausado);
    }

    private void enviarEstadoCartas(String identificador, Jugador jugador) {
        Partida partida = registroSalas.partidaDe(jugador.codigoSala());

        // Todavía no repartimos durante la preparación.
        if (partida == null || partida.getOrdenDeTurnos().isEmpty()) {
            return;
        }

        // Solo enviamos el contenido de la mano al dueño de esta conexión.
        // Cada carta ocupa cuatro líneas: identificador, tipo, nombre y categoría.
        String mano = partida.getManoDe(identificador).stream()
                .map(carta -> carta.identificador() + "\n"
                        + carta.tipo().name() + "\n"
                        + carta.tipo().getNombre() + "\n"
                        + carta.tipo().getCategoria().name())
                .collect(java.util.stream.Collectors.joining("\n"));

        enviar(jugador, "mano:" + mano);

        // Las cantidades son públicas; las cartas de los demás no se envían.
        String cantidades = partida.getOrdenDeTurnos().stream()
                .map(id -> nombreParaActividad(jugador.codigoSala(), id) + "\n"
                        + partida.getCantidadCartasDe(id))
                .collect(java.util.stream.Collectors.joining("\n"));

        enviar(jugador, "cantidades-cartas:" + cantidades);

        enviar(jugador, "mazo:"
                + partida.getCantidadCartasEnMazo() + "\n"
                + partida.getCantidadCartasEnDescarte());

        // Extensiones compatibles: el cliente clásico ignora estos mensajes.
        enviar(jugador, "version-mesa:5");
        enviar(jugador, "descarte-superior:" + partida.getUltimaDescartada()
                .map(this::serializarCartaPublica).orElse(""));
    }

    // Formato compartido por la mano propia y las cartas ya visibles en la mesa.
    private String serializarCartaPublica(com.icarucci.caosennochebuena.modelo.Carta carta) {
        return carta.identificador() + "\n" + carta.tipo().name() + "\n"
                + carta.tipo().getNombre() + "\n" + carta.tipo().getCategoria().name();
    }

    private void enviarEstadoEquipamiento(String identificador, Jugador jugador, Partida partida) {

        // Cada jugador recibe únicamente los identificadores
        // de sus propias cartas que puede equipar.
        String disponibles = partida.getManoDe(identificador).stream()
                .filter(carta ->
                        partida.puedeEquiparCarta(
                                identificador, carta.identificador()))
                .map(carta -> carta.identificador())
                .collect(java.util.stream.Collectors.joining("\n"));

        enviar(jugador, "equipos-disponibles:" + disponibles);

        // Los equipos activos son públicos.
        // Cada grupo contiene dos líneas: jugador y nombre del equipo.
        List<String> equiposPublicos = new ArrayList<>();
        List<String> detallesPublicos = new ArrayList<>();

        for (var entrada : jugadores.entrySet()) {
            Jugador participante = entrada.getValue();

            if (!jugador.codigoSala().equals(participante.codigoSala())) {
                continue;
            }

            var equipo = partida.getEquipoDe(entrada.getKey());

            if (equipo != null) {
                equiposPublicos.add(participante.nombre());
                equiposPublicos.add(equipo.tipo().getNombre());
                detallesPublicos.add(participante.nombre() + "\n" + serializarCartaPublica(equipo));
            }
        }

        // Enviamos la lista completa, incluso vacía, para que la interfaz
        // también pueda quitar los equipos que dejaron de estar activos.
        enviar(jugador, "equipos:" + String.join("\n", equiposPublicos));
        enviar(jugador, "equipos-detalle:" + String.join("\n", detallesPublicos));

        // Cada combinación ocupa dos líneas:
        // identificador de una carta propia y nombre del objetivo permitido.
        List<String> accionesDisponibles = new ArrayList<>();

        for (var carta : partida.getManoDe(identificador)) {
            for (var entrada : jugadores.entrySet()) {
                Jugador posibleObjetivo = entrada.getValue();

                if (!jugador.codigoSala().equals(
                        posibleObjetivo.codigoSala())) {
                    continue;
                }

                if (partida.puedeUsarCartaContraEquipo(
                        identificador,
                        carta.identificador(),
                        entrada.getKey())) {

                    accionesDisponibles.add(carta.identificador());
                    accionesDisponibles.add(posibleObjetivo.nombre());
                }
            }
        }

        // La lista vacía también se envía para retirar permisos anteriores.
        enviar(
                jugador,
                "acciones-equipo-disponibles:"
                        + String.join("\n", accionesDisponibles));
    }

    private void enviarPlatosDisponibles(
            String identificador, Jugador jugador, Partida partida) {

        List<String> combinaciones = new ArrayList<>();
        var mano = partida.getManoDe(identificador);

        for (var accion : mano) {
            if (accion.tipo() != TipoCarta.TE_GUARDE_UN_PLATO) {
                continue;
            }

            for (var comida : mano) {
                if (comida.tipo().getCategoria() != CategoriaCarta.COMIDA) {
                    continue;
                }

                for (var entrada : jugadores.entrySet()) {
                    Jugador posibleObjetivo = entrada.getValue();

                    if (!jugador.codigoSala().equals(
                            posibleObjetivo.codigoSala())) {
                        continue;
                    }

                    // Partida decide si la comida es individual
                    // y si el objetivo puede recuperar vidas.
                    if (partida.puedeUsarTeGuardeUnPlato(
                            identificador,
                            accion.identificador(),
                            comida.identificador(),
                            entrada.getKey())) {

                        // Cada combinación ocupa tres líneas.
                        combinaciones.add(accion.identificador());
                        combinaciones.add(comida.identificador());
                        combinaciones.add(posibleObjetivo.nombre());
                    }
                }
            }
        }

        // Solo contiene cartas propias y nombres públicos.
        // Una lista vacía permite retirar permisos anteriores.
        enviar(
                jugador,
                "platos-disponibles:" + String.join("\n", combinaciones));
    }

    private void enviarEstadoAcciones(
            String identificador, Jugador jugador, Partida partida) {

        // Solo enviamos identificadores de cartas propias utilizables.
        // Una lista vacía también permite retirar permisos anteriores.
        String regalosDisponibles = partida.getManoDe(identificador).stream()
                .filter(carta ->
                        partida.puedeUsarRegaloEquivocado(
                                identificador, carta.identificador()))
                .map(carta -> carta.identificador())
                .collect(java.util.stream.Collectors.joining("\n"));

        enviar(jugador,"regalos-equivocados-disponibles:" + regalosDisponibles);

        // Cada combinación ocupa dos líneas:
        // carta propia y nombre de un objetivo permitido.
        List<String> intercambiosDisponibles = new ArrayList<>();

        for (var carta : partida.getManoDe(identificador)) {
            for (var entrada : jugadores.entrySet()) {
                Jugador posibleObjetivo = entrada.getValue();

                if (!jugador.codigoSala().equals(
                        posibleObjetivo.codigoSala())) {
                    continue;
                }

                if (partida.puedeUsarIntercambioDeRegalos(
                        identificador,
                        carta.identificador(),
                        entrada.getKey())) {

                    intercambiosDisponibles.add(carta.identificador());
                    intercambiosDisponibles.add(posibleObjetivo.nombre());
                }
            }
        }

        // Incluso vacía, la lista permite retirar permisos anteriores.
        enviar(jugador,"intercambios-disponibles:"+ String.join("\n", intercambiosDisponibles));

        // Cada combinación contiene una carta propia y un objetivo válido.
        List<String> carbonesDisponibles = new ArrayList<>();

        for (var carta : partida.getManoDe(identificador)) {
            for (var entrada : jugadores.entrySet()) {
                Jugador posibleObjetivo = entrada.getValue();

                if (!jugador.codigoSala().equals(
                        posibleObjetivo.codigoSala())) {
                    continue;
                }

                if (partida.puedeUsarCarbon(
                        identificador,
                        carta.identificador(),
                        entrada.getKey())) {

                    carbonesDisponibles.add(carta.identificador());
                    carbonesDisponibles.add(posibleObjetivo.nombre());
                }
            }
        }

        // Una lista vacía retira los permisos anteriores de la interfaz.
        enviar(jugador,"carbones-disponibles:"+ String.join("\n", carbonesDisponibles));
        // Conservamos separado el armado de combinaciones de esta carta.
        enviarPlatosDisponibles(identificador, jugador, partida);
        // Solo enviamos identificadores de cartas propias utilizables.
        String cartasPoloDisponibles = partida.getManoDe(identificador).stream()
                .filter(carta ->
                        partida.puedeUsarCartaAlPoloNorte(
                                identificador, carta.identificador()))
                .map(carta -> carta.identificador())
                .collect(java.util.stream.Collectors.joining("\n"));

        enviar(jugador,"cartas-polo-disponibles:" + cartasPoloDisponibles);

        String amigosDisponibles = partida.getManoDe(identificador).stream()
                .filter(carta ->
                        partida.puedeUsarAmigoInvisible(
                                identificador, carta.identificador()))
                .map(carta -> carta.identificador())
                .collect(java.util.stream.Collectors.joining("\n"));

        enviar(
                jugador,
                "amigos-invisibles-disponibles:" + amigosDisponibles);
        
        String guerrasDisponibles = partida.getManoDe(identificador).stream()
                .filter(carta ->
                        partida.puedeUsarGuerraDeNieve(
                                identificador, carta.identificador()))
                .map(carta -> carta.identificador())
                .collect(java.util.stream.Collectors.joining("\n"));

        // La lista vacía también retira permisos de la interfaz.
        enviar(
                jugador,
                "guerras-disponibles:" + guerrasDisponibles);

        // Estos permisos pueden existir aunque no sea el turno del jugador.
        // Solo contienen identificadores de sus propias cartas.
        String apagonesDisponibles = partida.getManoDe(identificador).stream()
                .filter(carta ->
                        partida.puedeUsarApagonNavideno(
                                identificador, carta.identificador()))
                .map(carta -> carta.identificador())
                .collect(java.util.stream.Collectors.joining("\n"));

        enviar(
                jugador,
                "apagones-disponibles:" + apagonesDisponibles);
    }

    private void enviarEstadoEleccion(
            String identificador, Jugador jugador, Partida partida) {

        // Solo informa la existencia de una elección, sin sus opciones.
        enviar(
                jugador,
                "eleccion-en-curso:" + partida.hayEleccionPendiente());

        // Esta consulta solo entrega el estado a quien debe responder.
        EleccionPendiente eleccion =
                partida.getEleccionPendienteDe(identificador);

        if (eleccion == null) {
            // También permite cerrar una elección ya resuelta en la interfaz.
            enviar(jugador, "eleccion:ninguna");
            return;
        }

        List<String> datos = new ArrayList<>();

        // Cabecera de cinco líneas.
        datos.add(eleccion.identificador());
        datos.add(eleccion.tipo().name());
        datos.add(eleccion.etapa().name());
        datos.add(String.join(",", eleccion.identificadoresSeleccionados()));
        datos.add(Integer.toString(eleccion.cartasReservadas().size()));

        // Cada opción ocupa cuatro líneas, como las cartas de la mano.
        for (var carta : eleccion.cartasReservadas()) {
            datos.add(carta.identificador());
            datos.add(carta.tipo().name());
            datos.add(carta.tipo().getNombre());
            datos.add(carta.tipo().getCategoria().name());
        }

        // Las líneas restantes contienen nombres de destinatarios válidos.
        // No enviamos sus identificadores de acceso.
        for (String destinatario
                : partida.getDestinatariosDeEleccion(identificador)) {

            Jugador candidato = jugadores.get(destinatario);

            if (candidato != null
                    && jugador.codigoSala().equals(candidato.codigoSala())) {
                datos.add(candidato.nombre());
            }
        }

        enviar(jugador, "eleccion:" + String.join("\n", datos));
    }

    private void enviarEstadoHabilidad(
            String identificador,
            Jugador jugador,
            Partida partida) {

        var estadoHabilidad =
                partida.getEstadoHabilidadActivable(identificador);

        if (estadoHabilidad == null) {
            enviar(jugador, "habilidad-activable:ninguna");
            return;
        }

        // Convertimos los identificadores internos en nombres públicos.
        String objetivos = estadoHabilidad.objetivos().stream()
                .map(jugadores::get)
                .filter(java.util.Objects::nonNull)
                .filter(objetivo ->
                        jugador.codigoSala().equals(objetivo.codigoSala()))
                .map(Jugador::nombre)
                .collect(java.util.stream.Collectors.joining("\n"));

        // Cinco datos de cabecera y luego los nombres de los objetivos.
        enviar(jugador, "habilidad-activable:"
                + estadoHabilidad.habilidad().name() + "\n"
                + estadoHabilidad.habilidad().getNombre() + "\n"
                + estadoHabilidad.numeroDeTurno() + "\n"
                + estadoHabilidad.puedeUsarse() + "\n"
                + estadoHabilidad.requiereObjetivo() + "\n"
                + objetivos);
    }

    private void enviarEstadoCombate(String identificador, Jugador jugador) {
        Partida partida = registroSalas.partidaDe(jugador.codigoSala());

        if (partida == null) {
            return;
        }
        // Actualiza los permisos y los recupera al reconectarse.
        enviarEstadoHabilidad(identificador, jugador, partida);

        // Recupera la elección al reconectar y actualiza sus etapas.
        enviarEstadoEleccion(identificador, jugador, partida);

        // Recuperamos los permisos al reconectar y cuando cambia el estado.
        enviarEstadoAcciones(identificador, jugador, partida);

        // Se recupera al reconectar y se actualiza junto al combate.
        enviarEstadoEquipamiento(identificador, jugador, partida);

        // Enviamos únicamente identificadores de comidas propias utilizables.
        // Una lista vacía significa que ninguna está habilitada actualmente.
        String comidasDisponibles = partida.getManoDe(identificador).stream()
                .filter(carta ->
                        carta.tipo().getCategoria()
                                == com.icarucci.caosennochebuena.modelo
                                        .CategoriaCarta.COMIDA)
                .filter(carta ->
                        partida.puedeUsarComida(
                                identificador, carta.identificador()))
                .map(carta -> carta.identificador())
                .collect(java.util.stream.Collectors.joining("\n"));

        enviar(jugador, "comidas-disponibles:" + comidasDisponibles);

        // Las vidas son públicas. No incluimos roles ni manos ajenas.
        String vidas = partida.getOrdenDeTurnos().stream()
                .map(id -> nombreParaActividad(jugador.codigoSala(), id) + "\n"
                        + (partida.estaFueraDeLaPartida(id) ? 0 : partida.getVidasDe(id)))
                .collect(java.util.stream.Collectors.joining("\n"));

        enviar(jugador, "vidas:" + vidas);

        AtaquePendiente ataque = partida.getAtaquePendiente();

        if (partida.getFase() != Partida.Fase.EN_JUEGO || ataque == null) {
            // Permite cerrar el panel de respuesta cuando se resuelve el ataque.
            enviar(jugador, "ataque:ninguno");
            return;
        }

        Jugador atacante = jugadores.get(ataque.atacante());
        Jugador objetivo = jugadores.get(ataque.objetivo());

        if (atacante == null || objetivo == null) {
            enviar(jugador, "ataque:ninguno");
            return;
        }

        int segundos = partida.getSegundosRestantesDeRespuesta();

        // Todos ven el ataque, pero solo el objetivo recibe permiso de respuesta.
        boolean puedeResponder =
            identificador.equals(ataque.objetivo())
            && !ataque.sinDefensaPropia()
            && !partida.estaEliminado(identificador)
            && segundos > 0;

        // El identificador corresponde al ataque, no al acceso de un jugador.
        enviar(jugador, "ataque:"
                + ataque.identificador() + "\n"
                + atacante.nombre() + "\n"
                + objetivo.nombre() + "\n"
                + segundos + "\n"
                + puedeResponder + "\n"
                + ataque.sinDefensaPropia());
    }


    private void enviarEstadoPreparacion(String identificador, Jugador jugador) {
        Partida partida = registroSalas.partidaDe(jugador.codigoSala());
        // Recuperamos las cartas al reconectar y después de cada cambio de estado.
        // Lo hacemos también al terminar para reflejar el descarte de un eliminado.
        enviarEstadoCartas(identificador, jugador);
        // Recuperamos también vidas y ataque al reconectarse.
        enviarEstadoCombate(identificador, jugador);

        // Informamos los nombres de quienes fueron eliminados.
        // Conservan su asiento y pueden seguir mirando la partida.
        String eliminados = partida.getOrdenDeTurnos().stream()
                .filter(partida::estaFueraDeLaPartida)
                .map(id -> nombreParaActividad(jugador.codigoSala(), id))
                .collect(java.util.stream.Collectors.joining("\n"));

        enviar(jugador, "jugadores-eliminados:" + eliminados);
        // Solo revelamos los roles de eliminados o abandonados de la ronda.
        String rolesRevelados = partida.getOrdenDeTurnos().stream()
                .filter(partida::estaFueraDeLaPartida)
                .map(id -> nombreParaActividad(jugador.codigoSala(), id) + "\n"
                        + partida.rolDe(id).getNombre())
                .collect(java.util.stream.Collectors.joining("\n"));

        enviar(jugador, "roles-revelados:" + rolesRevelados);
        if (partida.getFase() == Partida.Fase.TERMINADA) {
            // Cada jugador recibe el resultado junto con su propia condición de victoria.
            Rol rol = partida.rolDe(identificador);
            ResultadoPartida resultado = partida.getResultado();

            // El Arrepentido comparte la victoria según la mitad de la partida.
            // El turno cero corresponde a la preparación, antes de comenzar a jugar.
            boolean gano = switch (resultado) {
                case VICTORIA_PAPA_NOEL ->
                        rol == Rol.PAPA_NOEL
                        || rol == Rol.RODOLFO
                        || rol == Rol.ELFO
                        || (rol == Rol.ARREPENTIDO
                            && partida.getNumeroDeTurno() >= 13);

                case VICTORIA_LADRONES ->
                        rol == Rol.LADRON
                        || (rol == Rol.ARREPENTIDO
                            && partida.getNumeroDeTurno() <= 12);

                case VICTORIA_KRAMPUS -> rol == Rol.KRAMPUS;

                default -> false;
            };

            enviar(jugador, "partida-terminada:" + resultado.name() + "\n" + gano);
            return;
        }

        // El orden solo existe después de que todos eligieron su habilidad.
        // Enviamos los nombres en ese orden, sin revelar los roles privados.
        if (!partida.getOrdenDeTurnos().isEmpty()) {
            String nombresOrdenados = partida.getOrdenDeTurnos().stream()
                    .map(id -> nombreParaActividad(jugador.codigoSala(), id))
                    .collect(java.util.stream.Collectors.joining("\n"));

            enviar(jugador, "orden-turnos:" + nombresOrdenados);
        }
        enviar(jugador, "rol-confirmado:" + partida.confirmoRol(identificador));
        enviar(jugador, "fase:" + partida.getFase().name());
        // También recuperamos el turno y su tiempo real al reconectarse.
        enviarTurnoPropio(identificador, jugador);

        if (partida.getFase() == Partida.Fase.EN_JUEGO) {
            String habilidadesPublicas = partida.getOrdenDeTurnos().stream()
                    .filter(id -> partida.habilidadDe(id) != null)
                    .map(id -> nombreParaActividad(jugador.codigoSala(), id) + "\n"
                            + partida.habilidadDe(id).name() + "\n"
                            + partida.habilidadDe(id).getNombre() + "\n"
                            + partida.habilidadDe(id).getDescripcion())
                    .collect(java.util.stream.Collectors.joining("\n"));
            enviar(jugador, "habilidades-publicas:" + habilidadesPublicas);
        }

        Habilidad elegida = partida.habilidadDe(identificador);

        if (elegida != null) {
            // La habilidad elegida se recupera también después de completar la preparación.
            enviar(jugador, "habilidad-elegida:"
                    + elegida.name() + "\n"
                    + elegida.getNombre() + "\n"
                    + elegida.getDescripcion());
        } else if (partida.getFase() == Partida.Fase.ELECCION_DE_HABILIDAD) {
            String opciones = partida.opcionesDe(identificador).stream()
                    .map(habilidad -> habilidad.name() + "\n"
                            + habilidad.getNombre() + "\n"
                            + habilidad.getDescripcion())
                    .collect(java.util.stream.Collectors.joining("\n"));

            enviar(jugador, "opciones-habilidad:" + opciones);
        }
    }

    private void registrarActividad(String codigoSala, String texto) {
        // Las acciones del juego se incorporan al mismo historial que el chat.
        registrarMensajeSala(codigoSala, MensajeSala.Tipo.SISTEMA, texto);
    }

    private void registrarMensajeSala(
            String codigoSala, MensajeSala.Tipo tipo, String texto) {

        MensajeSala mensaje = new MensajeSala(tipo, texto);

        // Primero guardamos el mensaje; después lo enviamos a los conectados.
        mensajesPorSala.computeIfAbsent(
                codigoSala, clave -> new ArrayList<>()).add(mensaje);

        enviarASala(codigoSala, "mensaje-sala:" + serializarMensajeSala(mensaje));
    }

    private String serializarMensajeSala(MensajeSala mensaje) {
        // El navegador espera dos líneas: tipo y contenido.
        return mensaje.tipo().name() + "\n" + mensaje.texto();
    }

    private String nombreParaActividad(String codigoSala, String identificador) {
        Jugador jugador = jugadores.get(identificador);

        // Recuperamos el nombre público aun después de invalidar su acceso.
        return jugador != null ? jugador.nombre()
                : nombresPorPartida.getOrDefault(codigoSala, Map.of())
                        .getOrDefault(identificador, "Un jugador");
    }

    private void publicarEventosPendientes(String codigoSala, Partida partida) {
        for (Partida.EventoActividad evento : partida.retirarEventosPendientes()) {
            String texto = evento.descripcion();

            if (evento.jugador() != null) {
                texto = nombreParaActividad(codigoSala, evento.jugador()) + " " + texto;
            }

            if (evento.objetivo() != null) {
                texto += " " + nombreParaActividad(codigoSala, evento.objetivo()) + ".";
            }

            registrarActividad(codigoSala, texto);
        }
    }

    private void publicarDescartesConfirmados(String codigoSala, Partida partida) {
        EstadoVisualDescartes anterior = estadoVisualDescartes.get(codigoSala);
        Map<String, String> duenos = new LinkedHashMap<>();
        Map<String, String> equipos = new LinkedHashMap<>();
        List<String> colocados = new ArrayList<>();
        for (String id : partida.getOrdenDeTurnos()) {
            for (var carta : partida.getManoDe(id)) duenos.put(carta.identificador(), id);
            // Un equipo sigue perteneciendo al jugador aunque ya no esté en
            // su mano. Conservarlo permite animar reemplazos y desequipados.
            var equipo = partida.getEquipoDe(id);
            if (equipo != null) {
                duenos.put(equipo.identificador(), id);
                equipos.put(id, equipo.identificador());
                if (anterior != null && !equipo.identificador().equals(anterior.equipos().get(id))) {
                    colocados.add(nombreParaActividad(codigoSala, id) + "\n" + serializarCartaPublica(equipo));
                }
            }
        }
        var descarte = partida.retirarDescartesPendientes();
        List<String> eventos = new ArrayList<>();
        if (anterior != null) {
            for (var carta : descarte) {
                String id = carta.identificador();
                String origen = anterior.duenos().get(id);
                if (origen != null) {
                    eventos.add(nombreParaActividad(codigoSala, origen) + "\n"
                            + serializarCartaPublica(carta));
                }
            }
        }
        long secuencia = anterior == null ? 0 : anterior.secuencia();
        if (!eventos.isEmpty() || !colocados.isEmpty()) secuencia++;
        estadoVisualDescartes.put(codigoSala, new EstadoVisualDescartes(
                Map.copyOf(duenos), Map.copyOf(equipos), secuencia));
        if (!colocados.isEmpty()) {
            // Primero se apoya el equipo nuevo. El cliente conserva su actor
            // antes de que mano y equipos-detalle actualicen sus listas.
            enviarASala(codigoSala, "equipos-colocados:" + secuencia + "\n"
                    + String.join("\n", colocados));
        }
        if (!eventos.isEmpty()) {
            // El anterior espera en el espacio de equipo hasta que termine
            // la colocación nueva; luego viaja al descarte.
            enviarASala(codigoSala, "cartas-descartadas:" + secuencia + "\n"
                    + String.join("\n", eventos));
        }
    }

    private void publicarRobosConfirmados(String codigoSala, Partida partida) {
        List<RoboVisual> robos = partida.retirarRobosMazoPendientes().stream()
                // No generamos un actor si la carta ya salió de esa mano
                // durante la misma resolución del modelo.
                .filter(r -> partida.getManoDe(r.jugador()).stream()
                        .anyMatch(c -> c.identificador().equals(r.carta().identificador())))
                .map(r -> new RoboVisual(UUID.randomUUID().toString(), r))
                .toList();
        if (robos.isEmpty()) return;
        long secuencia = secuenciaRobosVisual.getOrDefault(codigoSala, 0L) + 1;
        secuenciaRobosVisual.put(codigoSala, secuencia);
        for (var entrada : new ArrayList<>(jugadores.entrySet())) {
            Jugador observador = entrada.getValue();
            if (!codigoSala.equals(observador.codigoSala())) continue;
            List<String> datos = new ArrayList<>();
            for (var visual : robos) {
                var robo = visual.robo();
                boolean esPropio = entrada.getKey().equals(robo.jugador());
                datos.add(esPropio ? "PROPIO" : "OCULTO");
                // Este identificador visual NO es el UUID de la carta.
                datos.add(visual.idVisual());
                datos.add(nombreParaActividad(codigoSala, robo.jugador()));
                if (esPropio) datos.add(serializarCartaPublica(robo.carta()));
            }
            // Solo el dueño recibe la identidad y la cara de sus nuevas cartas.
            enviar(observador, "robos-mazo:" + secuencia + "\n" + String.join("\n", datos));
        }
    }

    private void publicarTransferenciasConfirmadas(String codigoSala, Partida partida) {
        var transferencias = partida.retirarTransferenciasPendientes().stream()
                // Un efecto completo puede volver a sacar una carta de esa mano.
                .filter(t -> partida.getManoDe(t.destino()).stream()
                        .anyMatch(c -> c.identificador().equals(t.carta().identificador())))
                .toList();
        if (transferencias.isEmpty()) return;
        long secuencia = secuenciaTransferenciasVisual.getOrDefault(codigoSala, 0L) + 1;
        secuenciaTransferenciasVisual.put(codigoSala, secuencia);
        var nonces = transferencias.stream().map(t -> UUID.randomUUID().toString()).toList();
        for (var entrada : new ArrayList<>(jugadores.entrySet())) {
            Jugador observador = entrada.getValue();
            if (!codigoSala.equals(observador.codigoSala())) continue;
            List<String> datos = new ArrayList<>();
            for (int i = 0; i < transferencias.size(); i++) {
                var t = transferencias.get(i);
                String modo = entrada.getKey().equals(t.destino()) ? "ENTRANTE"
                        : entrada.getKey().equals(t.origen()) ? "SALIENTE" : "OCULTO";
                datos.add(modo);
                // Nonce independiente: nunca exponemos el UUID privado a terceros.
                datos.add(nonces.get(i));
                datos.add(t.zonaOrigen());
                datos.add(nombreParaActividad(codigoSala, t.origen()));
                datos.add(nombreParaActividad(codigoSala, t.destino()));
                // El anterior dueño ya conocía esta carta; los terceros no.
                if (!modo.equals("OCULTO")) datos.add(serializarCartaPublica(t.carta()));
            }
            enviar(observador, "transferencias-cartas:" + secuencia + "\n" + String.join("\n", datos));
        }
    }

    private void publicarCombateVisual(String codigoSala, Partida partida) {
        List<String> eventos = new ArrayList<>();
        List<DefensaConfirmada> defensas = defensasPorPublicar.remove(codigoSala);
        if (defensas != null) {
            for (var defensa : defensas) {
                eventos.add(defensa.tipo() + "\n" + defensa.ataque() + "\n"
                        + defensa.jugador() + "\n" + defensa.jugador());
            }
        }
        AtaquePendiente ataque = partida.getAtaquePendiente();
        String actual = ataque == null ? "" : ataque.identificador();
        if (ataque != null && !actual.equals(ultimaBolaPublicada.get(codigoSala))) {
            eventos.add("BOLA\n" + actual + "\n"
                    + nombreParaActividad(codigoSala, ataque.atacante()) + "\n"
                    + nombreParaActividad(codigoSala, ataque.objetivo()));
        }
        ultimaBolaPublicada.put(codigoSala, actual);
        if (!eventos.isEmpty()) {
            long secuencia = secuenciaCombateVisual.getOrDefault(codigoSala, 0L) + 1;
            secuenciaCombateVisual.put(codigoSala, secuencia);
            // Defensa antes del contraataque de Devolver. El reloj normal
            // sigue publicando estado y nunca vuelve a emitir estos efectos.
            enviarASala(codigoSala, "combate-visual:" + secuencia + "\n"
                    + String.join("\n", eventos));
        }
    }

    private void avisarPreparacionSala(String codigoSala) {
        Partida partida = registroSalas.partidaDe(codigoSala);

        // La sala puede haber sido eliminada por una operación anterior.
        if (partida == null) {
            return;
        }

        partida.evaluarResultado();
        publicarEventosPendientes(codigoSala, partida);
        publicarDescartesConfirmados(codigoSala, partida);
        publicarRobosConfirmados(codigoSala, partida);
        publicarTransferenciasConfirmadas(codigoSala, partida);
        publicarCombateVisual(codigoSala, partida);

        boolean terminada = partida.getFase() == Partida.Fase.TERMINADA;

        if (terminada) {
            String resumen = switch (partida.getResultado()) {
                case VICTORIA_PAPA_NOEL -> "Ganó el bando de Papá Noel.";
                case VICTORIA_LADRONES -> "Ganaron los Ladrones de la Navidad.";
                case VICTORIA_KRAMPUS -> "Ganó Krampus.";
                case SIN_PARTICIPANTES -> "No quedan participantes.";
                default -> "La partida terminó.";
            };

            registrarActividad(codigoSala, "Partida finalizada. " + resumen);
        }

        // Recorremos una copia: un fallo de envío puede cerrar una conexión.
        for (var entrada : new ArrayList<>(jugadores.entrySet())) {
            Jugador jugador = entrada.getValue();

            if (codigoSala.equals(jugador.codigoSala())) {
                // Incluye las últimas vidas, los roles revelados
                // y el resultado privado de cada participante.
                enviarEstadoPreparacion(entrada.getKey(), jugador);
            }
        }

        // Primero enviamos el resultado; después invalidamos la sala.
        if (terminada) {
            cerrarSalaTerminada(codigoSala);
        }
    }

    private void cerrarSalaTerminada(String codigoSala) {
        List<Jugador> participantes = jugadoresEnSala(codigoSala);

        // Primero retiramos los asientos. Los callbacks de cierre posteriores
        // no encontrarán jugadores que puedan quedar "reconectando".
        jugadores.entrySet().removeIf(
                entrada -> codigoSala.equals(entrada.getValue().codigoSala()));

        // La sala deja de existir: no admite ingresos ni reconexiones.
        registroSalas.eliminar(codigoSala);
        nombresPorPartida.remove(codigoSala);
        estadoVisualDescartes.remove(codigoSala);
        defensasPorPublicar.remove(codigoSala);
        ultimaBolaPublicada.remove(codigoSala);
        secuenciaCombateVisual.remove(codigoSala);
        secuenciaRobosVisual.remove(codigoSala);
        secuenciaTransferenciasVisual.remove(codigoSala);
        mensajesPorSala.remove(codigoSala);
        sinConexionesDesde.remove(codigoSala);

        salaPorIdentificadorExpulsado.entrySet().removeIf(
                entrada -> codigoSala.equals(entrada.getValue()));

        // Los conectados ya recibieron el resultado.
        // Los desconectados también perdieron su acceso al retirar los asientos.
        for (Jugador participante : participantes) {
            cerrarConexion(
                    participante.conexion(),
                    new CloseStatus(4014, "Partida finalizada"));
        }
    }

    private void enviarRolPropio(String identificador, Jugador jugador) {
        Rol rol = registroSalas.rolDe(jugador.codigoSala(), identificador);

        if (rol != null) {
            // Enviamos este mensaje solo a la conexión del jugador dueño del rol.
            enviar(jugador, "rol-propio:" + rol.getNombre()
                    + "\n" + rol.getVidasIniciales()
                    + "\n" + rol.getObjetivo());
                    // Al iniciar o reconectar, recuperamos también la etapa y la confirmación.
                    enviarEstadoPreparacion(identificador, jugador);
        }
    }

    private void expulsarJugador(Jugador solicitante, String nombreObjetivo) {
        String codigoSala = solicitante.codigoSala();
        if (buscarAnfitrion(codigoSala) != solicitante) {
            return;
        }

        // Los nombres son únicos dentro de la sala. Buscamos solo entre sus invitados.
        var objetivo = jugadores.entrySet().stream()
                .filter(entrada -> codigoSala.equals(entrada.getValue().codigoSala())
                        && nombreObjetivo.equals(entrada.getValue().nombre())
                        && entrada.getValue() != solicitante)
                .findFirst()
                .orElse(null);

        if (objetivo == null) {
            return;
        }

        // Primero liberamos el asiento e invalidamos el acceso anterior.
        // El cierre posterior del socket no vuelve a modificar la lista.
        String identificador = objetivo.getKey();
        Jugador expulsado = jugadores.remove(identificador);
        salaPorIdentificadorExpulsado.put(identificador, codigoSala);
        // El asiento ya fue retirado: el cierre no generará un aviso
        // de reconexión para alguien que fue expulsado.
        registrarActividad(
                codigoSala,
                solicitante.nombre() + " expulsó a "
                        + expulsado.nombre() + " de la sala.");
        cerrarConexion(expulsado.conexion(), new CloseStatus(4013, "Jugador expulsado"));
        avisarJugadores(codigoSala);
    }

    private boolean textoValido(String texto, int maximo) {
        return !texto.isBlank() && texto.length() <= maximo
                && texto.codePoints().noneMatch(Character::isISOControl);
    }

    private String buscarIdentificador(WebSocketSession conexion) {
        return jugadores.entrySet().stream()
                .filter(entrada -> entrada.getValue().conexion() == conexion)
                .map(Map.Entry::getKey)
                .findFirst()
                .orElse(null);
    }

    private List<Jugador> jugadoresEnSala(String codigoSala) {
        return jugadores.values().stream()
                .filter(jugador -> codigoSala.equals(jugador.codigoSala()))
                .toList();
    }

    private long contarConectados(String codigoSala) {
        return jugadoresEnSala(codigoSala).stream().filter(Jugador::conectado).count();
    }

    private Jugador buscarAnfitrion(String codigoSala) {
        // El orden del lobby cambia cuando alguien abandona su asiento.
        return jugadoresEnSala(codigoSala).stream()
                .findFirst()
                .orElse(null);
    }

    public synchronized List<SalaPublica> listarSalasPublicas() {
        // Consultamos el listado con el mismo bloqueo que usamos al entrar o salir.
        // Así, los contadores corresponden al estado actual de las salas.
        return registroSalas.codigosPublicos().stream()
                .filter(codigo -> {
                    Partida partida = registroSalas.partidaDe(codigo);

                    // Las partidas terminadas dejan de aparecer en el listado.
                    return partida == null
                            || partida.getFase() != Partida.Fase.TERMINADA;
                })
                .map(codigo -> {
                    Jugador anfitrion = buscarAnfitrion(codigo);

                    return new SalaPublica(
                            codigo,
                            anfitrion == null ? "" : anfitrion.nombre(),
                            jugadoresEnSala(codigo).size(),
                            contarConectados(codigo),
                            registroSalas.estaIniciada(codigo)
                                    ? "EN_PARTIDA"
                                    : "EN_ESPERA");
                })
                .toList();
    }

    // Estos son los datos públicos del listado. Los roles y las habilidades
    // pendientes de elegir quedan fuera de esta respuesta.
    public record SalaPublica(
            String codigo,
            String anfitrion,
            int ocupados,
            long conectados,
            String estado) {
    }

    private void avisarJugadores(String codigoSala) {
        // Sin asientos reservados, la sala se elimina inmediatamente.
        if (jugadoresEnSala(codigoSala).isEmpty()) {
            registroSalas.eliminar(codigoSala);
            nombresPorPartida.remove(codigoSala);
            estadoVisualDescartes.remove(codigoSala);
            defensasPorPublicar.remove(codigoSala);
            ultimaBolaPublicada.remove(codigoSala);
            secuenciaCombateVisual.remove(codigoSala);
            secuenciaRobosVisual.remove(codigoSala);
            secuenciaTransferenciasVisual.remove(codigoSala);
            mensajesPorSala.remove(codigoSala);
            sinConexionesDesde.remove(codigoSala);

            // Eliminamos también los accesos invalidados de esta sala.
            salaPorIdentificadorExpulsado.entrySet().removeIf(
                    entrada -> codigoSala.equals(entrada.getValue()));

            return;
        }

        if (contarConectados(codigoSala) == 0) {
            // Solo registramos la primera desconexión total.
            // Las actualizaciones posteriores no reinician la espera.
            sinConexionesDesde.putIfAbsent(codigoSala, System.nanoTime());
        } else {
            // Si alguien entra o se reconecta, cancelamos la cuenta.
            sinConexionesDesde.remove(codigoSala);
        }

        boolean iniciada = registroSalas.estaIniciada(codigoSala);
        List<Jugador> jugadoresDeSala = jugadoresEnSala(codigoSala);
        List<String> estados = jugadoresDeSala.stream()
                .map(jugador -> (jugador.conectado() ? "1:" : "0:") + jugador.nombre())
                .toList();

        Jugador anfitrion = iniciada ? null : buscarAnfitrion(codigoSala);
        boolean hayQuorum = !iniciada && contarConectados(codigoSala) >= MIN_JUGADORES;
        String lista = "jugadores:" + String.join("\n", estados);

        if (iniciada) {
            // Papá Noel es el único rol que anunciamos a toda la mesa al iniciar.
            String nombrePapaNoel = jugadores.entrySet().stream()
                    .filter(entrada -> codigoSala.equals(entrada.getValue().codigoSala()))
                    .filter(entrada -> registroSalas.rolDe(codigoSala, entrada.getKey()) == Rol.PAPA_NOEL)
                    .map(entrada -> entrada.getValue().nombre())
                    .findFirst()
                    .orElse("");

            // Mandamos el nombre antes de la lista para que el navegador pueda marcarlo.
            enviarASala(codigoSala, "papa-noel:" + nombrePapaNoel);
        }

        for (Jugador jugador : jugadoresDeSala) {
            if (!iniciada) {
                // La pestaña recibe su permiso antes de dibujar la lista.
                enviar(jugador, "anfitrion:" + (jugador == anfitrion));
            }
            enviar(jugador, lista);
            if (!iniciada) {
                enviar(jugador, "puede-iniciar:" + (jugador == anfitrion && hayQuorum));
            }
        }
    }

    // Revisamos los turnos cada segundo y actualizamos sus relojes.
    // Compartimos el bloqueo de las operaciones de conexión y juego.
    @Scheduled(fixedDelay = 1_000)
    public synchronized void actualizarTurnos() {
        // Recorremos cada sala una sola vez, aunque tenga varios jugadores.
        List<String> codigos = jugadores.values().stream()
                .map(Jugador::codigoSala)
                .distinct()
                .toList();

        for (String codigoSala : codigos) {
            Partida partida = registroSalas.partidaDe(codigoSala);

            if (partida == null || partida.getFase() != Partida.Fase.EN_JUEGO) {
                continue;
            }

            // Primero resolvemos una respuesta vencida.
            // Si ocurrió, notificamos el resultado sin procesar otro vencimiento
            // en esta misma revisión.
            if (partida.resolverAtaqueSiVencio()
                    || partida.finalizarTurnoSiVencio()) {
                // Puede cambiar el ataque, las vidas, el turno o el resultado final.
                avisarPreparacionSala(codigoSala);
            } else {
                // Si continúa el mismo turno, actualizamos solamente su información.
                for (var entrada : jugadores.entrySet()) {
                    if (codigoSala.equals(entrada.getValue().codigoSala())) {
                        enviarTurnoPropio(entrada.getKey(), entrada.getValue());
                        // Actualizamos el tiempo de respuesta sin reconstruir las manos.
                        enviarEstadoCombate(entrada.getKey(), entrada.getValue());
                    }
                }
            }
        }
    }

    // Spring revisa las salas cada 10 segundos.
    // El bloqueo synchronized evita eliminar una sala mientras
    // otra operación está registrando una reconexión.
    @Scheduled(fixedDelay = 10_000)
    public synchronized void eliminarSalasSinConexiones() {
        long ahora = System.nanoTime();

        // Recorremos una copia porque la limpieza modifica el mapa original.
        for (String codigoSala : new ArrayList<>(sinConexionesDesde.keySet())) {
            if (contarConectados(codigoSala) > 0) {
                sinConexionesDesde.remove(codigoSala);
                continue;
            }

            long desde = sinConexionesDesde.get(codigoSala);

            if (ahora - desde < TIEMPO_SIN_CONEXIONES) {
                continue;
            }

            // Venció el plazo: liberamos todos los asientos reservados.
            jugadores.entrySet().removeIf(
                    entrada -> codigoSala.equals(entrada.getValue().codigoSala()));

            // Reutilizamos la limpieza existente para eliminar
            // la sala, la partida, los historiales y el temporizador.
            avisarJugadores(codigoSala);
        }
    }

    private void enviarASala(String codigoSala, String mensaje) {
        for (Jugador jugador : jugadoresEnSala(codigoSala)) {
            enviar(jugador, mensaje);
        }
    }

    private void enviar(Jugador jugador, String mensaje) {
        if (!jugador.conectado()) {
            return;
        }

        try {
            jugador.conexion().sendMessage(new TextMessage(mensaje));
        } catch (IOException | IllegalStateException error) {
            cerrarConexion(jugador.conexion(), CloseStatus.SERVER_ERROR);
        }
    }

    private void cerrarConexion(WebSocketSession conexion, CloseStatus estado) {
        if (conexion == null || !conexion.isOpen()) {
            return;
        }

        try {
            conexion.close(estado);
        } catch (IOException error) {
            // La pestaña puede haberse cerrado mientras enviábamos el aviso.
        }
    }

    private record Jugador(String codigoSala, String nombre, WebSocketSession conexion) {
        boolean conectado() {
            return conexion != null && conexion.isOpen();
        }

        Jugador conectar(WebSocketSession nuevaConexion) {
            return new Jugador(codigoSala, nombre, nuevaConexion);
        }
    }
}
