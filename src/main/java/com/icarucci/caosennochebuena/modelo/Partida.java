package com.icarucci.caosennochebuena.modelo;

import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.HashMap;
import java.util.List;
import java.util.ArrayList;
import java.util.Collections;
import java.time.Duration;
import java.util.EnumMap;
import java.util.Objects;

import com.icarucci.caosennochebuena.servicio.RepartidorDeHabilidades;

import com.icarucci.caosennochebuena.modelo.efecto.ContextoEfectoCarta;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoCarta;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoBolaDeNieve;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoEsquivar;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoDevolver;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoCuracion;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoInicioTurno;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoArbolNavideno;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoAlRecibirDanio;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoBullyNavideno;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoGrinch;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoEnTarlipes;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoAnteDanioLetal;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoLoRecalentadoDeAnoche;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoAlCausarDanio;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoPinzaDelAsador;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoAlFinalizarBola;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoDobleEntrega;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoRegaloEquivocado;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoIntercambioDeRegalos;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoCarbon;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoTeGuardeUnPlato;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoCartaAlPoloNorte;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoAmigoInvisible;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoEleccionPendiente;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoRecorrido;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoGuerraDeNieve;
import com.icarucci.caosennochebuena.modelo.efecto.EfectoApagonNavideno;

import com.icarucci.caosennochebuena.modelo.habilidad.ContextoHabilidad;
import com.icarucci.caosennochebuena.modelo.habilidad.HabilidadDePreparacion;
import com.icarucci.caosennochebuena.modelo.habilidad.HabilidadSarahKohinoor;
import com.icarucci.caosennochebuena.modelo.habilidad.HabilidadDeRoboInicial;
import com.icarucci.caosennochebuena.modelo.habilidad.HabilidadTurboman;
import com.icarucci.caosennochebuena.modelo.habilidad.HabilidadAlUsarComida;
import com.icarucci.caosennochebuena.modelo.habilidad.HabilidadElAngurriento;
import com.icarucci.caosennochebuena.modelo.habilidad.HabilidadAlCausarDanio;
import com.icarucci.caosennochebuena.modelo.habilidad.HabilidadElBruto;
import com.icarucci.caosennochebuena.modelo.habilidad.HabilidadActivable;
import com.icarucci.caosennochebuena.modelo.habilidad.HabilidadElMeanMachine;


public class Partida {

    // Cada turno dura un minuto. Medimos el tiempo transcurrido
    // con nanoTime para no depender de cambios en la hora del servidor.
    private static final long DURACION_TURNO_NANOS = Duration.ofMinutes(1).toNanos();

    public enum Fase {
        REPARTO_DE_ROLES,
        ELECCION_DE_HABILIDAD,
        PREPARACION_COMPLETA,
        EN_JUEGO,
        TERMINADA
    }

    private final Map<String, Rol> roles;
    // Las vidas actuales pueden cambiar; el rol y sus vidas iniciales no.
    private final Map<String, Integer> vidasPorJugador = new HashMap<>();
    // El máximo puede cambiar por una habilidad sin modificar el rol.
    private final Map<String, Integer> vidasMaximasPorJugador = new HashMap<>();
    // Las opciones se sortean una sola vez y se conservan durante la partida.
    private final Map<String, List<Habilidad>> opcionesPorJugador;

    // Registramos la habilidad que elige cada participante.
    private final Map<String, Habilidad> habilidadesElegidas = new HashMap<>();
    private final Set<String> jugadoresQueConfirmaron = new HashSet<>();
    // Conservamos su rol, pero dejamos de esperar su confirmación.
    private final Set<String> jugadoresQueAbandonaron = new HashSet<>();
    // Cuenta los turnos propios que vencieron consecutivamente.
    private final Map<String, Integer> turnosPerdidos = new HashMap<>();
    // La eliminación no borra el rol ni la habilidad del jugador.
    private final Set<String> jugadoresEliminados = new HashSet<>();
    private Fase fase = Fase.REPARTO_DE_ROLES;
    private ResultadoPartida resultado = ResultadoPartida.EN_CURSO;
    // Permanece vacío mientras se eligen las habilidades.
    // Una vez sorteado, conservamos el mismo orden durante toda la partida.
    private List<String> ordenDeTurnos = List.of();
    // Durante la preparación todavía no hay un turno activo.
    private int numeroDeTurno = 0;

    // Posición del jugador actual dentro del orden sorteado.
    private int posicionDeTurno = 0;
    // Instante límite del turno actual, según el reloj monotónico del servidor.
    private long vencimientoDelTurno;
    // Cada partida administra sus ataques mediante su propio Combate.
    private final Combate combate = new Combate();

    // Conserva la activación original durante las defensas y devoluciones.
    private AtaqueDeHabilidadPendiente ataqueDeHabilidadPendiente;

    // Conserva las cartas reservadas y el progreso de una elección.
    // Solo puede existir una elección activa a la vez.
    private EleccionPendiente eleccionPendiente;

    // Estado del recorrido y comportamiento que ejecuta sus pasos.
    private RecorridoPendiente recorridoPendiente;
    private EfectoRecorrido efectoRecorrido;

    // Tiempo que conservamos del turno mientras se resuelve el ataque.
    private long tiempoDeTurnoPausado;

    // Cuenta lanzamientos desde la mano durante el turno actual.
    // Devolver no incrementa este contador.
    private int bolasLanzadasEnTurno;

    // Solo se habilita al resolverse la primera bola sin impacto.
    private boolean segundaBolaHabilitada;

    // Cada partida tiene su propio mazo y descarte.
    private final Mazo mazo = new Mazo();
    // La procedencia se registra al entregar la carta, no se deduce comparando manos.
    public record RoboMazoConfirmado(String jugador, Carta carta) {}
    private final List<RoboMazoConfirmado> robosMazoPendientes = new ArrayList<>();

    // Traslados de ejemplares reales: no son robos del mazo ni descartes.
    public record TransferenciaConfirmada(String origen, String zonaOrigen, String destino, Carta carta) {}
    private final List<TransferenciaConfirmada> transferenciasPendientes = new ArrayList<>();


    // Conserva el equipo activo de cada jugador, separado de su mano.
    private final Equipamiento equipamiento = new Equipamiento();

    // Cada identificador tiene una mano independiente.
    // Solo Partida modifica estas listas.
    private final Map<String, List<Carta>> manosPorJugador = new HashMap<>();

    // Acumulamos sucesos públicos hasta que WebSocket los publique.
    // No guardamos aquí el contenido de las manos.
    private final List<EventoActividad> eventosPendientes = new ArrayList<>();

    // Durante una resolución de daño, podemos reservar los mensajes
    // de eliminación hasta terminar las represalias.
    // null significa que no hay una reserva activa.
    private List<EventoActividad> eventosDeEliminacionDiferidos;

    // Compartimos la misma instancia entre el inicio de la carta
    // y la resolución de sus elecciones. El estado está en Partida.
    private final EfectoAmigoInvisible efectoAmigoInvisible = new EfectoAmigoInvisible();

    // Asociamos los tipos implementados con sus comportamientos.
    // Los efectos no guardan información particular de un jugador.
    // Construimos una sola vez la asociación entre cartas y efectos.
    private final Map<TipoCarta, EfectoCarta> efectosPorTipo = crearEfectosDeCartas();

    // Relaciona cada elección con el comportamiento que sabe resolverla.
    private final Map<EleccionPendiente.Tipo, EfectoEleccionPendiente>
            efectosDeEleccion = Map.of(
                    EleccionPendiente.Tipo.AMIGO_INVISIBLE,
                    efectoAmigoInvisible);

    // Los beneficios de inicio de turno tienen su propio registro.
    // Equipar una carta no ejecuta automáticamente estos efectos.
    private final Map<TipoCarta, EfectoInicioTurno> efectosDeInicioTurno = Map.of(TipoCarta.ARBOL_NAVIDENO,new EfectoArbolNavideno());

    // Los efectos automáticos se agrupan por el momento en que se activan.
    private final Map<TipoCarta, EfectoAlRecibirDanio> efectosAlRecibirDanio = Map.of(TipoCarta.BULLY_NAVIDENO,new EfectoBullyNavideno());

    // Se consultan antes de eliminar y determinar el resultado.
    private final Map<TipoCarta, EfectoAnteDanioLetal> efectosAnteDanioLetal = Map.of(TipoCarta.LO_RECALENTADO_DE_ANOCHE,new EfectoLoRecalentadoDeAnoche());

    // Beneficios del atacante cuando su bola efectivamente causa daño.
    private final Map<TipoCarta, EfectoAlCausarDanio> efectosAlCausarDanio = Map.of(TipoCarta.PINZA_DEL_ASADOR,new EfectoPinzaDelAsador());

    // Se consultan cuando termina toda la cadena de la bola.
    private final Map<TipoCarta, EfectoAlFinalizarBola> efectosAlFinalizarBola = Map.of(TipoCarta.DOBLE_ENTREGA,new EfectoDobleEntrega());

    // Beneficios que se aplican al confirmar una habilidad.
    private final Map<Habilidad, HabilidadDePreparacion>
            habilidadesDePreparacion = Map.of(
                    Habilidad.SARAH_KOHINOOR,
                    new HabilidadSarahKohinoor());

    // Habilidades que reemplazan las dos cartas del robo habitual.
    private final Map<Habilidad, HabilidadDeRoboInicial>
            habilidadesDeRoboInicial = Map.of(
                    Habilidad.TURBOMAN,
                    new HabilidadTurboman());

    // Cada jugador tiene una sola habilidad.
    // Conservamos quién consumió su activación limitada durante este turno.
    private final Set<String> habilidadesUsadasEnTurno = new HashSet<>();

    private final Map<Habilidad, HabilidadAlUsarComida>
            habilidadesAlUsarComida = Map.of(
                    Habilidad.EL_ANGURRIENTO,
                    new HabilidadElAngurriento());  
                    
    // Habilidades que reaccionan al daño causado por una bola normal.
    private final Map<Habilidad, HabilidadAlCausarDanio>
            habilidadesAlCausarDanio = Map.of(
                    Habilidad.EL_BRUTO,
                    new HabilidadElBruto());

    // Registro de habilidades que pueden activarse voluntariamente.
    // Habilidades disponibles mediante la acción «Usar habilidad».
    private final Map<Habilidad, HabilidadActivable>
            habilidadesActivables = Map.of(
                    Habilidad.EL_MEAN_MACHINE,
                    new HabilidadElMeanMachine());

    // Las habilidades solicitan operaciones; Partida modifica el estado.
    private final ContextoHabilidad contextoHabilidades =
            new ContextoHabilidad() {

        @Override
        public void aumentarVidasIniciales(String jugador, int cantidad) {
            if (fase != Fase.ELECCION_DE_HABILIDAD
                    || cantidad <= 0
                    || !roles.containsKey(jugador)
                    || jugadoresQueAbandonaron.contains(jugador)) {

                throw new IllegalStateException(
                        "No se pueden aumentar las vidas iniciales");
            }

            int nuevasMaximas =
                    vidasMaximasPorJugador.get(jugador) + cantidad;
            int nuevasActuales =
                    vidasPorJugador.get(jugador) + cantidad;

            vidasMaximasPorJugador.put(jugador, nuevasMaximas);
            vidasPorJugador.put(jugador, nuevasActuales);
        }

        @Override
        public int robarCartas(String jugador, int cantidad) {
            // Reutilizamos el robo existente, incluido el reciclado
            // y el registro público de la cantidad.
            return contextoEfectos.robarCartas(jugador, cantidad);
        }

        @Override
        public List<String> getParticipantesActivos() {
            return contextoEfectos.getParticipantesActivos();
        }

        @Override
        public int getCantidadCartasDe(String jugador) {
            return Partida.this.getCantidadCartasDe(jugador);
        }

        @Override
        public boolean robarCartaAlAzar(
                String jugador, String objetivo) {

            if (fase != Fase.EN_JUEGO
                    || !sigueParticipando(jugador)
                    || !sigueParticipando(objetivo)
                    || jugador.equals(objetivo)) {
                return false;
            }

            List<Carta> manoDestino = manosPorJugador.get(jugador);

            if (manoDestino == null) {
                return false;
            }

            // Esta operación ya existe: retira una carta al azar
            // sin mandarla al descarte ni modificar el equipo.
            Carta carta = retirarCartaAleatoriaDeMano(objetivo);

            if (carta == null) {
                return false;
            }

            // Transferimos el mismo ejemplar, conservando su identificador.
            manoDestino.add(carta);
            registrarTransferencia(objetivo, "MANO", jugador, carta);
            return true;
        }

        @Override
        public void registrarEvento(
                String jugador,
                String descripcion,
                String objetivo) {

            Partida.this.registrarEvento(
                    jugador, descripcion, objetivo);
        }

        @Override
        public boolean registrarUsoUnicoEnTurno(String jugador) {
            // Solo permite una activación durante el turno propio.
            if (fase != Fase.EN_JUEGO
                    || !sigueParticipando(jugador)
                    || !jugador.equals(getJugadorDeTurno())
                    || !habilidadesElegidas.containsKey(jugador)) {
                return false;
            }

            // add devuelve false cuando el jugador ya estaba registrado.
            return habilidadesUsadasEnTurno.add(jugador);
        }

        @Override
        public boolean descartarCartaAlAzar(String objetivo) {
            // Reutilizamos la operación existente y su registro de actividad.
            return Partida.this.descartarCartaAlAzar(objetivo);
        }
        @Override
        public Carta getEquipoDe(String jugador) {
            // Carta es inmutable; consultar el ejemplar no permite moverlo.
            return equipamiento.getEquipoDe(jugador);
        }
        @Override
        public void abrirAtaqueDeHabilidad(
                String jugador,
                String objetivo,
                Carta recursoComprometido) {

            Habilidad habilidad = habilidadesElegidas.get(jugador);

            if (fase != Fase.EN_JUEGO
                    || hayAccionPendiente()
                    || ataqueDeHabilidadPendiente != null
                    || !sigueParticipando(jugador)
                    || !sigueParticipando(objetivo)
                    || jugador.equals(objetivo)
                    || !jugador.equals(getJugadorDeTurno())
                    || habilidad == null
                    || !habilidadesActivables.containsKey(habilidad)
                    || !habilidadesUsadasEnTurno.contains(jugador)) {

                throw new IllegalStateException(
                        "No se puede iniciar el ataque de habilidad");
            }

            AtaqueDeHabilidadPendiente activacion =
                    new AtaqueDeHabilidadPendiente(
                            jugador,
                            habilidad,
                            recursoComprometido);

            // Conservamos el tiempo restante, igual que con una bola normal.
            pausarRelojDeTurno();

            combate.abrirAtaque(
                    jugador,
                    objetivo,
                    tieneDefensaDisponible(objetivo),
                    OrigenBolaDeNieve.HABILIDAD);

            ataqueDeHabilidadPendiente = activacion;

            // No modificamos bolasLanzadasEnTurno ni segundaBolaHabilitada.
        }

        @Override
        public boolean descartarEquipoSiCoincide(
                String jugador,
                String identificadorEquipo) {

            Carta equipoActual = equipamiento.getEquipoDe(jugador);

            if (equipoActual == null
                    || !equipoActual.identificador()
                            .equals(identificadorEquipo)) {
                return false;
            }

            // La limpieza también debe funcionar si terminó la partida.
            return Partida.this.desequipar(jugador);
        }

    };

    // Adaptador privado entre los efectos y el estado de esta partida.
    // No se entrega al navegador ni se expone mediante un getter.
    private final ContextoEfectoCarta contextoEfectos = new ContextoEfectoCarta() {

                @Override
                public void abrirAtaque(String atacante, String objetivo) {
                    OrigenBolaDeNieve origen;

                    if (combate.hayAtaquePendiente()) {
                        // Es una devolución: conservamos el origen de la cadena.
                        origen = combate.getOrigen();
                    } else {
                        // Los recorridos generan bolas independientes de las de la mano.
                        origen = recorridoPendiente != null
                                ? OrigenBolaDeNieve.RECORRIDO
                                : OrigenBolaDeNieve.DESDE_LA_MANO;
                    }

                    combate.abrirAtaque(
                            atacante,
                            objetivo,
                            tieneDefensaDisponible(objetivo),
                            origen);
                }

                @Override
                public void cerrarAtaque() {
                    // Esquivar cierra la cadena completa como bloqueada.
                    cerrarAtaquePendiente(ResultadoBolaDeNieve.BLOQUEADA);
                }

                @Override
                public void registrarEvento(
                        String jugador,
                        String descripcion,
                        String objetivo) {

                    // Delegamos en el registro público que ya utiliza el chat.
                    Partida.this.registrarEvento(
                            jugador, descripcion, objetivo);
                }

                @Override
                public List<String> getParticipantesActivos() {
                    // Devolvemos una lista sin exponer la colección interna.
                    // sigueParticipando excluye abandonados y eliminados,
                    // pero conserva a quienes están reconectando.
                    return roles.keySet().stream()
                            .filter(Partida.this::sigueParticipando)
                            .toList();
                }

                @Override
                public int recuperarVidas(String jugador, int cantidad) {
                    // Curar no puede revivir a un eliminado
                    // ni afectar a alguien que abandonó.
                    if (fase != Fase.EN_JUEGO
                            || cantidad <= 0
                            || !sigueParticipando(jugador)) {
                        return 0;
                    }

                    int vidasActuales = vidasPorJugador.get(jugador);
                    int vidasMaximas = vidasMaximasPorJugador.get(jugador);

                    // Calculamos el espacio disponible antes de sumar.
                    // Así nunca superamos las vidas máximas del jugador.
                    int recuperadas = Math.min(
                            cantidad,
                            Math.max(0, vidasMaximas - vidasActuales));

                    if (recuperadas > 0) {
                        vidasPorJugador.put(
                                jugador,
                                vidasActuales + recuperadas);

                        registrarEvento(
                                jugador,
                                "recupera " + recuperadas
                                        + " vida(s). Ahora tiene "
                                        + (vidasActuales + recuperadas) + ".",
                                null);
                    }

                    return recuperadas;
                }

                @Override
                public int robarCartas(String jugador, int cantidad) {
                    // Los efectos no pueden entregar cartas a alguien
                    // eliminado o que haya abandonado.
                    if (fase != Fase.EN_JUEGO
                            || cantidad <= 0
                            || !sigueParticipando(jugador)) {
                        return 0;
                    }

                    List<Carta> mano = manosPorJugador.get(jugador);

                    if (mano == null) {
                        return 0;
                    }

                    // Mazo administra también el reciclado del descarte.
                    // Puede devolver menos cartas si no quedan suficientes.
                    List<Carta> robadas = mazo.robar(cantidad);
                    mano.addAll(robadas);
                    for (Carta carta : robadas) robosMazoPendientes.add(new RoboMazoConfirmado(jugador, carta));

                    // La cantidad es pública; los tipos y los identificadores
                    // de las cartas robadas siguen siendo privados.
                    if (!robadas.isEmpty()) {
                        registrarEvento(
                                jugador,
                                "roba " + robadas.size() + " carta(s).",
                                null);
                    }

                    return robadas.size();
                }

                @Override
                public int causarDanioDirecto(String objetivo, int cantidad) {
                    // Partida conserva el control de vidas,
                    // eliminaciones y resultado.
                    return Partida.this.aplicarDanioDirecto(
                            objetivo, cantidad);
                }

                @Override
                public boolean desequipar(String objetivo) {
                    // Esta entrada es para efectos jugados durante la partida.
                    // La limpieza por eliminación utiliza directamente
                    // la operación interna de Partida.
                    if (fase != Fase.EN_JUEGO
                            || !sigueParticipando(objetivo)) {
                        return false;
                    }

                    return Partida.this.desequipar(objetivo);
                }

                @Override
                public boolean robarEquipo(String jugador, String objetivo) {
                    return Partida.this.robarEquipo(jugador, objetivo);
                }

                @Override
                public boolean evitarEliminacionConUnaVida(String jugador) {
                    // Se solicita antes de descontar un daño letal.
                    // No permite revivir eliminados ni abandonados.
                    if (fase != Fase.EN_JUEGO
                            || !sigueParticipando(jugador)) {
                        return false;
                    }

                    vidasPorJugador.put(jugador, 1);
                    return true;
                }

                @Override
                public void descartarMano(String jugador) {
                    // El jugador sigue participando:
                    // la salvación evitó procesar su eliminación.
                    if (fase != Fase.EN_JUEGO
                            || !sigueParticipando(jugador)) {
                        return;
                    }

                    int cantidad = manosPorJugador
                            .getOrDefault(jugador, List.of()).size();

                    Partida.this.descartarManoDe(jugador);

                    registrarEvento(
                            jugador,
                            "descarta toda su mano: "
                                    + cantidad + " carta(s).",
                            null);
                }

                @Override
                public boolean robarRecuperacionAlAzar(
                        String jugador, String objetivo) {

                    return Partida.this.robarRecuperacionAlAzar(
                            jugador, objetivo);
                }

                @Override
                public int getCantidadCartasDe(String jugador) {
                    return Partida.this.getCantidadCartasDe(jugador);
                }

                @Override
                public boolean intercambiarManos(
                        String jugador, String objetivo) {

                    return Partida.this.intercambiarManos(jugador, objetivo);
                }

                @Override
                public boolean descartarCartaAlAzar(String objetivo) {
                    return Partida.this.descartarCartaAlAzar(objetivo);
                }

                @Override
                public Carta retirarCartaAleatoriaDeMano(String jugador) {
                    return Partida.this.retirarCartaAleatoriaDeMano(jugador);
                }

                @Override
                public void incorporarCartasAlMazoYMezclar(
                        List<Carta> aportadas) {

                    mazo.incorporarYMezclar(aportadas);
                }

                @Override
                public List<Carta> reservarCartasDelMazo(int cantidad) {
                    // Usamos el robo habitual, incluido el reciclado,
                    // pero las cartas todavía no pertenecen a una mano.
                    return mazo.robar(cantidad);
                }

                @Override
                public void abrirEleccion(EleccionPendiente nuevaEleccion) {
                    Objects.requireNonNull(nuevaEleccion);

                    // No sobrescribimos otra elección ni un ataque activo.
                    // Esta es una protección interna; la jugada se validará
                    // antes de consumir la carta y reservar opciones.
                    // Un recorrido puede generar su propia elección.
                    // No permitimos sobrescribir un ataque o una elección.
                    if (fase != Fase.EN_JUEGO
                            || combate.hayAtaquePendiente()
                            || eleccionPendiente != null) {
                        throw new IllegalStateException(
                                "No se puede abrir otra elección");
                    }

                    eleccionPendiente = nuevaEleccion;
                }

                @Override
                public void entregarCarta(String jugador, Carta carta) {
                    Objects.requireNonNull(carta);

                    List<Carta> mano = manosPorJugador.get(jugador);

                    // Una entrega no debe crear manos para jugadores
                    // que ya no pueden recibir cartas.
                    if (fase != Fase.EN_JUEGO
                            || !sigueParticipando(jugador)
                            || mano == null) {
                        throw new IllegalStateException(
                                "El jugador no puede recibir la carta");
                    }

                    // Conservamos el mismo ejemplar y su identificador.
                    mano.add(carta);

                    // La carta concreta se enviará únicamente a su dueño.
                    registrarEvento(
                            jugador,
                            "recibe una carta.",
                            null);
                }

                @Override
                public void actualizarEleccion(
                        String identificadorActual,
                        EleccionPendiente actualizada) {

                    Objects.requireNonNull(actualizada);

                    // Protegemos el paso actual frente a respuestas atrasadas.
                    if (eleccionPendiente == null
                            || !eleccionPendiente.identificador()
                                    .equals(identificadorActual)) {
                        throw new IllegalStateException(
                                "La elección ya no está vigente");
                    }

                    // Actualizar un paso no debe cambiar el efecto de origen.
                    if (!eleccionPendiente.iniciador()
                                .equals(actualizada.iniciador())
                            || eleccionPendiente.tipo() != actualizada.tipo()) {
                        throw new IllegalArgumentException(
                                "La actualización pertenece a otra elección");
                    }

                    eleccionPendiente = actualizada;
                }

                @Override
                public void cerrarEleccion(String identificadorActual) {
                    if (eleccionPendiente == null
                            || !eleccionPendiente.identificador()
                                    .equals(identificadorActual)) {
                        throw new IllegalStateException(
                                "La elección ya no está vigente");
                    }

                    // Cerrar no entrega ni descarta las reservas.
                    // Quien resuelve debe gestionar su destino.
                    eleccionPendiente = null;
                }

                @Override
                public List<String> getOtrosParticipantesEnOrden(
                        String jugador) {

                    return Partida.this.getOtrosParticipantesEnOrden(jugador);
                }

                @Override
                public void iniciarRecorrido(
                        RecorridoPendiente recorrido,
                        EfectoRecorrido efecto) {

                    Partida.this.iniciarRecorridoPendiente(
                            recorrido, efecto);
                }

                @Override
                public void interrumpirRecorrido() {
                    // Reutilizamos la finalización y su limpieza.
                    finalizarRecorridoPendiente(
                            EfectoRecorrido.MotivoFinalizacion
                                    .INTERRUMPIDO_POR_EFECTO);
                }

                @Override
                public void cancelarAtaque() {
                    Partida.this.cancelarAtaqueSinContinuar();
                }

                @Override
                public void finalizarTurnoConDescarteAleatorio() {
                    Partida.this.finalizarTurnoConDescarteAleatorio();
                }

                @Override
                public void notificarComidaResuelta(
                        String jugador, int vidasRecuperadas) {

                    if (fase != Fase.EN_JUEGO
                            || !sigueParticipando(jugador)
                            || !jugador.equals(getJugadorDeTurno())) {
                        return;
                    }

                    HabilidadAlUsarComida habilidad =
                            habilidadesAlUsarComida.get(
                                    habilidadesElegidas.get(jugador));

                    if (habilidad != null) {
                        habilidad.aplicar(
                                contextoHabilidades,
                                jugador,
                                vidasRecuperadas);
                    }
                }

    };


    private Map<TipoCarta, EfectoCarta> crearEfectosDeCartas() {
        // EnumMap utiliza los valores de TipoCarta como claves.
        Map<TipoCarta, EfectoCarta> efectos =
                new EnumMap<>(TipoCarta.class);

        // Ataques.
        efectos.put(
                TipoCarta.BOLA_DE_NIEVE,
                new EfectoBolaDeNieve());

        // Defensas.
        efectos.put(
                TipoCarta.ESQUIVAR,
                new EfectoEsquivar());

        efectos.put(
                TipoCarta.DEVOLVER,
                new EfectoDevolver());

        // Comidas: comparten el efecto de recuperar una vida.
        // Configuramos el alcance y el nombre de cada una.
        for (TipoCarta tipo : TipoCarta.values()) {
            if (tipo.getCategoria() != CategoriaCarta.COMIDA) {
                continue;
            }

            EfectoCuracion.Alcance alcance = esComidaGrupal(tipo)
                    ? EfectoCuracion.Alcance.TODOS
                    : EfectoCuracion.Alcance.PROPIO;

            efectos.put(
                    tipo,
                    new EfectoCuracion(1, alcance, tipo.getNombre()));
        }

        // Acciones implementadas.
        efectos.put(
                TipoCarta.APAGON_NAVIDENO,
                new EfectoApagonNavideno());

        efectos.put(
                TipoCarta.GUERRA_DE_NIEVE,
                new EfectoGuerraDeNieve());

        efectos.put(
                TipoCarta.AMIGO_INVISIBLE,
                efectoAmigoInvisible);

        efectos.put(
                TipoCarta.INTERCAMBIO_DE_REGALOS,
                new EfectoIntercambioDeRegalos());

        efectos.put(
                TipoCarta.CARBON,
                new EfectoCarbon());

        efectos.put(
                TipoCarta.TE_GUARDE_UN_PLATO,
                new EfectoTeGuardeUnPlato());

        efectos.put(
                TipoCarta.REGALO_EQUIVOCADO,
                new EfectoRegaloEquivocado());

        efectos.put(
                TipoCarta.CARTA_AL_POLO_NORTE,
                new EfectoCartaAlPoloNorte());

        // Cartas que afectan equipos.
        // Grinch transfiere a la mano; En tarlipes envía al descarte.
        efectos.put(
                TipoCarta.GRINCH,
                new EfectoGrinch());

        efectos.put(
                TipoCarta.EN_TARLIPES,
                new EfectoEnTarlipes());

        // El registro queda protegido contra modificaciones posteriores.
        return Map.copyOf(efectos);
    }

    private boolean esComidaGrupal(TipoCarta tipo) {
        return tipo == TipoCarta.ASADO
                || tipo == TipoCarta.LECHON_CON_ENSALADA_RUSA;
    }

    public Partida(Map<String, Rol> roles) {
        this.roles = Map.copyOf(roles);
        // Inicializamos una sola vez las vidas de cada participante.
        // Reconectarse no vuelve a ejecutar este constructor.
        // Inicializamos las vidas actuales y máximas con el valor del rol.
        this.roles.forEach((identificador, rol) -> {
            int vidasIniciales = rol.getVidasIniciales();

            vidasPorJugador.put(identificador, vidasIniciales);
            vidasMaximasPorJugador.put(identificador, vidasIniciales);
        });

        // Usamos los mismos identificadores del reparto de roles.
        // Las opciones quedan guardadas hasta que llegue la etapa de mostrarlas.
        RepartidorDeHabilidades repartidor = new RepartidorDeHabilidades();
        this.opcionesPorJugador = repartidor.sortear(List.copyOf(roles.keySet()));
    }

    public Rol rolDe(String identificador) {
        return roles.get(identificador);
    }

    public synchronized boolean confirmarRol(String identificador) {
        if (fase != Fase.REPARTO_DE_ROLES
                || !roles.containsKey(identificador)
                || jugadoresQueAbandonaron.contains(identificador)) {
            return false;
        }

        if (!jugadoresQueConfirmaron.add(identificador)) {
            return false;
        }

        avanzarSiTodosConfirmaron();
        return true;
    }

    public synchronized void registrarAbandono(String identificador) {
        if (identificador == null
                || !roles.containsKey(identificador)
                || jugadoresQueAbandonaron.contains(identificador)) {
            return;
        }

        boolean estabaEnJuego = fase == Fase.EN_JUEGO;

        // Guardamos estas condiciones antes de modificar los participantes.
        boolean abandonoElJugadorDeTurno =
                fase == Fase.EN_JUEGO
                && identificador.equals(getJugadorDeTurno());

        boolean cancelaAtaque =
                combate.getAtaquePendiente() != null
                && (identificador.equals(combate.getAtaquePendiente().atacante())
                    || identificador.equals(combate.getAtaquePendiente().objetivo())
                    || abandonoElJugadorDeTurno);

        jugadoresQueAbandonaron.add(identificador);

        // El abandono durante el juego también revela el rol. No publicamos
        // roles de quienes salen durante la preparación.
        if (estabaEnJuego && !jugadoresEliminados.contains(identificador)) {
            registrarEvento(identificador,
                    "abandona la partida. Su rol era " + roles.get(identificador).getNombre() + ".", null);
        }

        // Abandonar cancela la elección del jugador.
        // Una desconexión temporal no ejecuta este método.
        cancelarEleccionPendienteDe(identificador);

        descartarManoDe(identificador);

        // Abandonar libera también la zona de equipo.
        desequipar(identificador);

        if (cancelaAtaque) {
            // Las cartas utilizadas siguen en el descarte.
            // Cerramos la espera y recuperamos el tiempo pausado.
            cerrarAtaquePendiente();
        }

        // Durante la preparación dejamos de esperar sus confirmaciones.
        avanzarSiTodosConfirmaron();
        avanzarSiTodosEligieron();

        // El abandono puede determinar una victoria.
        evaluarResultado();

        if (fase == Fase.TERMINADA) {
            // También cerramos cualquier espera si el abandono de otro
            // participante terminó la partida, por ejemplo, Papá Noel.
            if (combate.getAtaquePendiente() != null) {
                cerrarAtaquePendiente();
            }

            return;
        }

        if (fase == Fase.EN_JUEGO && abandonoElJugadorDeTurno) {
            // El siguiente jugador recibe sus cartas y su propio minuto.
            avanzarTurno();
        }
    }

    private void avanzarSiTodosConfirmaron() {
        if (fase != Fase.REPARTO_DE_ROLES) {
            return;
        }

        // Necesitamos que quede alguien participando para avanzar.
        boolean quedaAlguien = jugadoresQueAbandonaron.size() < roles.size();

        // Cada participante debe haber confirmado o abandonado explícitamente.
        boolean todosListos = roles.keySet().stream()
                .allMatch(identificador ->
                        jugadoresQueConfirmaron.contains(identificador)
                        || jugadoresQueAbandonaron.contains(identificador));

        if (quedaAlguien && todosListos) {
            fase = Fase.ELECCION_DE_HABILIDAD;
        }
    }

    // Permite recuperar la confirmación del jugador después de reconectar.
    public synchronized boolean confirmoRol(String identificador) {
        return jugadoresQueConfirmaron.contains(identificador);
    }

    public synchronized List<Habilidad> opcionesDe(String identificador) {
        // Cada jugador puede recibir únicamente sus propias opciones.
        return opcionesPorJugador.getOrDefault(identificador, List.of());
    }

    public synchronized boolean elegirHabilidad(String identificador, Habilidad habilidad) {

        // Solo se puede elegir durante esta etapa y mientras se siga participando.
        if (fase != Fase.ELECCION_DE_HABILIDAD
                || jugadoresQueAbandonaron.contains(identificador)) {
            return false;
        }

        // La elección es definitiva y tiene que ser una de las dos opciones asignadas.
        if (habilidadesElegidas.containsKey(identificador)
                || !opcionesDe(identificador).contains(habilidad)) {
            return false;
        }

        habilidadesElegidas.put(identificador, habilidad);

        // La validación anterior impide confirmar dos veces.
        // Aplicamos el beneficio antes de que la última elección
        // pueda iniciar la partida.
        HabilidadDePreparacion preparacion =
                habilidadesDePreparacion.get(habilidad);

        if (preparacion != null) {
            preparacion.aplicar(contextoHabilidades, identificador);
        }

        avanzarSiTodosEligieron();
        return true;
    }

    public synchronized Habilidad habilidadDe(String identificador) {
        // Al reconectar, podemos recuperar la elección ya confirmada.
        return habilidadesElegidas.get(identificador);
    }

    private void avanzarSiTodosEligieron() {
    if (fase != Fase.ELECCION_DE_HABILIDAD) {
        return;
    }

    boolean quedaAlguien = jugadoresQueAbandonaron.size() < roles.size();

    // Los jugadores que abandonaron ya no tienen que elegir.
    boolean todosEligieron = roles.keySet().stream().allMatch(identificador ->
            jugadoresQueAbandonaron.contains(identificador)|| habilidadesElegidas.containsKey(identificador));

        if (!quedaAlguien || !todosEligieron) {
            return;
        }

        // Antes de preparar los turnos, comprobamos que los abandonos
        // no hayan determinado ya el final de la partida.
        if (evaluarResultado() != ResultadoPartida.EN_CURSO) {
            return;
        }

        // El sorteo ocurre después de la última elección.
        // Así nadie conoce su posición al elegir la habilidad.
        sortearOrdenDeTurnos();

        // Repartimos después de elegir las habilidades y antes del primer turno.
        repartirManosIniciales();

        // Papá Noel ocupa la posición cero del orden sorteado.
        // La partida comienza después de la última elección de habilidad.
        posicionDeTurno = 0;
        numeroDeTurno = 1;
        fase = Fase.EN_JUEGO;

        // Papá Noel recibe las dos cartas de su primer turno
        // después de que todos recibieron las cuatro iniciales.
        iniciarTurnoActual();
    }

    private void sortearOrdenDeTurnos() {
    // Evitamos repetir el sorteo si ya existe un orden.
    if (!ordenDeTurnos.isEmpty()) {
        return;
    }

    // Solo participan quienes no abandonaron.
    // Los desconectados conservan su lugar y su posición.
    List<String> participantes = new ArrayList<>(
            roles.keySet().stream()
                    .filter(identificador ->
                            !jugadoresQueAbandonaron.contains(identificador))
                    .toList());

    // La partida sigue en curso, por lo que Papá Noel debe participar.
    String papaNoel = participantes.stream().filter(identificador -> roles.get(identificador) == Rol.PAPA_NOEL).findFirst().orElseThrow(() ->
            new IllegalStateException("No se puede iniciar sin Papa Noel"));

        // Sorteamos únicamente a los demás jugadores.
        participantes.remove(papaNoel);
        Collections.shuffle(participantes);

        // Papá Noel ocupa siempre la primera posición.
        participantes.add(0, papaNoel);

        // Guardamos una lista que no pueda modificarse desde afuera.
        ordenDeTurnos = List.copyOf(participantes);
    }

    public synchronized List<String> getOrdenDeTurnos() {
        // Antes del sorteo devuelve una lista vacía.
        // Después permite consultar el orden ya establecido.
        return ordenDeTurnos;
    }

    public synchronized int getNumeroDeTurno() {
        return numeroDeTurno;
    }

    public synchronized String getJugadorDeTurno() {
        // Fuera de la etapa de juego no hay nadie autorizado a jugar.
        if (fase != Fase.EN_JUEGO) {
            return null;
        }

        return ordenDeTurnos.get(posicionDeTurno);
    }

    private void finalizarTurnoConDescarteAleatorio() {
        // Esta operación no debe dejar una resolución incompleta.
        if (fase != Fase.EN_JUEGO || hayAccionPendiente()) {
            throw new IllegalStateException(
                    "Primero deben cerrarse las acciones pendientes");
        }

        String jugadorDeTurno = getJugadorDeTurno();

        int exceso = Math.max(
                0,
                manosPorJugador.get(jugadorDeTurno).size() - 4);

        // Reutilizamos el descarte aleatorio que ya utiliza el temporizador.
        descartarExcesoAlAzar(jugadorDeTurno);

        // Es una interrupción, no un turno perdido por tiempo.
        // Corta la secuencia de vencimientos consecutivos.
        turnosPerdidos.remove(jugadorDeTurno);

        // Identifica al dueño del turno, que es información pública.
        // No identifica a quien provocó la interrupción.
        registrarEvento(
                jugadorDeTurno,
                "finaliza su turno por interrupción y descarta "
                        + exceso + " carta(s).",
                null);

        avanzarTurno();
    }

    public synchronized boolean terminarTurno(String identificador) {
        // Conservamos la llamada existente para una mano sin exceso.
        return terminarTurno(identificador, List.of());
    }

    public synchronized boolean terminarTurno(String identificador, List<String> cartasADescartar) {

        if (fase != Fase.EN_JUEGO
                || hayAccionPendiente()
                || !ordenDeTurnos.get(posicionDeTurno).equals(identificador)
                || jugadoresQueAbandonaron.contains(identificador)
                || jugadoresEliminados.contains(identificador)) {
            return false;
        }

        if (System.nanoTime() - vencimientoDelTurno >= 0) {
            return false;
        }

        if (evaluarResultado() != ResultadoPartida.EN_CURSO) {
            return false;
        }

        List<Carta> mano = manosPorJugador.get(identificador);
        int exceso = Math.max(0, mano.size() - 4);

        // Debe elegir exactamente el exceso, sin repetir identificadores.
        if (cartasADescartar == null || cartasADescartar.size() != exceso) {
            return false;
        }

        Set<String> seleccionadas = new HashSet<>(cartasADescartar);

        if (seleccionadas.size() != exceso) {
            return false;
        }

        // Comprobamos que todas las cartas seleccionadas sean propias.
        // Todavía no modificamos la mano.
        List<Carta> descarteElegido = mano.stream()
                .filter(carta -> seleccionadas.contains(carta.identificador()))
                .toList();

        if (descarteElegido.size() != exceso) {
            return false;
        }

        // Solo después de validar toda la selección movemos las cartas.
        for (Carta carta : descarteElegido) {
            mano.remove(carta);
            mazo.descartar(carta);
        }

        // Finalizar normalmente reinicia los vencimientos consecutivos.
        turnosPerdidos.remove(identificador);

        registrarEvento(identificador,"termina su turno y descarta " + descarteElegido.size() + " carta(s).",null);

        avanzarTurno();
        return true;
    }

    private void avanzarTurno() {
        // Después de completar el turno 24, Papá Noel gana si la
        // partida continúa en curso. Los resultados anteriores tienen prioridad.
        if (evaluarResultado() != ResultadoPartida.EN_CURSO) {
            return;
        }

        if (numeroDeTurno >= 24) {
            resultado = ResultadoPartida.VICTORIA_PAPA_NOEL;
            fase = Fase.TERMINADA;
            cancelarEleccionPendiente();
            return;
        }

        // Recorremos el orden fijo y saltamos a quienes abandonaron.
        // Un desconectado conserva su turno: luego agregaremos el temporizador.
        do {
            posicionDeTurno = (posicionDeTurno + 1) % ordenDeTurnos.size();
        // Saltamos tanto a quienes abandonaron como a los eliminados.
        } while (jugadoresQueAbandonaron.contains(
                ordenDeTurnos.get(posicionDeTurno))
                || jugadoresEliminados.contains(
                        ordenDeTurnos.get(posicionDeTurno)));

        // Cada jugador que comienza a jugar consume un turno individual,
        // aunque todavía no se haya completado una vuelta de la mesa.
        numeroDeTurno++;
        // El siguiente jugador roba y comienza su minuto.
        iniciarTurnoActual();
    }


    private void iniciarTurnoActual() {
        // Cada turno comienza con un lanzamiento normal disponible.
        bolasLanzadasEnTurno = 0;
        segundaBolaHabilitada = false;
        // Cada nuevo turno recupera los usos limitados de habilidades.
        habilidadesUsadasEnTurno.clear();

        String identificador = ordenDeTurnos.get(posicionDeTurno);

        // Registramos el comienzo antes de los beneficios del turno.
        registrarEvento(
                identificador,
                "comienza el turno " + numeroDeTurno + "/24.",
                null);

        HabilidadDeRoboInicial habilidad =
                habilidadesDeRoboInicial.get(
                        habilidadesElegidas.get(identificador));

        if (habilidad != null) {
            // La habilidad reemplaza el robo habitual completo.
            habilidad.aplicar(contextoHabilidades, identificador);
        } else {
            // Sin una habilidad de reemplazo, conservamos el robo normal.
            List<Carta> robadas = mazo.robar(2);
            manosPorJugador.get(identificador).addAll(robadas);
            for (Carta carta : robadas) robosMazoPendientes.add(new RoboMazoConfirmado(identificador, carta));
        }

        // Los equipos actúan después del robo inicial.
        // Turboman no reemplaza la carta adicional de Árbol navideño.
        Carta equipo = equipamiento.getEquipoDe(identificador);

        if (equipo != null) {
            EfectoInicioTurno efecto =
                    efectosDeInicioTurno.get(equipo.tipo());

            if (efecto != null) {
                efecto.aplicar(contextoEfectos, identificador);
            }
        }

        // El minuto comienza después de resolver estos robos.
        iniciarRelojDeTurno();
    }

    private boolean sigueParticipando(String identificador) {
    // Estar desconectado no elimina al jugador de la partida.
    return identificador != null
            && roles.containsKey(identificador)
            && !jugadoresQueAbandonaron.contains(identificador)
            && !jugadoresEliminados.contains(identificador)
            && vidasPorJugador.getOrDefault(identificador, 0) > 0;
    }

    private List<String> getOtrosParticipantesEnOrden(String jugador) {
        int posicion = ordenDeTurnos.indexOf(jugador);

        if (posicion < 0) {
            return List.of();
        }

        List<String> participantes = new ArrayList<>();

        // Recorremos desde el siguiente, sin incluir al iniciador.
        for (int desplazamiento = 1;
                desplazamiento < ordenDeTurnos.size();
                desplazamiento++) {

            int indice = (posicion + desplazamiento) % ordenDeTurnos.size();
            String candidato = ordenDeTurnos.get(indice);

            if (sigueParticipando(candidato)) {
                participantes.add(candidato);
            }
        }

        return List.copyOf(participantes);
    }

    private boolean tieneDefensaDisponible(String identificador) {
        // Por ahora comprobamos las defensas que ya podemos ejecutar.
        // Aquí incorporaremos las habilidades, equipos y otras cartas
        // cuando implementemos sus condiciones y efectos.
        return manosPorJugador.getOrDefault(identificador, List.of()).stream()
                .anyMatch(carta ->
                        carta.tipo() == TipoCarta.ESQUIVAR
                        || carta.tipo() == TipoCarta.DEVOLVER);
    }

    public synchronized Carta getEquipoDe(String jugador) {
        // El equipo activo es información pública.
        // Carta es inmutable: devolverla no permite cambiar su contenido.
        return equipamiento.getEquipoDe(jugador);
    }

    public synchronized boolean puedeEquiparCarta(
            String jugador, String identificadorCarta) {

        // Permite informar al frontend qué cartas puede habilitar.
        return buscarEquipoUtilizable(jugador, identificadorCarta) != null;
    }

    public synchronized boolean equiparCarta(
            String jugador, String identificadorCarta) {

        // Validamos toda la solicitud antes de tocar el equipo anterior.
        Carta nuevoEquipo =
                buscarEquipoUtilizable(jugador, identificadorCarta);

        if (nuevoEquipo == null) {
            return false;
        }

        // Reutilizamos la acción desequipar:
        // retira el equipo anterior y lo envía al descarte.
        // Si no había equipo, no modifica nada.
        desequipar(jugador);

        // La carta nueva sale de la mano y ocupa la zona de equipo.
        // No se descarta al equiparla.
        manosPorJugador.get(jugador).remove(nuevoEquipo);
        equipamiento.colocarEquipo(jugador, nuevoEquipo);

        registrarEvento(
                jugador,
                "equipa " + nuevoEquipo.tipo().getNombre() + ".",
                null);

        return true;
    }

    private Carta buscarEquipoUtilizable(
            String jugador, String identificadorCarta) {

        // Solo permitimos equipar durante el turno propio,
        // sin ataques pendientes y antes de que venza el tiempo.
        if (fase != Fase.EN_JUEGO
                || hayAccionPendiente()
                || !sigueParticipando(jugador)
                || !jugador.equals(getJugadorDeTurno())
                || identificadorCarta == null
                || System.nanoTime() - vencimientoDelTurno >= 0) {
            return null;
        }

        // Comprobamos el ejemplar exacto y su categoría en la mano real.
        return manosPorJugador.getOrDefault(jugador, List.of()).stream()
                .filter(carta ->
                        carta.identificador().equals(identificadorCarta)
                        && carta.tipo().getCategoria() == CategoriaCarta.EQUIPO)
                .findFirst()
                .orElse(null);
    }

    private boolean robarRecuperacionAlAzar(
            String jugador, String objetivo) {

        if (fase != Fase.EN_JUEGO
                || !sigueParticipando(jugador)
                || objetivo == null
                || jugador.equals(objetivo)
                || !roles.containsKey(objetivo)
                || jugadoresQueAbandonaron.contains(objetivo)
                || jugadoresEliminados.contains(objetivo)) {
            return false;
        }

        // El objetivo puede haber llegado a cero vidas con esta bola,
        // pero todavía no debe haberse procesado su eliminación.
        List<Carta> manoObjetivo = manosPorJugador.get(objetivo);
        List<Carta> manoDestino = manosPorJugador.get(jugador);

        if (manoObjetivo == null || manoDestino == null) {
            return false;
        }

        // Todas las comidas actuales recuperan vidas, incluidas las grupales.
        List<Carta> candidatas = new ArrayList<>(
                manoObjetivo.stream()
                        .filter(carta ->
                                carta.tipo().getCategoria()
                                        == CategoriaCarta.COMIDA)
                        .toList());

        if (candidatas.isEmpty()) {
            return false;
        }

        // Sorteamos entre los ejemplares disponibles sin cambiar
        // el orden de las demás cartas de la mano del objetivo.
        Collections.shuffle(candidatas);
        Carta robada = candidatas.get(0);

        // Transferimos el mismo ejemplar: no pasa por el descarte
        // y no se ejecuta su efecto de curación.
        manoObjetivo.remove(robada);
        manoDestino.add(robada);
        registrarTransferencia(objetivo, "MANO", jugador, robada);

        // Publicamos la acción, pero no revelamos qué carta privada se robó.
        registrarEvento(
                jugador,
                "roba una carta de recuperación de vida de",
                objetivo);

        return true;
    }

    private Carta retirarCartaAleatoriaDeMano(String jugador) {
        if (fase != Fase.EN_JUEGO || !sigueParticipando(jugador)) {
            return null;
        }

        List<Carta> mano = manosPorJugador.get(jugador);

        if (mano == null || mano.isEmpty()) {
            return null;
        }

        // Sorteamos sobre una copia para conservar el orden
        // de las cartas que permanecen en la mano.
        List<Carta> candidatas = new ArrayList<>(mano);
        Collections.shuffle(candidatas);
        Carta elegida = candidatas.get(0);

        // La retiramos sin decidir todavía su destino.
        mano.remove(elegida);
        return elegida;
    }

    private boolean descartarCartaAlAzar(String objetivo) {
        // Carbón reutiliza la retirada y después envía la carta al descarte.
        Carta elegida = retirarCartaAleatoriaDeMano(objetivo);

        if (elegida == null) {
            return false;
        }

        mazo.descartar(elegida);

        registrarEvento(
                objetivo,
                "descarta una carta al azar.",
                null);

        return true;
    }
    
    private boolean intercambiarManos(String jugador, String objetivo) {
        // Esta operación afecta únicamente a participantes activos distintos.
        if (fase != Fase.EN_JUEGO
                || !sigueParticipando(jugador)
                || !sigueParticipando(objetivo)
                || jugador.equals(objetivo)) {
            return false;
        }

        List<Carta> manoJugador = manosPorJugador.get(jugador);
        List<Carta> manoObjetivo = manosPorJugador.get(objetivo);

        // Una mano vacía es válida; una mano inexistente no.
        if (manoJugador == null || manoObjetivo == null) {
            return false;
        }

        // Intercambiamos las listas completas entre sus dueños.
        // No creamos cartas nuevas ni cambiamos sus identificadores.
        manosPorJugador.put(jugador, manoObjetivo);
        manosPorJugador.put(objetivo, manoJugador);
        for (Carta carta : manoJugador) registrarTransferencia(jugador, "MANO", objetivo, carta);
        for (Carta carta : manoObjetivo) registrarTransferencia(objetivo, "MANO", jugador, carta);

        // Los equipos, vidas, roles y habilidades permanecen intactos.
        // Tampoco cambiamos los permisos de ataque del turno.
        registrarEvento(
                jugador,
                "intercambia su mano completa con",
                objetivo);

        return true;
    }

    private boolean robarEquipo(String jugador, String objetivo) {
        // Validamos los participantes antes de retirar una carta.
        if (fase != Fase.EN_JUEGO
                || !sigueParticipando(jugador)
                || !sigueParticipando(objetivo)
                || jugador.equals(objetivo)) {
            return false;
        }

        List<Carta> manoDestino = manosPorJugador.get(jugador);

        if (manoDestino == null) {
            return false;
        }

        // Reutilizamos la retirada, pero no la acción desequipar:
        // el destino de esta carta será una mano, no el descarte.
        Carta equipoRobado = equipamiento.retirarEquipoDe(objetivo);

        if (equipoRobado == null) {
            return false;
        }

        // Conservamos el mismo ejemplar y su identificador.
        // El equipo que ya tenga el ladrón permanece colocado.
        manoDestino.add(equipoRobado);
        registrarTransferencia(objetivo, "EQUIPO", jugador, equipoRobado);

        registrarEvento(
                jugador,
                "roba el equipo " + equipoRobado.tipo().getNombre() + " de",
                objetivo);

        return true;
    }

    private boolean desequipar(String jugador) {
        // Retirar y descartar son pasos distintos.
        // Un futuro robo reutilizará retirarEquipoDe sin descartar la carta.
        Carta equipoRetirado = equipamiento.retirarEquipoDe(jugador);

        if (equipoRetirado == null) {
            return false;
        }

        mazo.descartar(equipoRetirado);

        registrarEvento(
                jugador,
                "desequipa " + equipoRetirado.tipo().getNombre()
                        + " y lo envía al descarte.",
                null);

        return true;
    }

    public synchronized boolean puedeUsarCartaContraEquipo(
            String jugador,
            String identificadorCarta,
            String objetivo) {

        // Permite informar al frontend qué combinaciones puede habilitar.
        return buscarCartaContraEquipoUtilizable(
                jugador, identificadorCarta, objetivo) != null;
    }

    public synchronized boolean usarCartaContraEquipo(
            String jugador,
            String identificadorCarta,
            String objetivo) {

        // Volvemos a validar la solicitud real, aunque el navegador
        // haya mostrado la acción como disponible.
        Carta carta = buscarCartaContraEquipoUtilizable(
                jugador, identificadorCarta, objetivo);

        if (carta == null) {
            return false;
        }

        EfectoCarta efecto = efectosPorTipo.get(carta.tipo());

        // No consumimos una carta cuyo efecto no esté implementado.
        if (efecto == null) {
            return false;
        }

        // Todas las condiciones pasaron antes de modificar el estado.
        // Grinch o En tarlipes se descarta; el destino del equipo
        // lo determina su clase de efecto.
        manosPorJugador.get(jugador).remove(carta);
        mazo.descartar(carta);

        efecto.aplicar(contextoEfectos, jugador, objetivo);

        // Esta acción no consume el permiso de lanzar una Bola de nieve.
        return true;
    }

    private Carta buscarCartaContraEquipoUtilizable(
            String jugador,
            String identificadorCarta,
            String objetivo) {

        // Solo durante el turno propio, antes del vencimiento
        // y sin un ataque esperando respuesta.
        if (fase != Fase.EN_JUEGO
                || hayAccionPendiente()
                || !sigueParticipando(jugador)
                || !jugador.equals(getJugadorDeTurno())
                || identificadorCarta == null
                || System.nanoTime() - vencimientoDelTurno >= 0) {
            return null;
        }

        // El objetivo debe ser otro participante activo.
        // Estar reconectando no impide que sus equipos sean afectados.
        if (!sigueParticipando(objetivo)
                || jugador.equals(objetivo)
                || equipamiento.getEquipoDe(objetivo) == null) {
            return null;
        }

        // Comprobamos el ejemplar exacto en la mano del jugador.
        // Por ahora estas son las dos cartas implementadas para esta acción.
        return manosPorJugador.getOrDefault(jugador, List.of()).stream()
                .filter(carta ->
                        carta.identificador().equals(identificadorCarta)
                        && (carta.tipo() == TipoCarta.GRINCH
                            || carta.tipo() == TipoCarta.EN_TARLIPES))
                .findFirst()
                .orElse(null);
    }

    // Agrupa los dos ejemplares validados sin modificar sus datos.
    private record CartasParaCompartirComida(
            Carta accion,
            Carta comida) {
    }

    public synchronized boolean puedeUsarApagonNavideno(
            String jugador, String identificadorCarta) {

        AtaquePendiente ataque = combate.getAtaquePendiente();

        return ataque != null
                && buscarApagonNavidenoUtilizable(
                        jugador,
                        identificadorCarta,
                        ataque.identificador()) != null;
    }

    public synchronized boolean usarApagonNavideno(
            String jugador,
            String identificadorCarta,
            String identificadorAtaque) {

        Carta apagon = buscarApagonNavidenoUtilizable(
                jugador,
                identificadorCarta,
                identificadorAtaque);

        if (apagon == null) {
            return false;
        }

        EfectoCarta efecto = efectosPorTipo.get(apagon.tipo());

        if (efecto == null) {
            return false;
        }

        // Consumimos el ejemplar sin registrar públicamente su autor.
        manosPorJugador.get(jugador).remove(apagon);
        mazo.descartar(apagon);

        // La validación y la ejecución ocurren bajo el mismo bloqueo.
        // El ataque no puede cambiar entre ambos pasos.
        efecto.aplicar(contextoEfectos, jugador, null);

        return true;
    }

    private Carta buscarApagonNavidenoUtilizable(
            String jugador,
            String identificadorCarta,
            String identificadorAtaque) {

        AtaquePendiente ataque = combate.getAtaquePendiente();

        // Esta intervención necesita un ataque activo.
        // No usamos hayAccionPendiente para rechazarlo.
        if (fase != Fase.EN_JUEGO
                || ataque == null
                || eleccionPendiente != null
                || !sigueParticipando(jugador)
                || identificadorCarta == null
                || identificadorAtaque == null
                || !ataque.identificador().equals(identificadorAtaque)
                || combate.vencioRespuesta()) {
            return null;
        }

        // No comprobamos el dueño del turno: cualquiera puede intervenir,
        // incluido el objetivo o quien lanzó la bola.
        return manosPorJugador.getOrDefault(jugador, List.of()).stream()
                .filter(carta ->
                        carta.identificador().equals(identificadorCarta)
                        && carta.tipo() == TipoCarta.APAGON_NAVIDENO)
                .findFirst()
                .orElse(null);
    }

    public synchronized boolean puedeUsarGuerraDeNieve(
            String jugador, String identificadorCarta) {

        return buscarGuerraDeNieveUtilizable(
                jugador, identificadorCarta) != null;
    }

    public synchronized boolean usarGuerraDeNieve(
            String jugador, String identificadorCarta) {

        Carta accion = buscarGuerraDeNieveUtilizable(
                jugador, identificadorCarta);

        if (accion == null) {
            return false;
        }

        EfectoCarta efecto = efectosPorTipo.get(accion.tipo());

        if (efecto == null) {
            return false;
        }

        // Solo consumimos la carta de Guerra de nieve.
        // Las bolas del recorrido no salen de ninguna mano.
        manosPorJugador.get(jugador).remove(accion);
        mazo.descartar(accion);

        // El efecto prepara el orden y comienza el recorrido.
        efecto.aplicar(contextoEfectos, jugador, null);

        // No modificamos el contador de lanzamientos normales
        // ni el segundo lanzamiento habilitado por Doble entrega.
        return true;
    }

    private Carta buscarGuerraDeNieveUtilizable(
            String jugador, String identificadorCarta) {

        // Solo durante el turno propio, con tiempo disponible
        // y sin ataques, elecciones o recorridos pendientes.
        if (fase != Fase.EN_JUEGO
                || hayAccionPendiente()
                || !sigueParticipando(jugador)
                || !jugador.equals(getJugadorDeTurno())
                || identificadorCarta == null
                || System.nanoTime() - vencimientoDelTurno >= 0) {
            return null;
        }

        // Debe quedar al menos otro participante activo.
        if (getOtrosParticipantesEnOrden(jugador).isEmpty()) {
            return null;
        }

        // Comprobamos el ejemplar exacto en la mano del jugador.
        return manosPorJugador.getOrDefault(jugador, List.of()).stream()
                .filter(carta ->
                        carta.identificador().equals(identificadorCarta)
                        && carta.tipo() == TipoCarta.GUERRA_DE_NIEVE)
                .findFirst()
                .orElse(null);
    }

    public synchronized boolean puedeUsarAmigoInvisible(
            String jugador, String identificadorCarta) {

        return buscarAmigoInvisibleUtilizable(
                jugador, identificadorCarta) != null;
    }

    public synchronized boolean usarAmigoInvisible(
            String jugador, String identificadorCarta) {

        Carta accion = buscarAmigoInvisibleUtilizable(
                jugador, identificadorCarta);

        if (accion == null) {
            return false;
        }

        EfectoCarta efecto = efectosPorTipo.get(accion.tipo());

        if (efecto == null) {
            return false;
        }

        // La acción se descarta antes de reservar las dos opciones.
        manosPorJugador.get(jugador).remove(accion);
        mazo.descartar(accion);

        efecto.aplicar(contextoEfectos, jugador, null);

        return true;
    }

    private Carta buscarAmigoInvisibleUtilizable(
            String jugador, String identificadorCarta) {

        if (fase != Fase.EN_JUEGO
                || hayAccionPendiente()
                || !sigueParticipando(jugador)
                || !jugador.equals(getJugadorDeTurno())
                || identificadorCarta == null
                || System.nanoTime() - vencimientoDelTurno >= 0) {
            return null;
        }

        // Debe existir al menos una carta que podamos obtener.
        //
        // Al descartar la acción, esta quedará arriba del descarte.
        // Las cartas que ya estaban allí podrán reciclarse.
        if (mazo.getCantidadCartas() == 0
                && mazo.getCantidadDescarte() == 0) {
            return null;
        }

        return manosPorJugador.getOrDefault(jugador, List.of()).stream()
                .filter(carta ->
                        carta.identificador().equals(identificadorCarta)
                        && carta.tipo() == TipoCarta.AMIGO_INVISIBLE)
                .findFirst()
                .orElse(null);
    }

    public synchronized boolean puedeUsarCartaAlPoloNorte(
            String jugador, String identificadorCarta) {

        // Permite habilitar la carta en la interfaz.
        return buscarCartaAlPoloNorteUtilizable(
                jugador, identificadorCarta) != null;
    }

    public synchronized boolean usarCartaAlPoloNorte(
            String jugador, String identificadorCarta) {

        Carta accion = buscarCartaAlPoloNorteUtilizable(
                jugador, identificadorCarta);

        if (accion == null) {
            return false;
        }

        EfectoCarta efecto = efectosPorTipo.get(accion.tipo());

        if (efecto == null) {
            return false;
        }

        // La acción se juega primero y no forma parte de los aportes.
        manosPorJugador.get(jugador).remove(accion);
        mazo.descartar(accion);

        // El efecto recoge todos los aportes antes de repartir.
        efecto.aplicar(contextoEfectos, jugador, null);

        // No modifica equipos ni permisos de lanzamiento.
        return true;
    }

    private Carta buscarCartaAlPoloNorteUtilizable(
            String jugador, String identificadorCarta) {

        // Solo durante el turno propio, sin ataques pendientes
        // y antes de que termine el tiempo disponible.
        if (fase != Fase.EN_JUEGO
                || hayAccionPendiente()
                || !sigueParticipando(jugador)
                || !jugador.equals(getJugadorDeTurno())
                || identificadorCarta == null
                || System.nanoTime() - vencimientoDelTurno >= 0) {
            return null;
        }

        // Puede jugarse aunque sea la única carta del jugador.
        // En ese caso no aportará ni recibirá, pero los demás sí
        // participarán cuando tengan cartas.
        return manosPorJugador.getOrDefault(jugador, List.of()).stream()
                .filter(carta ->
                        carta.identificador().equals(identificadorCarta)
                        && carta.tipo() == TipoCarta.CARTA_AL_POLO_NORTE)
                .findFirst()
                .orElse(null);
    }

    public synchronized boolean puedeUsarTeGuardeUnPlato(
            String jugador,
            String identificadorAccion,
            String identificadorComida,
            String objetivo) {

        // Permite informar al frontend las combinaciones disponibles.
        return buscarCartasParaCompartirComida(
                jugador,
                identificadorAccion,
                identificadorComida,
                objetivo) != null;
    }

    public synchronized boolean usarTeGuardeUnPlato(
            String jugador,
            String identificadorAccion,
            String identificadorComida,
            String objetivo) {

        CartasParaCompartirComida seleccion =
                buscarCartasParaCompartirComida(
                        jugador,
                        identificadorAccion,
                        identificadorComida,
                        objetivo);

        if (seleccion == null) {
            return false;
        }

        EfectoCarta efecto = efectosPorTipo.get(
                seleccion.accion().tipo());

        if (efecto == null) {
            return false;
        }

        // Toda la combinación fue validada antes de consumir las cartas.
        List<Carta> mano = manosPorJugador.get(jugador);

        mano.remove(seleccion.accion());
        mazo.descartar(seleccion.accion());

        mano.remove(seleccion.comida());
        mazo.descartar(seleccion.comida());

        // El efecto aplica la curación al objetivo elegido.
        efecto.aplicar(contextoEfectos, jugador, objetivo);

        return true;
    }

    private CartasParaCompartirComida buscarCartasParaCompartirComida(
            String jugador,
            String identificadorAccion,
            String identificadorComida,
            String objetivo) {

        // Solo durante el turno propio, sin ataques pendientes
        // y antes de que venza el tiempo.
        if (fase != Fase.EN_JUEGO
                || hayAccionPendiente()
                || !sigueParticipando(jugador)
                || !jugador.equals(getJugadorDeTurno())
                || identificadorAccion == null
                || identificadorComida == null
                || identificadorAccion.equals(identificadorComida)
                || System.nanoTime() - vencimientoDelTurno >= 0) {
            return null;
        }

        // Debe ayudar a otro participante con vidas faltantes.
        // puedeRecuperarVidas también excluye eliminados y abandonados.
        if (jugador.equals(objetivo)
                || !puedeRecuperarVidas(objetivo)) {
            return null;
        }

        List<Carta> mano = manosPorJugador.getOrDefault(
                jugador, List.of());

        // Ambos ejemplares deben pertenecer a la misma mano.
        Carta accion = mano.stream()
                .filter(carta ->
                        carta.identificador().equals(identificadorAccion)
                        && carta.tipo() == TipoCarta.TE_GUARDE_UN_PLATO)
                .findFirst()
                .orElse(null);

        Carta comida = mano.stream()
                .filter(carta ->
                        carta.identificador().equals(identificadorComida)
                        && carta.tipo().getCategoria() == CategoriaCarta.COMIDA
                        && !esComidaGrupal(carta.tipo()))
                .findFirst()
                .orElse(null);

        if (accion == null || comida == null) {
            return null;
        }

        return new CartasParaCompartirComida(accion, comida);
    }

    public synchronized boolean puedeUsarCarbon(
            String jugador,
            String identificadorCarta,
            String objetivo) {

        // Informa al frontend qué objetivos puede habilitar.
        return buscarCarbonUtilizable(
                jugador, identificadorCarta, objetivo) != null;
    }

    public synchronized boolean usarCarbon(
            String jugador,
            String identificadorCarta,
            String objetivo) {

        Carta carbon = buscarCarbonUtilizable(
                jugador, identificadorCarta, objetivo);

        if (carbon == null) {
            return false;
        }

        EfectoCarta efecto = efectosPorTipo.get(carbon.tipo());

        if (efecto == null) {
            return false;
        }

        // Consumimos Carbón únicamente después de validar toda la jugada.
        manosPorJugador.get(jugador).remove(carbon);
        mazo.descartar(carbon);

        efecto.aplicar(contextoEfectos, jugador, objetivo);

        // No modifica el permiso para lanzar Bolas de nieve.
        return true;
    }

    private Carta buscarCarbonUtilizable(
            String jugador,
            String identificadorCarta,
            String objetivo) {

        // Solo durante el turno propio, sin ataques pendientes
        // y antes de que venza el tiempo disponible.
        if (fase != Fase.EN_JUEGO
                || hayAccionPendiente()
                || !sigueParticipando(jugador)
                || !jugador.equals(getJugadorDeTurno())
                || identificadorCarta == null
                || System.nanoTime() - vencimientoDelTurno >= 0) {
            return null;
        }

        // El objetivo debe ser otro participante activo con cartas.
        // Si no tiene ninguna, rechazamos sin consumir Carbón.
        if (!sigueParticipando(objetivo)
                || jugador.equals(objetivo)
                || manosPorJugador.getOrDefault(
                        objetivo, List.of()).isEmpty()) {
            return null;
        }

        // Comprobamos que el ejemplar exacto pertenezca al jugador.
        return manosPorJugador.getOrDefault(jugador, List.of()).stream()
                .filter(carta ->
                        carta.identificador().equals(identificadorCarta)
                        && carta.tipo() == TipoCarta.CARBON)
                .findFirst()
                .orElse(null);
    }

    public synchronized boolean puedeUsarIntercambioDeRegalos(
            String jugador,
            String identificadorCarta,
            String objetivo) {

        // Permite informar al frontend los objetivos disponibles.
        return buscarIntercambioDeRegalosUtilizable(
                jugador, identificadorCarta, objetivo) != null;
    }

    public synchronized boolean usarIntercambioDeRegalos(
            String jugador,
            String identificadorCarta,
            String objetivo) {

        Carta intercambio = buscarIntercambioDeRegalosUtilizable(
                jugador, identificadorCarta, objetivo);

        if (intercambio == null) {
            return false;
        }

        EfectoCarta efecto = efectosPorTipo.get(intercambio.tipo());

        if (efecto == null) {
            return false;
        }

        // Primero descartamos la carta utilizada.
        // Por eso no se entrega al objetivo durante el intercambio.
        manosPorJugador.get(jugador).remove(intercambio);
        mazo.descartar(intercambio);

        efecto.aplicar(contextoEfectos, jugador, objetivo);

        return true;
    }

    private Carta buscarIntercambioDeRegalosUtilizable(
            String jugador,
            String identificadorCarta,
            String objetivo) {

        // Validamos todo antes de consumir la carta.
        if (fase != Fase.EN_JUEGO
                || hayAccionPendiente()
                || !sigueParticipando(jugador)
                || !jugador.equals(getJugadorDeTurno())
                || identificadorCarta == null
                || System.nanoTime() - vencimientoDelTurno >= 0) {
            return null;
        }

        // El objetivo debe ser otro participante activo.
        if (!sigueParticipando(objetivo)
                || jugador.equals(objetivo)
                || !manosPorJugador.containsKey(jugador)
                || !manosPorJugador.containsKey(objetivo)) {
            return null;
        }

        // No exigimos una cantidad mínima de cartas:
        // las manos vacías también pueden intercambiarse.
        return manosPorJugador.get(jugador).stream()
                .filter(carta ->
                        carta.identificador().equals(identificadorCarta)
                        && carta.tipo() == TipoCarta.INTERCAMBIO_DE_REGALOS)
                .findFirst()
                .orElse(null);
    }

    public synchronized boolean puedeUsarRegaloEquivocado(
            String jugador, String identificadorCarta) {

        // Informa al frontend si puede habilitar esta carta.
        return buscarRegaloEquivocadoUtilizable(
                jugador, identificadorCarta) != null;
    }

    public synchronized boolean usarRegaloEquivocado(
            String jugador, String identificadorCarta) {

        // Validamos otra vez al recibir la solicitud real.
        Carta regalo = buscarRegaloEquivocadoUtilizable(
                jugador, identificadorCarta);

        if (regalo == null) {
            return false;
        }

        EfectoCarta efecto = efectosPorTipo.get(regalo.tipo());

        if (efecto == null) {
            return false;
        }

        // Primero jugamos y descartamos Regalo equivocado.
        // Su efecto contará únicamente las cartas restantes.
        manosPorJugador.get(jugador).remove(regalo);
        mazo.descartar(regalo);

        efecto.aplicar(contextoEfectos, jugador, null);

        // No modifica el equipo ni el permiso de lanzar bolas.
        return true;
    }

    private Carta buscarRegaloEquivocadoUtilizable(
            String jugador, String identificadorCarta) {

        // Solo durante el turno propio, sin ataques pendientes
        // y antes de que termine el tiempo disponible.
        if (fase != Fase.EN_JUEGO
                || hayAccionPendiente()
                || !sigueParticipando(jugador)
                || !jugador.equals(getJugadorDeTurno())
                || identificadorCarta == null
                || System.nanoTime() - vencimientoDelTurno >= 0) {
            return null;
        }

        List<Carta> mano = manosPorJugador.getOrDefault(
                jugador, List.of());

        // Debe tener Regalo equivocado y al menos otra carta.
        // Rechazamos antes de consumir o descartar cualquier ejemplar.
        if (mano.size() < 2) {
            return null;
        }

        // No basta con indicar el tipo: el ejemplar exacto
        // tiene que pertenecer a la mano del jugador.
        return mano.stream()
                .filter(carta ->
                        carta.identificador().equals(identificadorCarta)
                        && carta.tipo() == TipoCarta.REGALO_EQUIVOCADO)
                .findFirst()
                .orElse(null);
    }

    public synchronized boolean puedeUsarComida(
            String jugador, String identificadorCarta) {

        // Sirve para informar al frontend qué cartas puede habilitar.
        // Al jugar una comida volvemos a comprobar todas las condiciones.
        return buscarComidaUtilizable(jugador, identificadorCarta) != null;
    }

    public synchronized boolean usarComida(
            String jugador, String identificadorCarta) {

        Carta comida = buscarComidaUtilizable(jugador, identificadorCarta);

        if (comida == null) {
            return false;
        }

        EfectoCarta efecto = efectosPorTipo.get(comida.tipo());

        // Una carta sin efecto implementado no debe consumirse.
        if (efecto == null) {
            return false;
        }

        // Todas las condiciones fueron comprobadas antes de modificar la mano.
        manosPorJugador.get(jugador).remove(comida);
        mazo.descartar(comida);

        // Comer no consume el permiso de lanzar una Bola de nieve.
        // El reloj del turno continúa corriendo.
        efecto.aplicar(contextoEfectos, jugador, null);

        return true;
    }

    private Carta buscarComidaUtilizable(
            String jugador, String identificadorCarta) {

        // Solo se puede comer durante el turno propio,
        // mientras siga participando y no haya un ataque pendiente.
        if (fase != Fase.EN_JUEGO
                || hayAccionPendiente()
                || !sigueParticipando(jugador)
                || !jugador.equals(getJugadorDeTurno())
                || identificadorCarta == null
                || System.nanoTime() - vencimientoDelTurno >= 0) {
            return null;
        }

        // Buscamos el ejemplar exacto en la mano real del jugador.
        Carta comida = manosPorJugador.getOrDefault(jugador, List.of())
                .stream()
                .filter(carta ->
                        carta.identificador().equals(identificadorCarta)
                        && carta.tipo().getCategoria() == CategoriaCarta.COMIDA)
                .findFirst()
                .orElse(null);

        if (comida == null) {
            return null;
        }

        // Una comida grupal puede servir aunque quien la juega
        // tenga todas sus vidas: alcanza con que otro pueda recuperarse.
        boolean alguienPuedeRecuperarse = esComidaGrupal(comida.tipo())
                ? roles.keySet().stream()
                        .anyMatch(this::puedeRecuperarVidas)
                : puedeRecuperarVidas(jugador);

        // Si nadie puede beneficiarse, conservamos la carta en la mano.
        return alguienPuedeRecuperarse ? comida : null;
    }

    private boolean puedeRecuperarVidas(String jugador) {
        // Excluye eliminados y abandonados; incluye desconectados.
        return sigueParticipando(jugador)
                && vidasPorJugador.get(jugador)
                        < vidasMaximasPorJugador.get(jugador);
    }

    private boolean tienePermisoDeLanzamiento(String jugador) {
        if (bolasLanzadasEnTurno == 0) {
            return true;
        }

        // Nunca permitimos una tercera bola.
        if (bolasLanzadasEnTurno != 1 || !segundaBolaHabilitada) {
            return false;
        }

        // El beneficio exige que el equipo siga colocado.
        Carta equipo = equipamiento.getEquipoDe(jugador);

        EfectoAlFinalizarBola efecto = equipo == null
                ? null
                : efectosAlFinalizarBola.get(equipo.tipo());

        return efecto != null
                && efecto.permiteSegundaBola(
                        ResultadoBolaDeNieve.BLOQUEADA,
                        bolasLanzadasEnTurno);
    }

    public synchronized boolean lanzarBolaDeNieve(String atacante, String identificadorCarta, String objetivo) {

        // Solo puede lanzar el jugador de turno, mientras no haya
        // otro ataque pendiente y conserve su permiso para lanzar.
        if (fase != Fase.EN_JUEGO
                || hayAccionPendiente()
                || !tienePermisoDeLanzamiento(atacante)
                || !sigueParticipando(atacante)
                || !atacante.equals(getJugadorDeTurno())) {
            return false;
        }

        // El objetivo debe seguir participando y ser otro jugador.
        if (!sigueParticipando(objetivo) || atacante.equals(objetivo)) {
            return false;
        }

        List<Carta> mano = manosPorJugador.get(atacante);

        // Buscamos la copia exacta dentro de la mano del atacante.
        // No alcanza con que el navegador diga que tiene una bola.
        Carta bola = mano.stream()
                .filter(carta ->
                        carta.identificador().equals(identificadorCarta)
                        && carta.tipo() == TipoCarta.BOLA_DE_NIEVE)
                .findFirst()
                .orElse(null);

        if (bola == null) {
            return false;
        }

        // Comprobamos el límite de tiempo antes de modificar el estado.
        if (System.nanoTime() - vencimientoDelTurno >= 0) {
            return false;
        }

        // Todas las validaciones pasaron: guardamos el tiempo restante
        // y consumimos la carta y el permiso de ataque.
        pausarRelojDeTurno();
        mano.remove(bola);
        mazo.descartar(bola);
        // Solo incrementamos después de validar y consumir la carta.
        bolasLanzadasEnTurno++;

        // Abrimos una espera nueva, con su propio identificador y plazo.
        // Las vidas todavía no cambian: primero puede haber una defensa.
        // Ejecutamos el comportamiento asociado a la carta ya validada.
        efectosPorTipo.get(bola.tipo()).aplicar(contextoEfectos, atacante, objetivo);

        return true;
    }

    public synchronized boolean responderAtaque(String identificador,String identificadorAtaque,String identificadorCarta) {

        // Solo puede responder el objetivo del ataque actual.
        // El identificador del ataque evita aceptar respuestas atrasadas.
        if (fase != Fase.EN_JUEGO
                || combate.getAtaquePendiente() == null
                || combate.getAtaquePendiente().sinDefensaPropia()
                || !combate.getAtaquePendiente().identificador().equals(identificadorAtaque)
                || !combate.getAtaquePendiente().objetivo().equals(identificador)
                || !sigueParticipando(identificador)
                || identificadorCarta == null) {
            return false;
        }

        // Si venció la respuesta, su resultado lo procesa el servidor.
        // Combate determina si el plazo ya terminó.
        if (combate.vencioRespuesta()) {
            return false;
        }

        // Una selección vacía significa aceptar el daño sin gastar defensa.
        if (identificadorCarta.isEmpty()) {
            resolverDanioPendiente();
            return true;
        }

        List<Carta> mano = manosPorJugador.get(identificador);

        // La defensa debe existir en la mano del jugador que responde.
        Carta defensa = mano.stream()
                .filter(carta ->
                        carta.identificador().equals(identificadorCarta)
                        && (carta.tipo() == TipoCarta.ESQUIVAR
                            || carta.tipo() == TipoCarta.DEVOLVER))
                .findFirst()
                .orElse(null);

        if (defensa == null) {
            return false;
        }

        // Para devolver, el otro participante debe seguir en juego.
        if (defensa.tipo() == TipoCarta.DEVOLVER
                && !sigueParticipando(combate.getAtaquePendiente().atacante())) {
            return false;
        }

        // Resolvemos el destinatario antes de que el efecto cambie
        // o cierre el ataque. Esquivar no utiliza este argumento.
        String objetivoDelEfecto = combate.getAtaquePendiente().atacante();

        // Todas las validaciones anteriores se conservan.
        // Consumimos únicamente la carta que pertenece a quien responde.
        mano.remove(defensa);
        mazo.descartar(defensa);

        // Cada defensa resuelve su comportamiento en su propia clase.
        efectosPorTipo.get(defensa.tipo())
                .aplicar(contextoEfectos, identificador, objetivoDelEfecto);

        return true;
    }

    public synchronized boolean resolverAtaqueSiVencio() {
        if (fase != Fase.EN_JUEGO || !combate.hayAtaquePendiente()) {
            return false;
        }

        if (!combate.vencioRespuesta()) {
            return false;
        }

        // Partida sigue aplicando el daño y comprobando las eliminaciones.
        resolverDanioPendiente();
        return true;
    }

    private void aplicarHabilidadAlCausarDanio(
        String atacante,
        String objetivo,
        int danioAplicado) {

        // Solo admitimos daño efectivo de una bola del turno propio.
        // Los recorridos, incluida Guerra de nieve, quedan excluidos.
        if (fase != Fase.EN_JUEGO
                || combate.getOrigen() != OrigenBolaDeNieve.DESDE_LA_MANO
                || recorridoPendiente != null
                || danioAplicado <= 0
                || bolasLanzadasEnTurno <= 0
                || !sigueParticipando(atacante)
                || !atacante.equals(getJugadorDeTurno())) {
            return;
        }

        // Si el objetivo quedó sin vidas, su eliminación ya descartará
        // toda la mano. No hace falta un descarte adicional.
        if (!sigueParticipando(objetivo)) {
            return;
        }

        HabilidadAlCausarDanio habilidad =
                habilidadesAlCausarDanio.get(
                        habilidadesElegidas.get(atacante));

        if (habilidad != null) {
            habilidad.aplicar(
                    contextoHabilidades,
                    atacante,
                    objetivo,
                    danioAplicado);
        }
    }

    private int aplicarDanioDirecto(String objetivo, int cantidad) {
        // La represalia de Bully no activa beneficios de una Bola de nieve.
        // Sí permite salvarse mediante Lo recalentado de anoche.
        return aplicarDanio(objetivo, cantidad, null);
    }

    private int aplicarDanio(
            String objetivo,
            int cantidad,
            String atacanteDeBola) {

        if (fase != Fase.EN_JUEGO
                || cantidad <= 0
                || !sigueParticipando(objetivo)) {
            return 0;
        }

        int vidasActuales = vidasPorJugador.get(objetivo);
        int danioAplicado = Math.min(cantidad, vidasActuales);

        // Primero comprobamos si un equipo evita el daño letal.
        if (danioAplicado == vidasActuales) {
            Carta equipo = equipamiento.getEquipoDe(objetivo);

            EfectoAnteDanioLetal efecto = equipo == null
                    ? null
                    : efectosAnteDanioLetal.get(equipo.tipo());

            if (efecto != null
                    && efecto.aplicar(contextoEfectos, objetivo)) {

                // Sin daño aplicado no se activa la Pinza.
                return 0;
            }
        }

        int vidasRestantes = vidasActuales - danioAplicado;
        vidasPorJugador.put(objetivo, vidasRestantes);

        registrarEvento(
                objetivo,
                "recibe " + danioAplicado
                        + " de daño. Le quedan "
                        + vidasRestantes + " vidas.",
                null);

        // Solo las bolas activan estos beneficios.
        // El objetivo todavía conserva su mano, incluso con cero vidas.
        if (atacanteDeBola != null
                && sigueParticipando(atacanteDeBola)) {

            Carta equipoAtacante =
                    equipamiento.getEquipoDe(atacanteDeBola);

            EfectoAlCausarDanio efecto = equipoAtacante == null
                    ? null
                    : efectosAlCausarDanio.get(equipoAtacante.tipo());

            if (efecto != null) {
                efecto.aplicar(
                        contextoEfectos, atacanteDeBola, objetivo);
            }
        }

        // El equipo ya resolvió su beneficio.
        // Ahora consultamos las habilidades ofensivas permitidas.
        aplicarHabilidadAlCausarDanio(
                atacanteDeBola,
                objetivo,
                danioAplicado);

        // Después del posible robo se descarta el resto de la mano
        // y se comprueba el resultado de la eliminación.
        if (vidasRestantes == 0) {
            eliminarJugador(objetivo);
        }

        return danioAplicado;
    }

    private void resolverDanioPendiente() {
        AtaquePendiente ataque = combate.getAtaquePendiente();

        if (ataque == null) {
            return;
        }

        String objetivo = ataque.objetivo();
        String jugadorDeTurno = getJugadorDeTurno();

        // Conservamos el equipo para permitir su última represalia.
        Carta equipoAlRecibirDanio =
                equipamiento.getEquipoDe(objetivo);

        // Las eliminaciones conservan su orden interno.
        // Sus mensajes se publican después del daño y sus represalias.
        eventosDeEliminacionDiferidos = new ArrayList<>();

        try {
            int danioAplicado = aplicarDanio(
                    objetivo,
                    1,
                    ataque.atacante());

            if (danioAplicado > 0
                    && fase == Fase.EN_JUEGO
                    && equipoAlRecibirDanio != null) {

                EfectoAlRecibirDanio efecto =
                        efectosAlRecibirDanio.get(
                                equipoAlRecibirDanio.tipo());

                if (efecto != null) {
                    // Puede responder aunque su dueño haya sido eliminado,
                    // siempre que la partida continúe.
                    efecto.aplicar(
                            contextoEfectos,
                            objetivo,
                            ataque.atacante());
                }
            }
        } finally {
            // Mostramos las eliminaciones después de las represalias,
            // respetando el orden en que ocurrieron.
            eventosPendientes.addAll(eventosDeEliminacionDiferidos);
            eventosDeEliminacionDiferidos = null;
        }

        // Finalizamos esta bola antes de continuar el recorrido o el turno.
        cerrarAtaquePendiente(ResultadoBolaDeNieve.IMPACTO);

        if (fase == Fase.EN_JUEGO
                && jugadorDeTurno != null
                && !sigueParticipando(jugadorDeTurno)) {

            avanzarTurno();
        }
    }

    private void iniciarRecorridoPendiente(
            RecorridoPendiente recorrido,
            EfectoRecorrido efecto) {

        Objects.requireNonNull(recorrido);
        Objects.requireNonNull(efecto);

        if (fase != Fase.EN_JUEGO
                || hayAccionPendiente()
                || recorridoPendiente != null
                || !sigueParticipando(recorrido.iniciador())) {
            throw new IllegalStateException(
                    "No se puede iniciar el recorrido");
        }

        if (efecto.pausaTurno()) {
            pausarRelojDeTurno();
        }

        recorridoPendiente = recorrido;
        efectoRecorrido = efecto;

        continuarRecorridoPendiente();
    }

    private void continuarRecorridoPendiente() {
        while (recorridoPendiente != null) {
            // No avanzamos mientras el paso actual espera una respuesta.
            if (combate.hayAtaquePendiente() || eleccionPendiente != null) {
                return;
            }

            // Comprobamos el resultado antes de iniciar otro paso.
            evaluarResultado();

            String iniciador = recorridoPendiente.iniciador();

            if (jugadoresEliminados.contains(iniciador)) {
                finalizarRecorridoPendiente(
                        EfectoRecorrido.MotivoFinalizacion.INICIADOR_ELIMINADO);
                return;
            }

            if (jugadoresQueAbandonaron.contains(iniciador)) {
                finalizarRecorridoPendiente(
                        EfectoRecorrido.MotivoFinalizacion.INICIADOR_ABANDONO);
                return;
            }

            if (fase != Fase.EN_JUEGO) {
                finalizarRecorridoPendiente(
                        EfectoRecorrido.MotivoFinalizacion.PARTIDA_TERMINADA);
                return;
            }

            if (!recorridoPendiente.hayParticipantesPendientes()) {
                finalizarRecorridoPendiente(
                        EfectoRecorrido.MotivoFinalizacion.COMPLETADO);
                return;
            }

            String participante =
                    recorridoPendiente.getSiguienteParticipante();

            // Guardamos el siguiente paso antes de ejecutar el actual.
            // Si queda esperando, después retomaremos desde esa posición.
            recorridoPendiente = recorridoPendiente.avanzar();

            EfectoRecorrido.ResultadoPaso resultado =
                    efectoRecorrido.ejecutarPaso(
                            contextoEfectos,
                            iniciador,
                            participante);

            if (resultado
                    == EfectoRecorrido.ResultadoPaso.ESPERANDO_RESPUESTA) {
                return;
            }
        }
    }

    private void finalizarRecorridoPendiente(
            EfectoRecorrido.MotivoFinalizacion motivo) {

        if (recorridoPendiente == null) {
            return;
        }

        RecorridoPendiente terminado = recorridoPendiente;
        EfectoRecorrido efecto = efectoRecorrido;

        // Retiramos primero el recorrido para evitar procesarlo dos veces.
        recorridoPendiente = null;
        efectoRecorrido = null;

        // Una interrupción también libera la respuesta del paso actual.
        combate.cerrarAtaque();
        cancelarEleccionPendiente();

        if (efecto.pausaTurno()) {
            if (fase == Fase.EN_JUEGO) {
                vencimientoDelTurno =
                        System.nanoTime() + tiempoDeTurnoPausado;
            }

            tiempoDeTurnoPausado = 0;
        }

        // El mensaje específico pertenece al efecto que inició el recorrido.
        efecto.finalizar(
                contextoEfectos,
                terminado.iniciador(),
                motivo);
    }

    private void finalizarAtaqueDeHabilidad(
    ResultadoBolaDeNieve resultadoBola) {

        if (ataqueDeHabilidadPendiente == null) {
            return;
        }

        AtaqueDeHabilidadPendiente activacion =
                ataqueDeHabilidadPendiente;

        // Liberamos primero la activación para no finalizarla dos veces.
        ataqueDeHabilidadPendiente = null;

        HabilidadActivable habilidad =
                habilidadesActivables.get(activacion.habilidad());

        if (habilidad != null) {
            habilidad.finalizarAtaque(
                    contextoHabilidades,
                    activacion.iniciador(),
                    activacion.recursoComprometido(),
                    resultadoBola);
        }
    }

    private void cancelarAtaqueSinContinuar() {
        if (!combate.hayAtaquePendiente()) {
            return;
        }

        // Apagón también consume el recurso comprometido.
        finalizarAtaqueDeHabilidad(ResultadoBolaDeNieve.CANCELADA);

        // No usamos cerrarAtaquePendiente:
        // ese método podría iniciar el siguiente ataque del recorrido.
        combate.cerrarAtaque();

        // Si hay un recorrido, su finalización administra el reloj.
        // El efecto que cancela decide también si lo interrumpe.
        if (recorridoPendiente == null) {
            if (fase == Fase.EN_JUEGO) {
                vencimientoDelTurno =
                        System.nanoTime() + tiempoDeTurnoPausado;
            }

            tiempoDeTurnoPausado = 0;
        }

        // No contamos esto como un bloqueo ni habilitamos Doble entrega.
        // El mensaje de la cancelación lo registra el efecto que la provocó.
    }

    private void pausarRelojDeTurno() {
        // Guardamos lo que quedaba, sin regalar otro minuto.
        tiempoDeTurnoPausado = Math.max(
                0, vencimientoDelTurno - System.nanoTime());
    }

    private void cerrarAtaquePendiente() {
        // Los cierres sin resultado explícito son cancelaciones,
        // por ejemplo, cuando alguien abandona.
        cerrarAtaquePendiente(ResultadoBolaDeNieve.CANCELADA);
    }

    private void cerrarAtaquePendiente(ResultadoBolaDeNieve resultadoBola) {
        if (!combate.hayAtaquePendiente()) {
            return;
        }

        // Conservamos el origen antes de limpiar el combate.
        OrigenBolaDeNieve origenFinalizado = combate.getOrigen();

        // Las devoluciones ya terminaron: resolvemos el recurso comprometido.
        finalizarAtaqueDeHabilidad(resultadoBola);

        combate.cerrarAtaque();

        if (recorridoPendiente != null) {
            // El paso terminó: continuamos la guerra o la interrumpimos.
            // No reanudamos todavía el reloj ni consultamos Doble entrega.
            continuarRecorridoPendiente();
            return;
        }

        // Resolución normal de una bola lanzada desde la mano.
        if (fase == Fase.EN_JUEGO) {
            vencimientoDelTurno =
                    System.nanoTime() + tiempoDeTurnoPausado;

            String jugadorDeTurno = getJugadorDeTurno();

            // Doble entrega solo considera bolas lanzadas desde la mano.
            if (origenFinalizado == OrigenBolaDeNieve.DESDE_LA_MANO
                    && sigueParticipando(jugadorDeTurno)) {
                Carta equipo =
                        equipamiento.getEquipoDe(jugadorDeTurno);

                EfectoAlFinalizarBola efecto = equipo == null
                        ? null
                        : efectosAlFinalizarBola.get(equipo.tipo());

                if (efecto != null
                        && efecto.permiteSegundaBola(
                                resultadoBola,
                                bolasLanzadasEnTurno)) {

                    segundaBolaHabilitada = true;
                    efecto.activar(contextoEfectos, jugadorDeTurno);
                }
            }
        }

        tiempoDeTurnoPausado = 0;
    }

    private HabilidadActivable buscarHabilidadActivable(String jugador) {
        // Condiciones generales compartidas por las habilidades
        // voluntarias que se utilizan durante el turno propio.
        if (fase != Fase.EN_JUEGO
                || hayAccionPendiente()
                || !sigueParticipando(jugador)
                || !jugador.equals(getJugadorDeTurno())
                || habilidadesUsadasEnTurno.contains(jugador)
                || System.nanoTime() - vencimientoDelTurno >= 0) {
            return null;
        }

        Habilidad elegida = habilidadesElegidas.get(jugador);

        if (elegida == null) {
            return null;
        }

        HabilidadActivable habilidad = habilidadesActivables.get(elegida);

        // Cada implementación comprueba sus requisitos particulares.
        // Por ejemplo: tener un equipo activo.
        if (habilidad == null
                || !habilidad.puedeUsarse(contextoHabilidades, jugador)) {
            return null;
        }

        return habilidad;
    }

    public synchronized boolean puedeUsarHabilidad(String jugador) {
        HabilidadActivable habilidad =
                buscarHabilidadActivable(jugador);

        if (habilidad == null) {
            return false;
        }

        // Una habilidad que exige objetivo necesita al menos uno válido.
        return !habilidad.requiereObjetivo()
                || !habilidad.getObjetivosDisponibles(
                        contextoHabilidades, jugador).isEmpty();
    }

    public synchronized List<String> getObjetivosDeHabilidad(String jugador) {
        HabilidadActivable habilidad =
                buscarHabilidadActivable(jugador);

        if (habilidad == null || !habilidad.requiereObjetivo()) {
            return List.of();
        }

        // No exponemos una colección modificable.
        return List.copyOf(
                habilidad.getObjetivosDisponibles(
                        contextoHabilidades, jugador));
    }

    // Información para presentar los controles de la habilidad propia.
    // No incluye cartas privadas ni identificadores de acceso ajenos
    // que deban enviarse directamente al navegador.
    public record EstadoHabilidadActivable(
            Habilidad habilidad,
            int numeroDeTurno,
            boolean puedeUsarse,
            boolean requiereObjetivo,
            List<String> objetivos) {

        public EstadoHabilidadActivable {
            objetivos = List.copyOf(objetivos);
        }
    }

    public synchronized EstadoHabilidadActivable getEstadoHabilidadActivable(
            String jugador) {

        if (fase != Fase.EN_JUEGO) {
            return null;
        }

        Habilidad elegida = habilidadesElegidas.get(jugador);

        HabilidadActivable habilidad = elegida == null
                ? null
                : habilidadesActivables.get(elegida);

        if (habilidad == null) {
            return null;
        }

        return new EstadoHabilidadActivable(
                elegida,
                numeroDeTurno,
                puedeUsarHabilidad(jugador),
                habilidad.requiereObjetivo(),
                getObjetivosDeHabilidad(jugador));
    }

    public synchronized boolean usarHabilidad(
            String jugador,
            Habilidad habilidadSolicitada,
            int turnoEsperado,
            String objetivo) {

        // Rechazamos solicitudes de otra habilidad o de un turno anterior.
        if (habilidadSolicitada == null
                || habilidadSolicitada != habilidadesElegidas.get(jugador)
                || turnoEsperado != numeroDeTurno) {
            return false;
        }

        HabilidadActivable habilidad =
                buscarHabilidadActivable(jugador);

        if (habilidad == null) {
            return false;
        }

        if (habilidad.requiereObjetivo()) {
            // La selección del navegador no otorga permisos:
            // comprobamos nuevamente el objetivo en el servidor.
            if (objetivo == null
                    || !habilidad.getObjetivosDisponibles(
                            contextoHabilidades, jugador).contains(objetivo)) {
                return false;
            }
        } else if (objetivo != null) {
            // Una habilidad sin objetivo no acepta un destinatario agregado.
            return false;
        }

        // Consumimos el uso solo después de validar toda la solicitud.
        // Las habilidades activables no deben registrarlo nuevamente
        // dentro de su método aplicar.
        if (!contextoHabilidades.registrarUsoUnicoEnTurno(jugador)) {
            return false;
        }

        habilidad.aplicar(contextoHabilidades, jugador, objetivo);
        return true;
    }

    public synchronized boolean puedeLanzarBolaDeNieve(String identificador) {
        // Este permiso dibuja los controles.
        // lanzarBolaDeNieve vuelve a validar la solicitud real.
        return fase == Fase.EN_JUEGO
                && !hayAccionPendiente()
                && sigueParticipando(identificador)
                && identificador.equals(getJugadorDeTurno())
                && tienePermisoDeLanzamiento(identificador)
                && System.nanoTime() - vencimientoDelTurno < 0
                && manosPorJugador.getOrDefault(
                        identificador, List.of()).stream()
                        .anyMatch(carta ->
                                carta.tipo() == TipoCarta.BOLA_DE_NIEVE);
    }

        public synchronized boolean seleccionarCartasDeEleccion(
            String jugador,
            String identificadorEleccion,
            List<String> identificadoresCartas) {

        EleccionPendiente eleccion = buscarEleccionRespondible(
                jugador, identificadorEleccion);

        if (eleccion == null) {
            return false;
        }

        EfectoEleccionPendiente efecto =
                efectosDeEleccion.get(eleccion.tipo());

        // El efecto valida cantidad, opciones y etapa correspondiente.
        return efecto != null
                && efecto.seleccionarCartas(
                        contextoEfectos,
                        eleccion,
                        identificadoresCartas);
    }

    public synchronized boolean seleccionarDestinatarioDeEleccion(
            String jugador,
            String identificadorEleccion,
            String destinatario) {

        EleccionPendiente eleccion = buscarEleccionRespondible(
                jugador, identificadorEleccion);

        if (eleccion == null) {
            return false;
        }

        EfectoEleccionPendiente efecto =
                efectosDeEleccion.get(eleccion.tipo());

        // El efecto comprueba quién puede recibir y realiza la entrega.
        return efecto != null
                && efecto.seleccionarDestinatario(
                        contextoEfectos,
                        eleccion,
                        destinatario);
    }

    private EleccionPendiente buscarEleccionRespondible(
            String jugador,
            String identificadorEleccion) {

        // Rechazamos respuestas ajenas, atrasadas o fuera de tiempo.
        if (fase != Fase.EN_JUEGO
                || eleccionPendiente == null
                || !sigueParticipando(jugador)
                || !eleccionPendiente.jugadorActual().equals(jugador)
                || !eleccionPendiente.identificador()
                        .equals(identificadorEleccion)
                || System.nanoTime() - vencimientoDelTurno >= 0) {
            return null;
        }

        return eleccionPendiente;
    }

    private void cancelarEleccionPendiente() {
        if (eleccionPendiente == null) {
            return;
        }

        EleccionPendiente cancelada = eleccionPendiente;

        // Liberamos primero el estado para no procesarlo otra vez.
        eleccionPendiente = null;

        // Ninguna carta reservada puede quedar sin destino.
        for (Carta carta : cancelada.cartasReservadas()) {
            mazo.descartar(carta);
        }

        // Es un evento general, sin revelar las cartas reservadas.
        registrarEvento(
                null,
                "Se cancela la elección pendiente y sus cartas "
                        + "reservadas pasan al descarte.",
                null);
    }

    private void cancelarEleccionPendienteDe(String jugador) {
        if (eleccionPendiente != null
                && (eleccionPendiente.iniciador().equals(jugador)
                    || eleccionPendiente.jugadorActual().equals(jugador))) {

            cancelarEleccionPendiente();
        }
    }

    private void resolverEleccionPorTiempo() {
        if (eleccionPendiente == null) {
            return;
        }

        EfectoEleccionPendiente efecto =
                efectosDeEleccion.get(eleccionPendiente.tipo());

        if (efecto == null) {
            throw new IllegalStateException(
                    "La elección no tiene un comportamiento registrado");
        }

        // Amigo invisible conserva la elección realizada y sortea
        // únicamente las decisiones que todavía falten.
        efecto.resolverPorTiempo(contextoEfectos, eleccionPendiente);
    }

    public synchronized boolean hayEleccionPendiente() {
        // Consultar su existencia no revela las cartas reservadas.
        return eleccionPendiente != null;
    }

    public synchronized List<String> getDestinatariosDeEleccion(
            String jugador) {

        EleccionPendiente eleccion = getEleccionPendienteDe(jugador);

        if (fase != Fase.EN_JUEGO
                || eleccion == null
                || eleccion.etapa()
                        != EleccionPendiente.Etapa.ELEGIR_DESTINATARIO) {
            return List.of();
        }

        EfectoEleccionPendiente efecto =
                efectosDeEleccion.get(eleccion.tipo());

        return efecto == null
                ? List.of()
                : List.copyOf(efecto.getDestinatariosDisponibles(
                        contextoEfectos, eleccion));
    }

    public synchronized EleccionPendiente getEleccionPendienteDe(
            String jugador) {

        // Solo quien debe responder ahora puede consultar las opciones.
        if (eleccionPendiente == null
                || !eleccionPendiente.jugadorActual().equals(jugador)) {
            return null;
        }

        // El estado y sus listas son inmutables.
        return eleccionPendiente;
    }

    private boolean hayAccionPendiente() {
        // Ninguna jugada normal puede interrumpir estas resoluciones.
        return combate.hayAtaquePendiente()
                || eleccionPendiente != null
                || recorridoPendiente != null;
    }

    public synchronized AtaquePendiente getAtaquePendiente() {
        // Consultamos el ataque administrado por Combate.
        // El record es inmutable: no permite modificar sus datos.
        return combate.getAtaquePendiente();
    }

    public synchronized int getSegundosRestantesDeRespuesta() {
        // Fuera del juego no mostramos un plazo de respuesta activo.
        if (fase != Fase.EN_JUEGO) {
            return 0;
        }

        return combate.getSegundosRestantesDeRespuesta();
    }


    private void iniciarRelojDeTurno() {
        vencimientoDelTurno = System.nanoTime() + DURACION_TURNO_NANOS;
    }

    public synchronized boolean estaTurnoPausado() {
        return combate.hayAtaquePendiente()
                || (recorridoPendiente != null
                    && efectoRecorrido.pausaTurno());
    }

    public synchronized int getSegundosRestantesDelTurno() {
        if (fase != Fase.EN_JUEGO) {
            return 0;
        }

        // La guerra conserva el tiempo durante todo el recorrido.
        long restantes = estaTurnoPausado()
                ? tiempoDeTurnoPausado
                : vencimientoDelTurno - System.nanoTime();

        if (restantes <= 0) {
            return 0;
        }

        // Redondeamos hacia arriba para mostrar 01:00 al comenzar,
        // en vez de bajar inmediatamente a 00:59.
        long segundoEnNanos = Duration.ofSeconds(1).toNanos();
        return (int) ((restantes + segundoEnNanos - 1) / segundoEnNanos);
    }

    public synchronized boolean finalizarTurnoSiVencio() {
        // Los ataques pausan el turno; las elecciones no.
        // No usamos hayAccionPendiente aquí: impediría resolver
        // una elección cuyo tiempo acaba de vencer.
        // Una elección normal mantiene el reloj corriendo.
        // Los ataques y los recorridos que lo solicitan lo pausan.
        if (fase != Fase.EN_JUEGO || estaTurnoPausado()) {
            return false;
        }

        if (System.nanoTime() - vencimientoDelTurno < 0) {
            return false;
        }

        // Si ya corresponde terminar, se cancelan las reservas
        // antes de intentar elegir destinatarios.
        if (evaluarResultado() != ResultadoPartida.EN_CURSO) {
            return true;
        }

        // Primero completamos el efecto pendiente:
        // conserva las decisiones tomadas y sortea las que falten.
        resolverEleccionPorTiempo();

        String identificador = ordenDeTurnos.get(posicionDeTurno);

        // Después procesamos el vencimiento normal del turno.
        int perdidos = turnosPerdidos.getOrDefault(identificador, 0) + 1;
        turnosPerdidos.put(identificador, perdidos);

        registrarEvento(
                identificador,
                "pierde su turno por tiempo. Vencimientos consecutivos: "
                        + perdidos + ".",
                null);

        if (perdidos >= 2) {
            eliminarJugador(identificador);
        } else {
            descartarExcesoAlAzar(identificador);
        }

        if (fase == Fase.EN_JUEGO) {
            avanzarTurno();
        }

        return true;
    }

    private void repartirManosIniciales() {
        // El orden ya contiene únicamente a quienes siguen participando.
        for (String identificador : ordenDeTurnos) {
            List<Carta> iniciales = mazo.robar(4);
            manosPorJugador.put(identificador, new ArrayList<>(iniciales));
            // El reparto también sale del mazo. No aparece una mano estática
            // en el centro antes de los robos del primer turno.
            for (Carta carta : iniciales) {
                robosMazoPendientes.add(new RoboMazoConfirmado(identificador, carta));
            }
        }
    }

    private void registrarTransferencia(String origen, String zona, String destino, Carta carta) {
        transferenciasPendientes.add(new TransferenciaConfirmada(origen, zona, destino, carta));
    }

    public synchronized List<TransferenciaConfirmada> retirarTransferenciasPendientes() {
        var confirmadas = List.copyOf(transferenciasPendientes);
        transferenciasPendientes.clear();
        return confirmadas;
    }

    // Reparto y robos comparten el mismo registro privado de llegadas del mazo.
    public synchronized List<RoboMazoConfirmado> retirarRobosMazoPendientes() {
        List<RoboMazoConfirmado> confirmados = List.copyOf(robosMazoPendientes);
        robosMazoPendientes.clear();
        return confirmados;
    }

    public synchronized List<Carta> getManoDe(String identificador) {
        // Devolvemos una copia para impedir modificaciones desde afuera.
        // JuegoWebSocket deberá enviarla únicamente a su dueño.
        return List.copyOf(
                manosPorJugador.getOrDefault(identificador, List.of()));
    }

    public synchronized int getCantidadCartasDe(String identificador) {
        // Esta cantidad sí podrá mostrarse a los demás jugadores.
        return manosPorJugador.getOrDefault(identificador, List.of()).size();
    }

    public synchronized int getCantidadCartasEnMazo() {
        return mazo.getCantidadCartas();
    }

    // Cambios ya confirmados por el modelo, independientes de la mezcla posterior.
    public synchronized List<Carta> retirarDescartesPendientes() {
        return mazo.retirarDescartesPendientes();
    }

    // La carta superior es pública. Las demás cartas del mazo siguen ocultas.
    public synchronized java.util.Optional<Carta> getUltimaDescartada() {
        return mazo.getUltimaDescartada();
    }

    public synchronized int getCantidadCartasEnDescarte() {
        return mazo.getCantidadDescarte();
    }

    private void descartarExcesoAlAzar(String identificador) {
        List<Carta> mano = manosPorJugador.get(identificador);
        int exceso = Math.max(0, mano.size() - 4);

        if (exceso == 0) {
            return;
        }

        // Mezclamos una copia para seleccionar el descarte al azar
        // sin alterar el orden de las cartas que conserva el jugador.
        List<Carta> candidatas = new ArrayList<>(mano);
        Collections.shuffle(candidatas);

        for (int posicion = 0; posicion < exceso; posicion++) {
            Carta carta = candidatas.get(posicion);
            mano.remove(carta);
            mazo.descartar(carta);
        }
    }

    private void descartarManoDe(String identificador) {
        List<Carta> mano = manosPorJugador.get(identificador);

        // Durante la preparación puede abandonar alguien que todavía
        // no recibió cartas.
        if (mano == null) {
            return;
        }

        // Las cartas vuelven al descarte y podrán reciclarse.
        for (Carta carta : mano) {
            mazo.descartar(carta);
        }

        mano.clear();
    }

    public synchronized ResultadoPartida evaluarResultado() {
        // Una vez decidido, el resultado no vuelve a calcularse.
        if (resultado != ResultadoPartida.EN_CURSO) {
            return resultado;
        }

        // Los desconectados conservan su participación.
        // Excluimos abandonados y eliminados.
        List<Rol> rolesParticipantes = roles.entrySet().stream()
                .filter(entrada ->
                        !jugadoresQueAbandonaron.contains(entrada.getKey())
                        && !jugadoresEliminados.contains(entrada.getKey()))
                .map(Map.Entry::getValue)
                .toList();

        if (rolesParticipantes.isEmpty()) {
            resultado = ResultadoPartida.SIN_PARTICIPANTES;

        } else if (rolesParticipantes.size() == 1
                && rolesParticipantes.get(0) == Rol.KRAMPUS) {
            // Tiene prioridad sobre la ausencia de Papá Noel.
            resultado = ResultadoPartida.VICTORIA_KRAMPUS;

        } else if (!rolesParticipantes.contains(Rol.PAPA_NOEL)) {
            resultado = ResultadoPartida.VICTORIA_LADRONES;

        } else if (!rolesParticipantes.contains(Rol.KRAMPUS)
                && !rolesParticipantes.contains(Rol.LADRON)) {
            resultado = ResultadoPartida.VICTORIA_PAPA_NOEL;
        }

        if (resultado != ResultadoPartida.EN_CURSO) {
            fase = Fase.TERMINADA;

            // Una partida finalizada también concluye la activación pendiente.
            finalizarAtaqueDeHabilidad(ResultadoBolaDeNieve.CANCELADA);

            // Las reservas se descartan al finalizar la partida.
            cancelarEleccionPendiente();
        }

        return resultado;
    }

    public synchronized int getVidasDe(String identificador) {
        // Permite consultar las vidas sin modificar el mapa desde afuera.
        return vidasPorJugador.getOrDefault(identificador, 0);
    }

    private void eliminarJugador(String identificador) {
        // La eliminación se procesa inmediatamente y una sola vez.
        if (!roles.containsKey(identificador)
                || !jugadoresEliminados.add(identificador)) {
            return;
        }

        cancelarEleccionPendienteDe(identificador);

        vidasPorJugador.put(identificador, 0);
        descartarManoDe(identificador);

        // Recordamos dónde comienzan los mensajes de limpieza y eliminación.
        int inicioDeMensajes = eventosPendientes.size();

        desequipar(identificador);

        registrarEvento(
                identificador,
                "queda eliminado. Su rol era "
                        + roles.get(identificador).getNombre() + ".",
                null);

        if (eventosDeEliminacionDiferidos != null) {
            // Reservamos únicamente los mensajes recién generados.
            // El estado real del jugador ya fue actualizado.
            List<EventoActividad> mensajes = eventosPendientes.subList(
                    inicioDeMensajes,
                    eventosPendientes.size());

            eventosDeEliminacionDiferidos.addAll(mensajes);
            mensajes.clear();
        }

        // La victoria se comprueba ahora, aunque el mensaje se muestre después.
        evaluarResultado();
    }

    // Estado público para conservar la ficha de quienes ya no juegan.
    // Una desconexión temporal no es ni eliminación ni abandono.
    public synchronized boolean estaFueraDeLaPartida(String identificador) {
        return jugadoresEliminados.contains(identificador)
                || jugadoresQueAbandonaron.contains(identificador);
    }

    public synchronized boolean estaEliminado(String identificador) {
        // Permite informar la eliminación sin borrar el asiento
        // ni impedir que el jugador siga mirando la partida.
        return jugadoresEliminados.contains(identificador);
    }

    // Un evento puede involucrar a un jugador y, opcionalmente, a otro.
    // Conservamos identificadores internos; WebSocket resolverá sus nombres.
    public record EventoActividad(
            String jugador,
            String descripcion,
            String objetivo) {
    }

    private void registrarEvento(String jugador, String descripcion, String objetivo) {
        eventosPendientes.add(
                new EventoActividad(jugador, descripcion, objetivo));
    }

    public synchronized List<EventoActividad> retirarEventosPendientes() {
        // Cada evento se publica una sola vez.
        List<EventoActividad> eventos = List.copyOf(eventosPendientes);
        eventosPendientes.clear();
        return eventos;
    }

    public synchronized ResultadoPartida getResultado() {
        return resultado;
    }

    public synchronized Fase getFase() {
        return fase;
    }
}