import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import EscenaJuego from "./componentes/EscenaJuego";
import FilaJugadores from "./componentes/FilaJugadores";
import RelojPartida from "./componentes/RelojPartida";
import PanelJugadorPropio from "./componentes/PanelJugadorPropio";
import PanelActividad from "./componentes/PanelActividad";
import AvisoAccion from "./componentes/AvisoAccion";
import PantallaAdaptable from "./componentes/PantallaAdaptable";
import SeleccionObjetivo from "./componentes/SeleccionObjetivo";
import BolaDeNieveEnVuelo from "./componentes/BolaDeNieveEnVuelo";

import { validarAtaqueDePrueba } from "./pruebas/validarAtaqueDePrueba";

import "./estilos/App.css";

const ALTO_CABECERA = 200;

// Datos de demostración: todavía no representan una partida real.
const CARTAS_DE_PRUEBA = [
  {
    id: "bola",
    nombre: "Bola de nieve",
    simbolo: "❄",
    categoria: "ATAQUE",
    esDefensa: false,
    descripcion:
      "Lanzá una bola a otro jugador. Si no la bloquea o devuelve, "
      + "le quita una vida.",
  },
  {
    id: "esquivar",
    tipo: "ESQUIVAR",
    nombre: "Esquivar",
    simbolo: "↗",
    categoria: "DEFENSA",
    esDefensa: true,
    descripcion:
      "Bloqueá la Bola de nieve que te está atacando sin perder vidas.",
  },
  {
    id: "devolver",
    tipo: "DEVOLVER",
    nombre: "Devolver",
    simbolo: "↶",
    categoria: "DEFENSA",
    esDefensa: true,
    descripcion:
      "Devolvé la bola a quien te la lanzó. Ese jugador podrá responder.",
  },
  {
    id: "pan",
    nombre: "Pan dulce",
    simbolo: "♨",
    categoria: "COMIDA",
    esDefensa: false,
    descripcion:
      "Recuperá una vida durante tu turno, sin superar tu máximo.",
  },
  {
    id: "grinch",
    nombre: "Grinch",
    simbolo: "★",
    categoria: "DESEQUIPAR",
    esDefensa: false,
    descripcion:
      "Robá el equipo activo de otro jugador y guardalo en tu mano. "
      + "No se equipa automáticamente.",
  },
];

const EQUIPO_DE_PRUEBA = {
  id: "arbol",
  nombre: "Árbol navideño",
  simbolo: "🎄",
  categoria: "EQUIPO",
  esDefensa: false,
  descripcion: "Colocalo en tu espacio de equipo.",
};

const SEGUNDO_EQUIPO_DE_PRUEBA = {
  id: "bully",
  nombre: "Bully navideño",
  simbolo: "🎁",
  categoria: "EQUIPO",
  esDefensa: false,
  descripcion: "Colocalo en tu espacio de equipo.",
};

const MANO_INICIAL = [
  ...CARTAS_DE_PRUEBA,
  EQUIPO_DE_PRUEBA,
  SEGUNDO_EQUIPO_DE_PRUEBA,
];

// Cada ejemplar tiene un identificador propio.
const DESCARTE_INICIAL = [
  { ...CARTAS_DE_PRUEBA[0], id: "descarte-inicial" },
];

const JUGADORES_DE_PRUEBA = [
  {
    id: "ignacio",
    nombre: "Ignacio",
    vidas: 3,
    cartas: 5,
    equipo: "Árbol navideño",
  },
  {
    id: "julieta",
    nombre: "Julieta",
    vidas: 4,
    cartas: 4,
    equipo: null,
    rolPublico: "Papá Noel",
  },
  {
    id: "omar",
    nombre: "Omar",
    vidas: 3,
    cartas: 6,
    equipo: "Bully navideño",
  },
  {
    id: "male",
    nombre: "Male",
    vidas: 3,
    cartas: 4,
    equipo: null,
  },
  {
    id: "nico",
    nombre: "Nico",
    vidas: 3,
    cartas: 4,
    equipo: null,
  },
  {
    id: "flor",
    nombre: "Flor",
    vidas: 3,
    cartas: 5,
    equipo: "Doble entrega",
  },
  {
    id: "leo",
    nombre: "Leo",
    vidas: 3,
    cartas: 4,
    equipo: null,
  },
  {
    id: "sofi",
    nombre: "Sofi",
    vidas: 3,
    cartas: 4,
    equipo: null,
  },
];

const VIDAS_INICIALES = Object.fromEntries(
  JUGADORES_DE_PRUEBA.map((jugador) => [
    jugador.id,
    jugador.vidas,
  ])
);

const CANTIDADES_INICIALES = Object.fromEntries(
  JUGADORES_DE_PRUEBA.map((jugador) => [
    jugador.id,
    jugador.cartas,
  ])
);

// Exclusivos del simulador.
// En una partida real solo recibiremos los roles que el servidor revele.
const ROLES_DE_PRUEBA = {
  ignacio: "Rodolfo",
  julieta: "Papá Noel",
  omar: "Ladrón",
  male: "Elfo",
  nico: "Krampus",
  flor: "Elfo",
  leo: "Arrepentido",
  sofi: "Ladrón",
};

const MENSAJES_INICIALES = [
  {
    id: 1,
    tipo: "SISTEMA",
    texto: "Julieta lanza una Bola de nieve a Ignacio.",
  },
  {
    id: 2,
    tipo: "CHAT",
    autor: "Omar",
    texto: "¡Salven a Ignacio!",
  },
  {
    id: 3,
    tipo: "SISTEMA",
    texto: "Ignacio está defendiéndose.",
  },
];

const HABILIDAD_PROPIA = {
  nombre: "Zafaroni",
  tipo: "ACTIVA",
  simbolo: "↗",
  imagen: "/images/habilidades/zafaroni.png",
  descripcion:
    "Cuando una Bola de nieve esté por quitarte una vida, "
    + "podés descartar tu equipo para bloquearla.",
};

export default function App() {
  const [cartaSeleccionada, setCartaSeleccionada] = useState(null);
  const [cartas, setCartas] = useState(MANO_INICIAL);
  const [cartasOtros, setCartasOtros] = useState(CANTIDADES_INICIALES);
  const [vidasOtros, setVidasOtros] = useState(VIDAS_INICIALES);

  const [seleccionObjetivo, setSeleccionObjetivo] = useState(null);
  const [confirmandoObjetivo, setConfirmandoObjetivo] = useState(false);
  const [objetivoConfirmando, setObjetivoConfirmando] = useState(null);

  // Recordamos al rival durante toda la cadena de devoluciones.
  const [objetivoAtaque, setObjetivoAtaque] = useState(null);

  const [ataqueSaliente, setAtaqueSaliente] = useState(null);
  const [animacionAtaque, setAnimacionAtaque] = useState(null);
  const [atacanteActual, setAtacanteActual] = useState("julieta");
  const [bolaUsadaEsteTurno, setBolaUsadaEsteTurno] = useState(false);

  const [respuestaDePrueba, setRespuestaDePrueba] = useState("RECIBIR");
  const [rechazoDePrueba, setRechazoDePrueba] = useState(false);
  const [errorAccion, setErrorAccion] = useState("");

  // Cada jugador puede tener un efecto de defensa activo.
  const [efectosDefensa, setEfectosDefensa] = useState({});

  const [equipo, setEquipo] = useState(null);
  const [arrastreEquipo, setArrastreEquipo] = useState(null);
  const [descarte, setDescarte] = useState(DESCARTE_INICIAL);
  const [movimientosCartas, setMovimientosCartas] = useState({});
  const [cartasEnTransito, setCartasEnTransito] = useState({});

  const [ataquePendiente, setAtaquePendiente] = useState(true);
  const [vidas, setVidas] = useState(3);
  const [mensajes, setMensajes] = useState(MENSAJES_INICIALES);
  const [resultado, setResultado] = useState("");

  // Evitamos solicitudes duplicadas y respuestas de una escena reiniciada.
  const solicitudActual = useRef(null);
  const sesion = useRef(0);
  const resolverActual = useRef(null);

  const equipoEnMovimiento = Object.values(movimientosCartas).some(
    (movimiento) =>
      movimiento.origen.zona === "EQUIPO"
      || movimiento.destino.zona === "EQUIPO"
  );

  const interaccionBloqueada = Boolean(
    seleccionObjetivo
    || confirmandoObjetivo
    || ataqueSaliente
    || animacionAtaque
  );

  const jugadores = JUGADORES_DE_PRUEBA.map((jugador) =>
    jugador.id === "ignacio"
      ? {
          ...jugador,
          vidas,
          cartas: cartas.length,
          equipo: equipo?.nombre ?? null,
          rolPublico:
            vidas <= 0 ? "Rodolfo" : jugador.rolPublico,
        }
      : {
          ...jugador,
          vidas: vidasOtros[jugador.id],
          cartas: cartasOtros[jugador.id],
          rolPublico:
            vidasOtros[jugador.id] <= 0
              ? ROLES_DE_PRUEBA[jugador.id]
              : jugador.rolPublico,
        }
  );

  // Por ahora los permisos se calculan en el simulador.
  // Al integrar Spring Boot, el servidor autorizará las acciones.
  const objetivosValidos = jugadores
    .filter((jugador) =>
      jugador.id !== "ignacio" && jugador.vidas > 0
    )
    .map((jugador) => jugador.id);

  const puedeUsarHabilidad =
    HABILIDAD_PROPIA.tipo === "ACTIVA"
    && ataquePendiente
    && vidas > 0
    && Boolean(equipo)
    && !equipoEnMovimiento
    && !interaccionBloqueada;

  const cartasEquipables =
    !ataquePendiente
    && !equipoEnMovimiento
    && !interaccionBloqueada
    && vidas > 0
      ? cartas
          .filter((actual) =>
            actual.categoria === "EQUIPO"
            && !movimientosCartas[actual.id]
          )
          .map((actual) => actual.id)
      : [];

  const cartasUtilizables =
    interaccionBloqueada || vidas <= 0
      ? []
      : ataquePendiente
        ? cartas
            .filter((actual) =>
              actual.esDefensa && !movimientosCartas[actual.id]
            )
            .map((actual) => actual.id)
        : [
            ...cartasEquipables,
            ...(equipo && !equipoEnMovimiento
              ? [equipo.id]
              : []),
            ...(
              !bolaUsadaEsteTurno
              && !equipoEnMovimiento
              && objetivosValidos.length
                ? cartas
                    .filter((actual) =>
                      actual.categoria === "ATAQUE"
                      && !movimientosCartas[actual.id]
                    )
                    .map((actual) => actual.id)
                : []
            ),
          ];

  const ultimaDescartada = descarte.at(-1) ?? null;

  const carta =
    cartas.find((elemento) =>
      elemento.id === cartaSeleccionada
    )
    ?? (equipo?.id === cartaSeleccionada ? equipo : null)
    ?? (
      ultimaDescartada?.id === cartaSeleccionada
        ? ultimaDescartada
        : null
    );

  function agregarMensaje(texto, autor = null) {
    setMensajes((anteriores) => [
      ...anteriores,
      {
        id: (anteriores.at(-1)?.id ?? 0) + 1,
        tipo: autor ? "CHAT" : "SISTEMA",
        autor,
        texto,
      },
    ]);
  }

  // Cada defensa recibe su ID para repetir el efecto sin que un cierre
  // anterior borre una animación más reciente del mismo jugador.
  function mostrarDefensa(jugadorId, tipo) {
    setEfectosDefensa((actuales) => ({
      ...actuales,
      [jugadorId]: {
        id: crypto.randomUUID(),
        tipo,
      },
    }));
  }

  function finalizarEfectoDefensa(jugadorId, id) {
    setEfectosDefensa((actuales) => {
      if (actuales[jugadorId]?.id !== id) {
        return actuales;
      }

      const restantes = { ...actuales };

      delete restantes[jugadorId];

      return restantes;
    });
  }

  // Cancelamos la validación si se desmonta esta pantalla.
  useEffect(() => {
    return () => solicitudActual.current?.abort();
  }, []);

  // El temporizador usa la versión actual del estado del combate.
  useLayoutEffect(() => {
    resolverActual.current = resolverRespuestaDePrueba;
  });

  const respuestaPendienteId =
    ataqueSaliente?.fase === "RESPUESTA"
      ? ataqueSaliente.id
      : null;

  useEffect(() => {
    if (!respuestaPendienteId) return;

    // Demora breve para representar la decisión del rival.
    const temporizador = setTimeout(() => {
      resolverActual.current(respuestaPendienteId);
    }, 1100);

    return () => clearTimeout(temporizador);
  }, [respuestaPendienteId]);

  useEffect(() => {
    if (!seleccionObjetivo) return;

    function cancelarConEscape(evento) {
      if (evento.key !== "Escape") return;

      evento.preventDefault();

      if (!confirmandoObjetivo) {
        setSeleccionObjetivo(null);
        setErrorAccion("");
      }
    }

    document.addEventListener("keydown", cancelarConEscape);

    return () => {
      document.removeEventListener("keydown", cancelarConEscape);
    };
  }, [seleccionObjetivo, confirmandoObjetivo]);

  function cancelarSeleccionObjetivo() {
    if (confirmandoObjetivo || solicitudActual.current) return;

    setSeleccionObjetivo(null);
    setErrorAccion("");
  }

  function manejarSeleccionCarta(id) {
    if (
      confirmandoObjetivo
      || ataqueSaliente
      || animacionAtaque
    ) {
      return;
    }

    // Cerrar la inspección también cancela la elección del objetivo.
    setSeleccionObjetivo(null);
    setCartaSeleccionada(id);
    setErrorAccion("");
  }

  function enviarCartaAlDescarte(elegida, origenVisual) {
    const movimiento = {
      id: crypto.randomUUID(),
      cartaId: elegida.id,
      origen: {
        zona: "MANO",
        jugadorId: "ignacio",
      },
      origenVisual,
      destino: {
        zona: "DESCARTE",
        jugadorId: null,
      },
    };

    setMovimientosCartas((actuales) => ({
      ...actuales,
      [elegida.id]: movimiento,
    }));

    setCartasEnTransito((actuales) => ({
      ...actuales,
      [elegida.id]: elegida,
    }));

    setCartas((actuales) =>
      actuales.filter((actual) => actual.id !== elegida.id)
    );

    setCartaSeleccionada(null);
  }

  function iniciarAtaqueSaliente(objetivoId) {
    setObjetivoAtaque(objetivoId);

    const ataque = {
      id: crypto.randomUUID(),
      objetivoId,
      fase: "VUELO",
      respuesta: respuestaDePrueba,
      sesion: sesion.current,
    };

    setAtaqueSaliente(ataque);

    setAnimacionAtaque({
      id: crypto.randomUUID(),
      ataqueId: ataque.id,
      origenId: "ignacio",
      destinoId: objetivoId,
      tipo: "SALIENTE",
      sesion: sesion.current,
    });
  }

  function manejarUsoCarta(cartaElegida, origenVisual) {
    if (!cartasUtilizables.includes(cartaElegida.id)) return;

    if (cartaElegida.categoria === "ATAQUE") {
      // Elegir un objetivo todavía no consume la carta.
      setSeleccionObjetivo({
        cartaId: cartaElegida.id,
      });

      setCartaSeleccionada(cartaElegida.id);
      setErrorAccion("");
      return;
    }

    if (cartasEquipables.includes(cartaElegida.id)) {
      equiparCarta(cartaElegida.id, origenVisual);
      return;
    }

    if (equipo?.id === cartaElegida.id) {
      desequiparCarta(origenVisual);
      return;
    }

    // La defensa fue aceptada: mostramos el escudo
    // en el panel propio y en nuestra ficha superior.
    mostrarDefensa("ignacio", cartaElegida.tipo);
    enviarCartaAlDescarte(cartaElegida, origenVisual);

    const texto = `Ignacio eligió ${cartaElegida.nombre}.`;

    agregarMensaje(texto);
    setResultado(texto);
    setAtaquePendiente(false);

    // Devolver es una respuesta: no consume la Bola del turno propio.
    if (
      cartaElegida.tipo === "DEVOLVER"
      && objetivosValidos.includes(atacanteActual)
    ) {
      iniciarAtaqueSaliente(atacanteActual);

      const atacante = jugadores.find((jugador) =>
        jugador.id === atacanteActual
      );

      agregarMensaje(
        `Ignacio devuelve la Bola de nieve a ${atacante.nombre}.`
      );
    }
  }

  async function confirmarObjetivo(objetivoId) {
    if (!seleccionObjetivo || solicitudActual.current) return;

    const elegida = cartas.find((actual) =>
      actual.id === seleccionObjetivo.cartaId
    );

    if (
      !elegida
      || !objetivosValidos.includes(objetivoId)
      || ataquePendiente
      || bolaUsadaEsteTurno
      || vidas <= 0
    ) {
      setErrorAccion(
        "Ese objetivo o esa carta ya no están habilitados."
      );
      return;
    }

    const controlador = new AbortController();

    solicitudActual.current = controlador;
    setConfirmandoObjetivo(true);
    setObjetivoConfirmando(objetivoId);
    setObjetivoAtaque(objetivoId);
    setErrorAccion("");

    try {
      await validarAtaqueDePrueba({
        carta: elegida,
        objetivoId,
        objetivosValidos,
        rechazar: rechazoDePrueba,
        signal: controlador.signal,
      });

      // Ignoramos respuestas correspondientes a una escena reiniciada.
      if (
        solicitudActual.current !== controlador
        || controlador.signal.aborted
      ) {
        return;
      }

      // La carta sale de la mano únicamente después de aceptar la jugada.
      // El movimiento comienza desde su pose visible de inspección.
      enviarCartaAlDescarte(elegida);
      setSeleccionObjetivo(null);
      setBolaUsadaEsteTurno(true);
      iniciarAtaqueSaliente(objetivoId);

      const objetivo = jugadores.find((jugador) =>
        jugador.id === objetivoId
      );

      agregarMensaje(
        `Ignacio lanza una Bola de nieve a ${objetivo.nombre}.`
      );
    } catch (error) {
      if (
        error.name === "AbortError"
        || solicitudActual.current !== controlador
      ) {
        return;
      }

      // Ante un rechazo, la carta sigue en la mano y ampliada.
      setSeleccionObjetivo(null);
      setRechazoDePrueba(false);
      setErrorAccion(error.message);
      agregarMensaje(error.message);
    } finally {
      if (solicitudActual.current === controlador) {
        solicitudActual.current = null;
        setConfirmandoObjetivo(false);
        setObjetivoConfirmando(null);
      }
    }
  }

  function finalizarVuelo(id) {
    if (
      !animacionAtaque
      || animacionAtaque.id !== id
      || animacionAtaque.sesion !== sesion.current
    ) {
      return;
    }

    setAnimacionAtaque(null);

    if (animacionAtaque.tipo === "REGRESO") {
      // La devolución llegó: ahora debemos defendernos nosotros.
      setAtacanteActual(animacionAtaque.origenId);
      setAtaquePendiente(true);

      agregarMensaje(
        "Ignacio está defendiéndose de la devolución."
      );
    } else {
      setAtaqueSaliente((actual) =>
        actual?.id === animacionAtaque.ataqueId
          ? { ...actual, fase: "RESPUESTA" }
          : actual
      );
    }
  }

  // Respuesta simulada del rival para comprobar toda la secuencia visual.
  function resolverRespuestaDePrueba(id) {
    if (
      !ataqueSaliente
      || ataqueSaliente.id !== id
      || ataqueSaliente.fase !== "RESPUESTA"
      || ataqueSaliente.sesion !== sesion.current
    ) {
      return;
    }

    const objetivo = jugadores.find((jugador) =>
      jugador.id === ataqueSaliente.objetivoId
    );

    if (!objetivo || objetivo.vidas <= 0) {
      setAtaqueSaliente(null);
      return;
    }

    // El simulador no permite defenderse con una mano vacía.
    const respuesta = cartasOtros[objetivo.id] > 0
      ? ataqueSaliente.respuesta
      : "RECIBIR";

    setAtaqueSaliente(null);

    if (respuesta === "RECIBIR") {
      setVidasOtros((actuales) => ({
        ...actuales,
        [objetivo.id]: Math.max(0, actuales[objetivo.id] - 1),
      }));

      const texto = `${objetivo.nombre} recibe 1 de daño.`;

      agregarMensaje(texto);
      setResultado(texto);
      return;
    }

    const plantilla = CARTAS_DE_PRUEBA.find((actual) =>
      actual.tipo === respuesta
    );

    const defensa = {
      ...plantilla,
      id: crypto.randomUUID(),
    };

    // El rival aceptó una defensa: activamos su escudo.
    mostrarDefensa(objetivo.id, respuesta);

    // La defensa rival aparece en su panel y viaja al descarte.
    const movimiento = {
      id: crypto.randomUUID(),
      cartaId: defensa.id,
      origen: {
        zona: "MANO",
        jugadorId: objetivo.id,
      },
      usarZonaOrigen: true,
      destino: {
        zona: "DESCARTE",
        jugadorId: null,
      },
    };

    setCartasOtros((actuales) => ({
      ...actuales,
      [objetivo.id]: Math.max(0, actuales[objetivo.id] - 1),
    }));

    setCartasEnTransito((actuales) => ({
      ...actuales,
      [defensa.id]: defensa,
    }));

    setMovimientosCartas((actuales) => ({
      ...actuales,
      [defensa.id]: movimiento,
    }));

    agregarMensaje(
      `${objetivo.nombre} usa ${defensa.nombre}.`
    );

    if (respuesta === "DEVOLVER") {
      setAtacanteActual(objetivo.id);

      setAnimacionAtaque({
        id: crypto.randomUUID(),
        origenId: objetivo.id,
        destinoId: "ignacio",
        tipo: "REGRESO",
        sesion: sesion.current,
      });
    } else {
      setResultado(
        `${objetivo.nombre} esquivó la Bola de nieve.`
      );
    }
  }

  function probarNuevoTurno() {
    if (
      interaccionBloqueada
      || ataquePendiente
      || equipoEnMovimiento
      || vidas <= 0
    ) {
      return;
    }

    setBolaUsadaEsteTurno(false);
    setErrorAccion("");

    agregarMensaje(
      "Comienza un nuevo turno de prueba de Ignacio."
    );
  }

  function equiparCarta(cartaId, origenVisual) {
    if (!cartasEquipables.includes(cartaId)) return;

    const elegida = cartas.find((actual) =>
      actual.id === cartaId
    );

    if (!elegida) return;

    const movimiento = {
      id: crypto.randomUUID(),
      cartaId,
      origen: {
        zona: "MANO",
        jugadorId: "ignacio",
      },
      origenVisual,
      destino: {
        zona: "EQUIPO",
        jugadorId: "ignacio",
      },
      enEspera: Boolean(equipo),
    };

    // Si había equipo, primero lo enviamos al descarte.
    const retirada = equipo
      ? {
          id: crypto.randomUUID(),
          cartaId: equipo.id,
          origen: {
            zona: "EQUIPO",
            jugadorId: "ignacio",
          },
          destino: {
            zona: "DESCARTE",
            jugadorId: null,
          },
          desbloquea: movimiento.id,
        }
      : null;

    setMovimientosCartas((actuales) => ({
      ...actuales,
      [cartaId]: movimiento,
      ...(retirada ? { [equipo.id]: retirada } : {}),
    }));

    setCartasEnTransito((actuales) => ({
      ...actuales,
      [cartaId]: elegida,
      ...(equipo ? { [equipo.id]: equipo } : {}),
    }));

    setEquipo(null);

    setCartas((actuales) =>
      actuales.filter((actual) => actual.id !== cartaId)
    );

    setCartaSeleccionada(null);
    setArrastreEquipo(null);
  }

  function desequiparCarta(origenVisual) {
    if (
      !equipo
      || ataquePendiente
      || equipoEnMovimiento
    ) {
      return;
    }

    const movimiento = {
      id: crypto.randomUUID(),
      cartaId: equipo.id,
      origen: {
        zona: "EQUIPO",
        jugadorId: "ignacio",
      },
      origenVisual,
      destino: {
        zona: "DESCARTE",
        jugadorId: null,
      },
    };

    setMovimientosCartas((actuales) => ({
      ...actuales,
      [equipo.id]: movimiento,
    }));

    setCartasEnTransito((actuales) => ({
      ...actuales,
      [equipo.id]: equipo,
    }));

    setEquipo(null);
    setCartaSeleccionada(null);
  }

  // Prueba local de Zafaroni: descartar el equipo evita perder una vida.
  function usarHabilidad() {
    if (!puedeUsarHabilidad) return;

    const movimiento = {
      id: crypto.randomUUID(),
      cartaId: equipo.id,
      origen: {
        zona: "EQUIPO",
        jugadorId: "ignacio",
      },
      destino: {
        zona: "DESCARTE",
        jugadorId: null,
      },
    };

    setMovimientosCartas((actuales) => ({
      ...actuales,
      [equipo.id]: movimiento,
    }));

    setCartasEnTransito((actuales) => ({
      ...actuales,
      [equipo.id]: equipo,
    }));

    setEquipo(null);
    setAtaquePendiente(false);
    setCartaSeleccionada(null);

    agregarMensaje(
      "Ignacio usa Zafaroni y descarta su equipo "
      + "para bloquear la Bola de nieve."
    );
  }

  function probarAtaque() {
    if (
      ataquePendiente
      || equipoEnMovimiento
      || interaccionBloqueada
      || vidas <= 0
    ) {
      return;
    }

    setObjetivoAtaque(null);
    setAtaquePendiente(true);
    setAtacanteActual("julieta");
    setBolaUsadaEsteTurno(false);
    setCartaSeleccionada(null);

    agregarMensaje(
      "Julieta lanza una Bola de nieve a Ignacio "
      + "en la prueba visual."
    );
  }

  function recibirDanio() {
    if (!ataquePendiente || vidas <= 0) return;

    setVidas((anteriores) => Math.max(0, anteriores - 1));
    setAtaquePendiente(false);
    setCartaSeleccionada(null);
    setResultado("Ignacio recibe 1 de daño.");
    agregarMensaje("Ignacio recibe 1 de daño.");
  }

  function reordenarCarta(cartaId, indiceDestino) {
    if (interaccionBloqueada) return;

    setCartas((actuales) => {
      const origen = actuales.findIndex((actual) =>
        actual.id === cartaId
      );

      if (origen < 0) return actuales;

      const destino = Math.max(
        0,
        Math.min(actuales.length - 1, indiceDestino)
      );

      if (origen === destino) return actuales;

      const ordenadas = [...actuales];
      const [movida] = ordenadas.splice(origen, 1);

      ordenadas.splice(destino, 0, movida);

      return ordenadas;
    });
  }

  function recibirCartaDePrueba(
    nueva,
    zonaOrigen,
    jugadorOrigen = null
  ) {
    const movimiento = {
      id: crypto.randomUUID(),
      cartaId: nueva.id,
      origen: {
        zona: zonaOrigen,
        jugadorId: jugadorOrigen,
      },
      destino: {
        zona: "MANO",
        jugadorId: "ignacio",
      },
    };

    setMovimientosCartas((actuales) => ({
      ...actuales,
      [nueva.id]: movimiento,
    }));

    // Las cartas nuevas se agregan al extremo derecho del orden.
    setCartas((actuales) => [...actuales, nueva]);
    setCartaSeleccionada(null);
  }

  function probarRobo() {
    if (interaccionBloqueada || vidas <= 0) return;

    const plantilla = CARTAS_DE_PRUEBA[
      Math.floor(Math.random() * CARTAS_DE_PRUEBA.length)
    ];

    recibirCartaDePrueba(
      { ...plantilla, id: crypto.randomUUID() },
      "MAZO"
    );
  }

  function probarEntregaJugador(jugadorId) {
    if (interaccionBloqueada || vidas <= 0) return;

    const jugador = JUGADORES_DE_PRUEBA.find((actual) =>
      actual.id === jugadorId
    );

    if (!jugador || jugadorId === "ignacio") return;

    const elegida =
      cartas.find((actual) =>
        actual.id === cartaSeleccionada
      )
      ?? cartas.findLast((actual) =>
        !movimientosCartas[actual.id]
      );

    if (!elegida || movimientosCartas[elegida.id]) return;

    const movimiento = {
      id: crypto.randomUUID(),
      cartaId: elegida.id,
      origen: {
        zona: "MANO",
        jugadorId: "ignacio",
      },
      destino: {
        zona: "MANO",
        jugadorId,
      },
    };

    setMovimientosCartas((actuales) => ({
      ...actuales,
      [elegida.id]: movimiento,
    }));

    setCartasEnTransito((actuales) => ({
      ...actuales,
      [elegida.id]: elegida,
    }));

    setCartas((actuales) =>
      actuales.filter((actual) => actual.id !== elegida.id)
    );

    setCartaSeleccionada(null);

    agregarMensaje(
      `Ignacio entrega una carta a ${jugador.nombre} `
      + "en la prueba de transferencia."
    );
  }

  function probarRoboJugador(jugadorId) {
    if (interaccionBloqueada || vidas <= 0) return;

    if (
      !jugadorId
      || jugadorId === "ignacio"
      || !cartasOtros[jugadorId]
    ) {
      return;
    }

    const plantilla = CARTAS_DE_PRUEBA[
      Math.floor(Math.random() * CARTAS_DE_PRUEBA.length)
    ];

    const nueva = {
      ...plantilla,
      id: crypto.randomUUID(),
    };

    setCartasOtros((actuales) => ({
      ...actuales,
      [jugadorId]: actuales[jugadorId] - 1,
    }));

    recibirCartaDePrueba(nueva, "MANO", jugadorId);

    const jugador = JUGADORES_DE_PRUEBA.find((actual) =>
      actual.id === jugadorId
    );

    agregarMensaje(
      `Ignacio recibe una carta de ${jugador.nombre} `
      + "en la prueba de transferencia."
    );
  }

  function probarDescarte() {
    if (interaccionBloqueada || vidas <= 0) return;
    if (!ultimaDescartada) return;

    setDescarte((actuales) => actuales.slice(0, -1));
    recibirCartaDePrueba(ultimaDescartada, "DESCARTE");
  }

  function finalizarMovimiento(movimiento) {
    if (
      movimientosCartas[movimiento.cartaId]?.id
      !== movimiento.id
    ) {
      return;
    }

    const cartaEnVuelo =
      cartasEnTransito[movimiento.cartaId];

    if (cartaEnVuelo) {
      if (movimiento.destino.zona === "EQUIPO") {
        setEquipo(cartaEnVuelo);

        agregarMensaje(
          `Ignacio equipa ${cartaEnVuelo.nombre} `
          + "en la prueba visual."
        );
      } else if (movimiento.destino.zona === "DESCARTE") {
        setDescarte((actuales) => [
          ...actuales,
          cartaEnVuelo,
        ]);

        if (movimiento.origen.zona === "EQUIPO") {
          agregarMensaje(
            `Ignacio desequipa ${cartaEnVuelo.nombre} `
            + "y lo envía al descarte."
          );
        }
      } else if (
        movimiento.destino.zona === "MANO"
        && movimiento.destino.jugadorId !== "ignacio"
      ) {
        const receptor = movimiento.destino.jugadorId;

        setCartasOtros((actuales) => ({
          ...actuales,
          [receptor]: actuales[receptor] + 1,
        }));
      }

      setCartasEnTransito((actuales) => {
        const restantes = { ...actuales };

        delete restantes[movimiento.cartaId];

        return restantes;
      });
    }

    setMovimientosCartas((actuales) => {
      if (
        actuales[movimiento.cartaId]?.id !== movimiento.id
      ) {
        return actuales;
      }

      const restantes = { ...actuales };

      delete restantes[movimiento.cartaId];

      // El nuevo equipo espera a que el anterior llegue al descarte.
      if (movimiento.desbloquea) {
        const siguiente = Object.values(restantes).find(
          (actual) => actual.id === movimiento.desbloquea
        );

        if (siguiente) {
          restantes[siguiente.cartaId] = {
            ...siguiente,
            enEspera: false,
          };
        }
      }

      return restantes;
    });
  }

  function reiniciarVista() {
    // Invalidamos solicitudes y animaciones de la escena anterior.
    sesion.current += 1;
    solicitudActual.current?.abort();
    solicitudActual.current = null;

    setSeleccionObjetivo(null);
    setConfirmandoObjetivo(false);
    setObjetivoConfirmando(null);
    setObjetivoAtaque(null);
    setAtaqueSaliente(null);
    setAnimacionAtaque(null);
    setAtacanteActual("julieta");
    setBolaUsadaEsteTurno(false);
    setRespuestaDePrueba("RECIBIR");
    setRechazoDePrueba(false);
    setErrorAccion("");

    // Retiramos cualquier escudo que estuviera mostrándose.
    setEfectosDefensa({});

    setVidasOtros(VIDAS_INICIALES);
    setCartasOtros(CANTIDADES_INICIALES);
    setCartasEnTransito({});
    setDescarte(DESCARTE_INICIAL);
    setMovimientosCartas({});
    setCartas(MANO_INICIAL);
    setEquipo(null);
    setArrastreEquipo(null);
    setVidas(3);
    setAtaquePendiente(true);
    setCartaSeleccionada(null);
    setMensajes(MENSAJES_INICIALES);
    setResultado("");
  }

  return (
    <PantallaAdaptable>
      <main
        className={`pantalla-juego${
          cartaSeleccionada
            ? " pantalla-juego--inspeccion"
            : ""
        }`}
        style={{
          "--alto-superior": `${ALTO_CABECERA}px`,
        }}
      >
        <div
          className="escena"
          aria-label="Mesa de cartas en 3D"
        >
          <EscenaJuego
            equipo={equipo}
            cartasEquipables={cartasEquipables}
            bloquearMano={interaccionBloqueada}
            alEquiparCarta={equiparCarta}
            alCambiarArrastreEquipo={setArrastreEquipo}
            jugadores={jugadores}
            altoCabecera={ALTO_CABECERA}
            cartas={cartas}
            cartaSeleccionada={cartaSeleccionada}
            cartasUtilizables={cartasUtilizables}
            ultimaDescartada={ultimaDescartada}
            movimientosCartas={movimientosCartas}
            alFinalizarMovimiento={finalizarMovimiento}
            cartasEnTransito={cartasEnTransito}
            alReordenarCarta={reordenarCarta}
            alSeleccionarCarta={manejarSeleccionCarta}
            alUsarCarta={manejarUsoCarta}
          />
        </div>

        <header className="zona-superior">
          <div className="marca-juego">
            <p className="subtitulo">UNA NOCHE DE CAOS</p>

            <h1>
              <span>Caos en</span> Nochebuena
            </h1>

            <button
              className="insignia"
              type="button"
              onClick={reiniciarVista}
              title="Reiniciar la escena de demostración"
            >
              Vista de prueba · reiniciar
            </button>

            <button
              className="insignia"
              type="button"
              onClick={probarRobo}
            >
              Probar robo
            </button>

            <button
              className="insignia"
              type="button"
              onClick={probarDescarte}
              disabled={!ultimaDescartada}
            >
              Probar descarte
            </button>

            <button
              className="insignia"
              type="button"
              onClick={probarAtaque}
              disabled={
                ataquePendiente
                || equipoEnMovimiento
                || interaccionBloqueada
                || vidas <= 0
              }
            >
              Probar ataque
            </button>

            <select
              className="insignia"
              aria-label="Probar transferencia desde un jugador"
              value=""
              onChange={(evento) =>
                probarRoboJugador(evento.target.value)
              }
            >
              <option value="">
                Robar de otro jugador…
              </option>

              {jugadores
                .filter((jugador) =>
                  jugador.id !== "ignacio"
                )
                .map((jugador) => (
                  <option
                    key={jugador.id}
                    value={jugador.id}
                    disabled={jugador.cartas === 0}
                  >
                    {jugador.nombre} · {jugador.cartas} cartas
                  </option>
                ))}
            </select>

            <select
              className="insignia"
              aria-label="Probar entrega a un jugador"
              title={
                "Entrega la carta seleccionada o "
                + "la última disponible de tu mano"
              }
              disabled={
                !cartas.some((actual) =>
                  !movimientosCartas[actual.id]
                )
              }
              value=""
              onChange={(evento) =>
                probarEntregaJugador(evento.target.value)
              }
            >
              <option value="">Entregar carta a…</option>

              {jugadores
                .filter((jugador) =>
                  jugador.id !== "ignacio"
                )
                .map((jugador) => (
                  <option
                    key={jugador.id}
                    value={jugador.id}
                  >
                    {jugador.nombre}
                  </option>
                ))}
            </select>

            {/* Controles exclusivos de la demostración. */}
            <details className="pruebas-ataque">
              <summary className="insignia">
                Prueba de ataque
              </summary>

              <div>
                <label>
                  Respuesta rival (prueba)

                  <select
                    aria-label="Respuesta rival de prueba"
                    value={respuestaDePrueba}
                    disabled={interaccionBloqueada}
                    onChange={(evento) =>
                      setRespuestaDePrueba(evento.target.value)
                    }
                  >
                    <option value="RECIBIR">
                      Recibir daño
                    </option>
                    <option value="ESQUIVAR">
                      Esquivar
                    </option>
                    <option value="DEVOLVER">
                      Devolver
                    </option>
                  </select>
                </label>

                <label>
                  <input
                    type="checkbox"
                    checked={rechazoDePrueba}
                    disabled={interaccionBloqueada}
                    onChange={(evento) =>
                      setRechazoDePrueba(evento.target.checked)
                    }
                  />
                  Simular rechazo
                </label>

                <button
                  className="insignia"
                  type="button"
                  onClick={probarNuevoTurno}
                  disabled={
                    interaccionBloqueada
                    || ataquePendiente
                    || equipoEnMovimiento
                    || vidas <= 0
                  }
                >
                  Nuevo turno de prueba
                </button>
              </div>
            </details>
          </div>

          <div className="informacion-partida">
            <FilaJugadores
              efectosDefensa={efectosDefensa}
              alFinalizarDefensa={finalizarEfectoDefensa}
              objetivoAtaque={
                confirmandoObjetivo
                || ataqueSaliente
                || animacionAtaque
                || ataquePendiente
                  ? objetivoAtaque
                  : null
              }
              jugadores={jugadores}
              jugadorActivo={
                vidas <= 0
                || (ataquePendiente && !bolaUsadaEsteTurno)
                  ? "julieta"
                  : "ignacio"
              }
              seleccionando={Boolean(seleccionObjetivo)}
              objetivos={
                seleccionObjetivo ? objetivosValidos : []
              }
              confirmando={confirmandoObjetivo}
              objetivoConfirmando={objetivoConfirmando}
              jugadorDefendiendo={
                ataquePendiente
                  ? "ignacio"
                  : ataqueSaliente?.objetivoId
              }
              alElegirObjetivo={confirmarObjetivo}
            />

            <RelojPartida minutos={15 * 60} />
          </div>
        </header>

        <section
          className="zona-juego"
          aria-label="Mesa de juego"
        >
          <div className="interfaz-mesa">
            <PanelJugadorPropio
              efectoDefensa={efectosDefensa.ignacio}
              alFinalizarDefensa={(id) =>
                finalizarEfectoDefensa("ignacio", id)
              }
              jugador={{
                nombre: "Ignacio",
                vidas,
                rol: "Rodolfo",
                equipo: equipo?.nombre ?? null,
              }}
              equipo={equipo}
              equipoEnMovimiento={equipoEnMovimiento}
              arrastrandoEquipo={Boolean(arrastreEquipo)}
              alInspeccionarEquipo={manejarSeleccionCarta}
              habilidad={HABILIDAD_PROPIA}
              puedeUsarHabilidad={puedeUsarHabilidad}
              alUsarHabilidad={usarHabilidad}
              alAbrirHabilidad={() =>
                manejarSeleccionCarta(null)
              }
            />

            <PanelActividad
              mensajes={mensajes}
              alEnviar={(texto) =>
                agregarMensaje(texto, "Ignacio")
              }
            />

            {ataquePendiente && (
              <AvisoAccion
                titulo="¡Te atacan!"
                detalle={
                  `${
                    jugadores.find((jugador) =>
                      jugador.id === atacanteActual
                    )?.nombre ?? "Otro jugador"
                  } lanzó una Bola de nieve`
                }
                segundos={42}
              />
            )}

            {ataqueSaliente && (
              <AvisoAccion
                titulo={
                  ataqueSaliente.fase === "VUELO"
                    ? "¡Bola de nieve!"
                    : "Esperando defensa"
                }
                detalle={
                  `${
                    jugadores.find((jugador) =>
                      jugador.id === ataqueSaliente.objetivoId
                    )?.nombre
                  } está defendiéndose.`
                }
              />
            )}

            {ataquePendiente && (
              <button
                className="boton-recibir"
                type="button"
                onClick={recibirDanio}
              >
                Recibir daño
              </button>
            )}
          </div>
        </section>

        {seleccionObjetivo && (
          <SeleccionObjetivo
            confirmando={confirmandoObjetivo}
            alCancelar={cancelarSeleccionObjetivo}
          />
        )}

        {errorAccion && (
          <p className="mensaje-jugada" role="alert">
            {errorAccion}
          </p>
        )}

        <BolaDeNieveEnVuelo
          animacion={animacionAtaque}
          alFinalizar={finalizarVuelo}
        />

        <footer
          className="barra-inferior"
          aria-live="polite"
        >
          {carta
            ? `${carta.nombre} · Cerrá con la cruz o tocá fuera.`
            : resultado
              || "Tocá una carta para inspeccionarla "
                + "· Escena de demostración"}
        </footer>
      </main>
    </PantallaAdaptable>
  );
}