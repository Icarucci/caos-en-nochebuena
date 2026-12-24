import {
  useCallback,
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
import TiradaDado from "./componentes/TiradaDado";
import InspeccionJugador from "./componentes/InspeccionJugador";
import RelojTurnoDePrueba from "./pruebas/RelojTurnoDePrueba";
import MenuPruebas from "./pruebas/MenuPruebas";

import { crearMazoDePrueba, mezclarCartas, separarDescarteParaMezclar } from "./pruebas/mazosDePrueba";

import { ROLES_PROPIOS_DE_PRUEBA } from "./pruebas/rolesDePrueba";

import { validarAtaqueDePrueba } from "./pruebas/validarAtaqueDePrueba";
import {
  HABILIDADES_DE_PRUEBA,
  resolverHabilidadDado,
} from "./pruebas/habilidadesDePrueba";
import {
  HABILIDADES_PUBLICAS_DE_PRUEBA,
  obtenerEquipoPublico,
} from "./pruebas/datosInspeccionDePrueba";

import "./estilos/App.css";
import "./estilos/CabeceraPartida.css";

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

const MAZO_INICIAL = crearMazoDePrueba(CARTAS_DE_PRUEBA);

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

// Roles ficticios del simulador.
// Solo los mostramos cuando pasan a ser públicos.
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

export default function App() {
  const [cartaSeleccionada, setCartaSeleccionada] = useState(null);
  // Estos controles se quitarán al recibir los turnos reales del servidor.
  const [revisionReloj, setRevisionReloj] = useState(0);
  const [duracionRelojPrueba, setDuracionRelojPrueba] = useState(120);

  // Guardamos únicamente el ID, para consultar siempre los datos actuales.
  const [jugadorInspeccionado, setJugadorInspeccionado] =
    useState(null);

  const cerrarInspeccionJugador = useCallback(() => {
    setJugadorInspeccionado(null);
  }, []);

  const [cartas, setCartas] = useState(MANO_INICIAL);
  const [cartasOtros, setCartasOtros] = useState(CANTIDADES_INICIALES);
  const [vidasOtros, setVidasOtros] = useState(VIDAS_INICIALES);

  const [seleccionObjetivo, setSeleccionObjetivo] = useState(null);
  const [confirmandoObjetivo, setConfirmandoObjetivo] = useState(false);
  const [objetivoConfirmando, setObjetivoConfirmando] = useState(null);
  const [objetivoAtaque, setObjetivoAtaque] = useState(null);

  const [ataqueSaliente, setAtaqueSaliente] = useState(null);
  const [animacionAtaque, setAnimacionAtaque] = useState(null);
  const [atacanteActual, setAtacanteActual] = useState("julieta");
  const [bolaUsadaEsteTurno, setBolaUsadaEsteTurno] = useState(false);

  const [respuestaDePrueba, setRespuestaDePrueba] = useState("RECIBIR");
  const [rechazoDePrueba, setRechazoDePrueba] = useState(false);
  const [errorAccion, setErrorAccion] = useState("");

  const [efectosDefensa, setEfectosDefensa] = useState({});

  // Selector exclusivo de la demostración para inspeccionar los seis roles.
  const [rolDePrueba, setRolDePrueba] = useState("Rodolfo");

  const [habilidadId, setHabilidadId] = useState("ZAFARONI");
  const [habilidadUsadaEsteTurno, setHabilidadUsadaEsteTurno] =
    useState(false);
  const [seleccionHabilidad, setSeleccionHabilidad] = useState(null);
  const [escudos, setEscudos] = useState({});

  const ultimaTiradaResuelta = useRef(null);
  const habilidadPropia = HABILIDADES_DE_PRUEBA[habilidadId];

  const [tiradaDado, setTiradaDado] = useState(null);
  const [resultadoDadoPrueba, setResultadoDadoPrueba] = useState(5);

  const [equipo, setEquipo] = useState(null);
  const [arrastreEquipo, setArrastreEquipo] = useState(null);
  const [descarte, setDescarte] = useState(DESCARTE_INICIAL);
  const [mazo, setMazo] = useState(MAZO_INICIAL);
  const mazoActual = useRef(MAZO_INICIAL);
  const [reciclajeMazo, setReciclajeMazo] = useState(null);
  const reciclajeActual = useRef(null);
  const [movimientosCartas, setMovimientosCartas] = useState({});
  const [cartasEnTransito, setCartasEnTransito] = useState({});

  const [ataquePendiente, setAtaquePendiente] = useState(true);
  const [vidas, setVidas] = useState(3);
  const [mensajes, setMensajes] = useState(MENSAJES_INICIALES);
  const [resultado, setResultado] = useState("");

  const solicitudActual = useRef(null);
  const sesion = useRef(0);
  const resolverActual = useRef(null);

  const equipoEnMovimiento = Object.values(movimientosCartas).some(
    (movimiento) =>
      movimiento.origen.zona === "EQUIPO"
      || movimiento.destino.zona === "EQUIPO"
  );

  const interaccionBloqueada = Boolean(
    reciclajeMazo
    || seleccionObjetivo
    || confirmandoObjetivo
    || ataqueSaliente
    || animacionAtaque
    || tiradaDado
    || seleccionHabilidad
    || Object.values(movimientosCartas).some((movimiento) => movimiento.tipo === "ROBO_OCULTO")
  );

  // El nombre del reloj y la ficha resaltada usan la misma referencia.
  const jugadorActivo = vidas <= 0 || (ataquePendiente && !bolaUsadaEsteTurno)
    ? "julieta" : "ignacio";
  const jugadorDeTurno = JUGADORES_DE_PRUEBA.find((jugador) => jugador.id === jugadorActivo);

  // La ficha de inspección recibe estos mismos datos actualizados.
  const jugadores = JUGADORES_DE_PRUEBA.map((jugador) =>
    jugador.id === "ignacio"
      ? {
          ...jugador,
          maximoVidas: VIDAS_INICIALES[jugador.id],
          habilidad: habilidadPropia,
          cartaEquipo: obtenerEquipoPublico(equipo),
          vidas,
          cartas: cartas.length,
          equipo: equipo?.nombre ?? null,
          rolPublico:
            vidas <= 0 || rolDePrueba === "Papá Noel"
              ? rolDePrueba
              : jugador.rolPublico,
        }
      : {
          ...jugador,
          maximoVidas: VIDAS_INICIALES[jugador.id],
          habilidad:
            HABILIDADES_PUBLICAS_DE_PRUEBA[jugador.id],
          cartaEquipo: obtenerEquipoPublico(jugador.equipo),
          vidas: vidasOtros[jugador.id],
          cartas: cartasOtros[jugador.id],
          rolPublico:
            vidasOtros[jugador.id] <= 0
              ? ROLES_DE_PRUEBA[jugador.id]
              : jugador.rolPublico,
        }
  );

  const objetivosValidos = jugadores
    .filter((jugador) =>
      jugador.id !== "ignacio" && jugador.vidas > 0
    )
    .map((jugador) => jugador.id);

  const objetivosHabilidad = jugadores
    .filter((jugador) => jugador.vidas > 0)
    .map((jugador) => jugador.id);

  const puedeUsarHabilidad =
    vidas > 0
    && !equipoEnMovimiento
    && !interaccionBloqueada
    && (
      habilidadId === "ZAFARONI"
        ? ataquePendiente && Boolean(equipo)
        : habilidadId === "HOLLY_MOLLY"
          && !ataquePendiente
          && !habilidadUsadaEsteTurno
    );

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
      if (actuales[jugadorId]?.id !== id) return actuales;

      const restantes = { ...actuales };
      delete restantes[jugadorId];

      return restantes;
    });
  }

  useEffect(() => {
    return () => solicitudActual.current?.abort();
  }, []);

  useLayoutEffect(() => {
    resolverActual.current = resolverRespuestaDePrueba;
  });

  const respuestaPendienteId =
    ataqueSaliente?.fase === "RESPUESTA"
      ? ataqueSaliente.id
      : null;

  useEffect(() => {
    if (!respuestaPendienteId) return;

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

  const tiradaId = tiradaDado?.id;
  const faseTirada = tiradaDado?.fase;

  useEffect(() => {
    if (!tiradaId || faseTirada !== "RESULTADO") return;

    const temporizador = setTimeout(() => {
      setTiradaDado((actual) =>
        actual?.id === tiradaId
          ? { ...actual, fase: "RETIRANDO" }
          : actual
      );
    }, 1600);

    return () => clearTimeout(temporizador);
  }, [tiradaId, faseTirada]);

  function finalizarRegresoDado(id) {
    setTiradaDado((actual) =>
      actual?.id === id ? null : actual
    );
  }

  function probarDado() {
    if (
      interaccionBloqueada
      || ataquePendiente
      || equipoEnMovimiento
      || vidas <= 0
    ) {
      return;
    }

    setCartaSeleccionada(null);
    setErrorAccion("");

    setTiradaDado({
      id: crypto.randomUUID(),
      resultado: resultadoDadoPrueba,
      fase: "GIRANDO",
    });
  }

  function lanzarHabilidadDado(idHabilidad, objetivoId) {
    const definicion = HABILIDADES_DE_PRUEBA[idHabilidad];

    setCartaSeleccionada(null);

    setTiradaDado({
      id: crypto.randomUUID(),
      resultado: resultadoDadoPrueba,
      fase: "GIRANDO",
      nombreHabilidad: definicion.nombre,
      contexto: {
        habilidadId: idHabilidad,
        objetivoId,
      },
    });

    agregarMensaje(
      `${definicion.nombre} inicia una tirada de prueba.`
    );
  }

  function elegirObjetivoHabilidad(objetivoId) {
    if (
      !seleccionHabilidad
      || !objetivosHabilidad.includes(objetivoId)
    ) {
      return;
    }

    setSeleccionHabilidad(null);
    lanzarHabilidadDado("YIYA_MUNDANO", objetivoId);
  }

  function aplicarDanioDePrueba(objetivoId) {
    const objetivo = jugadores.find((jugador) =>
      jugador.id === objetivoId
    );

    if (!objetivo || objetivo.vidas <= 0) return;

    if (escudos[objetivoId]) {
      setEscudos((actuales) => ({
        ...actuales,
        [objetivoId]: false,
      }));

      mostrarDefensa(objetivoId, "ESCUDO");

      agregarMensaje(
        `El escudo de ${objetivo.nombre} absorbe el daño y se rompe.`
      );
      return;
    }

    // La chiqui se dispara automáticamente antes de aplicar un daño mortal.
    if (
      objetivoId === "ignacio"
      && vidas === 1
      && habilidadId === "LA_CHIQUI"
    ) {
      lanzarHabilidadDado("LA_CHIQUI", "ignacio");
      return;
    }

    if (objetivoId === "ignacio") {
      setVidas((actuales) => Math.max(0, actuales - 1));
    } else {
      setVidasOtros((actuales) => ({
        ...actuales,
        [objetivoId]: Math.max(0, actuales[objetivoId] - 1),
      }));
    }

    const texto = `${objetivo.nombre} recibe 1 de daño.`;

    agregarMensaje(texto);
    setResultado(texto);
  }

  function finalizarTirada(id) {
    if (
      tiradaDado?.id !== id
      || tiradaDado.fase !== "GIRANDO"
      || ultimaTiradaResuelta.current === id
    ) {
      return;
    }

    ultimaTiradaResuelta.current = id;

    let explicacion = "";
    const contexto = tiradaDado.contexto;

    if (contexto) {
      const efecto = resolverHabilidadDado(
        contexto.habilidadId,
        tiradaDado.resultado
      );

      const nombre = jugadores.find((jugador) =>
        jugador.id === contexto.objetivoId
      )?.nombre ?? "El jugador";

      switch (efecto) {
        case "CURAR":
          explicacion = vidas < 3
            ? "Recuperás una vida"
            : "Ya tenés el máximo de vidas";

          setVidas((actuales) => Math.min(3, actuales + 1));
          break;

        case "SIN_EFECTO":
          explicacion = "No hay recuperación";
          break;

        case "ESCUDO":
          explicacion = escudos[contexto.objetivoId]
            ? `${nombre} ya tenía un escudo`
            : `${nombre} recibe un escudo`;

          setEscudos((actuales) => ({
            ...actuales,
            [contexto.objetivoId]: true,
          }));

          mostrarDefensa(contexto.objetivoId, "ESCUDO");
          break;

        case "DANIO":
          explicacion = escudos[contexto.objetivoId]
            ? "El escudo absorbe el daño"
            : `${nombre} recibe daño directo`;

          aplicarDanioDePrueba(contexto.objetivoId);
          break;

        case "SOBREVIVIR":
          setVidas(1);
          explicacion = "Sobrevivís con una vida";
          break;

        case "ELIMINAR":
          setVidas(0);
          explicacion = "Quedaste eliminado";
          break;
      }

      agregarMensaje(
        `${tiradaDado.nombreHabilidad}: `
        + `salió ${tiradaDado.resultado}. ${explicacion}.`
      );
    }

    setTiradaDado((actual) =>
      actual?.id === id
        ? { ...actual, fase: "RESULTADO", explicacion }
        : actual
    );
  }

  // Se recalcula con cada actualización: no guardamos una copia vieja.
  const jugadorConsultado = jugadores.find((jugador) =>
    jugador.id === jugadorInspeccionado
  );

  function inspeccionarJugador(id) {
    // Elegir un objetivo tiene prioridad sobre abrir su ficha.
    if (
      seleccionObjetivo
      || seleccionHabilidad
      || confirmandoObjetivo
    ) {
      return;
    }

    setCartaSeleccionada(null);
    setJugadorInspeccionado(id);
  }

  function cancelarSeleccionObjetivo() {
    if (confirmandoObjetivo || solicitudActual.current) return;

    setSeleccionObjetivo(null);
    setErrorAccion("");
  }

  function manejarSeleccionCarta(id) {
    if (
      reciclajeMazo
      || confirmandoObjetivo
      || ataqueSaliente
      || animacionAtaque
      || tiradaDado
      || seleccionHabilidad
    ) {
      return;
    }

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

    mostrarDefensa("ignacio", cartaElegida.tipo);
    enviarCartaAlDescarte(cartaElegida, origenVisual);

    const texto = `Ignacio eligió ${cartaElegida.nombre}.`;

    agregarMensaje(texto);
    setResultado(texto);
    setAtaquePendiente(false);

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

      if (
        solicitudActual.current !== controlador
        || controlador.signal.aborted
      ) {
        return;
      }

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

    const respuesta = cartasOtros[objetivo.id] > 0
      ? ataqueSaliente.respuesta
      : "RECIBIR";

    setAtaqueSaliente(null);

    if (respuesta === "RECIBIR") {
      aplicarDanioDePrueba(objetivo.id);
      return;
    }

    const plantilla = CARTAS_DE_PRUEBA.find((actual) =>
      actual.tipo === respuesta
    );

    const defensa = {
      ...plantilla,
      id: crypto.randomUUID(),
    };

    mostrarDefensa(objetivo.id, respuesta);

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
    setRevisionReloj((actual) => actual + 1);
    setErrorAccion("");
    setHabilidadUsadaEsteTurno(false);

    agregarMensaje(
      "Comienza un nuevo turno de prueba de Ignacio."
    );

    // Representamos el instante posterior al robo inicial.
    if (habilidadId === "YIYA_MUNDANO") {
      setCartaSeleccionada(null);
      setSeleccionHabilidad({ habilidadId });

      agregarMensaje(
        "Yiya Mundano se activa automáticamente "
        + "después del robo inicial (prueba)."
      );
    }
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

  function usarHabilidad() {
    if (!puedeUsarHabilidad) return;

    if (habilidadId === "HOLLY_MOLLY") {
      setHabilidadUsadaEsteTurno(true);
      lanzarHabilidadDado("HOLLY_MOLLY", "ignacio");
      return;
    }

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

    setAtaquePendiente(false);
    setCartaSeleccionada(null);
    aplicarDanioDePrueba("ignacio");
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

    setCartas((actuales) => [...actuales, nueva]);
    setCartaSeleccionada(null);
  }

  function entregarRoboDelMazo(nueva, jugadorDestinoId) {
    if (jugadorDestinoId === "ignacio") {
      recibirCartaDePrueba(nueva, "MAZO");
      return;
    }

    // El actor público recibe IDs y zonas, sin nombre, categoría ni descripción.
    const movimiento = {
      id: crypto.randomUUID(),
      cartaId: nueva.id,
      tipo: "ROBO_OCULTO",
      usarZonaOrigen: true,
      origen: { zona: "MAZO", jugadorId: null },
      destino: { zona: "MANO", jugadorId: jugadorDestinoId },
    };
    setMovimientosCartas((actuales) => ({ ...actuales, [nueva.id]: movimiento }));
    setCartaSeleccionada(null);
    setJugadorInspeccionado(null);
  }

  function probarRobo(jugadorDestinoId = "ignacio") {
    const receptor = jugadores.find((jugador) => jugador.id === jugadorDestinoId);
    if (interaccionBloqueada || !receptor || receptor.vidas <= 0 || reciclajeActual.current
      || Object.keys(movimientosCartas).length > 0) return;

    const nueva = mazoActual.current.at(-1);
    if (nueva) {
      // La misma carta sale del mazo; no creamos otro ejemplar.
      mazoActual.current = mazoActual.current.slice(0, -1);
      setMazo(mazoActual.current);
      setResultado("");
      entregarRoboDelMazo(nueva, jugadorDestinoId);
      return;
    }

    const { conservada, reciclables } = separarDescarteParaMezclar(descarte);
    if (reciclables.length === 0) {
      setResultado("No hay cartas para robar. La carta superior debe permanecer en el descarte.");
      return;
    }

    // Conservamos el destinatario durante toda la mezcla.
    const evento = { id: crypto.randomUUID(), cartas: reciclables, jugadorDestinoId };
    reciclajeActual.current = evento.id;
    setReciclajeMazo(evento);
    setDescarte([conservada]);
    setCartaSeleccionada(null);
    setJugadorInspeccionado(null);
    agregarMensaje("Se mezcla el descarte para formar el nuevo mazo. La carta superior permanece en su lugar.");
  }

  function finalizarReciclajeMazo(id) {
    // Ignoramos callbacks repetidos o pertenecientes a una vista reiniciada.
    if (reciclajeActual.current !== id || reciclajeMazo?.id !== id) return;
    const nuevas = mezclarCartas(reciclajeMazo.cartas);
    const robada = nuevas.at(-1);
    mazoActual.current = nuevas.slice(0, -1);
    setMazo(mazoActual.current);
    reciclajeActual.current = null;
    setReciclajeMazo(null);
    setResultado("Mazo mezclado. Se reanuda el robo pendiente.");
    agregarMensaje("El nuevo mazo está listo. Se reanuda el robo pendiente.");
    if (robada) entregarRoboDelMazo(robada, reciclajeMazo.jugadorDestinoId ?? "ignacio");
  }

  function prepararMezclaDePrueba() {
    if (interaccionBloqueada || reciclajeActual.current || vidas <= 0
      || Object.keys(movimientosCartas).length > 0 || mazoActual.current.length === 0) return;
    // Solo para probar: trasladamos las cartas restantes bajo la superior.
    const restantes = mazoActual.current;
    mazoActual.current = [];
    setMazo([]);
    setDescarte((actuales) => actuales.length > 0
      ? [...actuales.slice(0, -1), ...restantes, actuales.at(-1)]
      : [...restantes]);
    setCartaSeleccionada(null);
    setResultado("Prueba preparada: tocá Probar robo para ver la mezcla y el robo pendiente.");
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

    if (movimiento.tipo === "ROBO_OCULTO") {
      const receptor = movimiento.destino.jugadorId;
      // El contador aumenta únicamente cuando la carta llega al panel.
      setCartasOtros((actuales) => ({
        ...actuales,
        [receptor]: actuales[receptor] + 1,
      }));
      const jugador = jugadores.find((actual) => actual.id === receptor);
      agregarMensaje(
        (jugador?.nombre ?? "Otro jugador") + " roba una carta del mazo."
      );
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
    setDuracionRelojPrueba(120);
    setRevisionReloj((actual) => actual + 1);
    reciclajeActual.current = null;
    setReciclajeMazo(null);
    mazoActual.current = MAZO_INICIAL;
    setMazo(MAZO_INICIAL);
    setRolDePrueba("Rodolfo");
    setJugadorInspeccionado(null);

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

    setEfectosDefensa({});
    setTiradaDado(null);
    setResultadoDadoPrueba(5);
    setHabilidadId("ZAFARONI");
    setHabilidadUsadaEsteTurno(false);
    setSeleccionHabilidad(null);
    setEscudos({});
    ultimaTiradaResuelta.current = null;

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
            tiradaDado={tiradaDado}
            alFinalizarTirada={finalizarTirada}
            alVolverDado={finalizarRegresoDado}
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
            cantidadMazo={mazo.length}
            descarte={descarte}
            reciclajeMazo={reciclajeMazo}
            alFinalizarReciclaje={finalizarReciclajeMazo}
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
            <h1 className="logo-partida">
              <img src="/images/marca/logo-caos.webp" alt="Caos en Nochebuena" draggable={false} />
            </h1>

            <RelojTurnoDePrueba
              key={jugadorActivo + "-" + revisionReloj + "-" + duracionRelojPrueba}
              jugador={jugadorDeTurno?.nombre ?? "Sin asignar"}
              duracion={duracionRelojPrueba}
              alVencer={() => agregarMensaje(
                "Se agotó el tiempo del turno de prueba de " + jugadorDeTurno.nombre + "."
              )}
            />

            <MenuPruebas>
              <label>
                Duración del reloj (prueba)
                <select aria-label="Duración del reloj de prueba" value={duracionRelojPrueba}
                  onChange={(evento) => setDuracionRelojPrueba(Number(evento.target.value))}>
                  <option value={120}>2 minutos</option>
                  <option value={30}>30 segundos · aviso</option>
                  <option value={10}>10 segundos · urgente</option>
                  <option value={3}>3 segundos · vencimiento</option>
                </select>
              </label>
              <button className="insignia" type="button"
                onClick={() => setRevisionReloj((actual) => actual + 1)}>
                Reiniciar reloj
              </button>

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
              onClick={() => probarRobo()}
              disabled={interaccionBloqueada || vidas <= 0 || Object.keys(movimientosCartas).length > 0}
            >
              Probar robo
            </button>

            <button
              className="insignia"
              type="button"
              onClick={probarDescarte}
              disabled={!ultimaDescartada || interaccionBloqueada || vidas <= 0}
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

                <label>
                  Robo del mazo (otro jugador)
                  <select aria-label="Probar robo del mazo de otro jugador" value=""
                    disabled={interaccionBloqueada || Object.keys(movimientosCartas).length > 0}
                    onChange={(evento) => probarRobo(evento.target.value)}>
                    <option value="">Elegí quién roba…</option>
                    {jugadores.filter((jugador) => jugador.id !== "ignacio" && jugador.vidas > 0)
                      .map((jugador) => (
                        <option key={jugador.id} value={jugador.id}>{jugador.nombre}</option>
                      ))}
                  </select>
                </label>

                <span className="insignia" role="status" aria-live="polite">
                  {reciclajeMazo ? "Mezclando…" : "Mazo: " + mazo.length + " · Descarte: " + descarte.length}
                </span>
                <button className="insignia" type="button" onClick={prepararMezclaDePrueba}
                  disabled={interaccionBloqueada || vidas <= 0 || mazo.length === 0 || Object.keys(movimientosCartas).length > 0}>
                  Preparar mezcla
                </button>

                {/* Control temporal: el servidor asignará el rol real. */}
                <label>
                  Rol propio (prueba)

                  <select
                    aria-label="Rol propio de prueba"
                    value={rolDePrueba}
                    disabled={interaccionBloqueada}
                    onChange={(evento) => {
                      setRolDePrueba(evento.target.value);
                      setCartaSeleccionada(null);
                      setJugadorInspeccionado(null);
                    }}
                  >
                    {ROLES_PROPIOS_DE_PRUEBA.map((rol) => (
                      <option key={rol} value={rol}>
                        {rol}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Habilidad propia (prueba)

                  <select
                    aria-label="Habilidad propia de prueba"
                    value={habilidadId}
                    disabled={interaccionBloqueada}
                    onChange={(evento) => {
                      setHabilidadId(evento.target.value);
                      setHabilidadUsadaEsteTurno(false);
                      setCartaSeleccionada(null);
                    }}
                  >
                    {Object.values(HABILIDADES_DE_PRUEBA).map(
                      (habilidad) => (
                        <option
                          key={habilidad.id}
                          value={habilidad.id}
                        >
                          {habilidad.nombre}
                          {" · "}
                          {habilidad.tipo === "ACTIVA"
                            ? "Activa"
                            : "Pasiva"}
                        </option>
                      )
                    )}
                  </select>
                </label>

                <label>
                  Resultado del dado (prueba)

                  <select
                    aria-label="Resultado del dado de prueba"
                    value={resultadoDadoPrueba}
                    disabled={interaccionBloqueada}
                    onChange={(evento) =>
                      setResultadoDadoPrueba(
                        Number(evento.target.value)
                      )
                    }
                  >
                    {[1, 2, 3, 4, 5, 6].map((valor) => (
                      <option key={valor} value={valor}>
                        {valor}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  className="insignia"
                  type="button"
                  onClick={probarDado}
                  disabled={
                    interaccionBloqueada
                    || ataquePendiente
                    || equipoEnMovimiento
                    || vidas <= 0
                  }
                >
                  Probar dado 3D
                </button>
              </div>
            </details>
            </MenuPruebas>
          </div>

          <div className="informacion-partida">
            <FilaJugadores
              alInspeccionar={inspeccionarJugador}
              jugadorInspeccionado={jugadorInspeccionado}
              escudos={escudos}
              accionObjetivo={
                seleccionHabilidad ? "Elegir a" : "Atacar a"
              }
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
              jugadorActivo={jugadorActivo}
              seleccionando={Boolean(
                seleccionObjetivo || seleccionHabilidad
              )}
              objetivos={
                seleccionHabilidad
                  ? objetivosHabilidad
                  : seleccionObjetivo
                    ? objetivosValidos
                    : []
              }
              confirmando={confirmandoObjetivo}
              objetivoConfirmando={objetivoConfirmando}
              jugadorDefendiendo={
                ataquePendiente
                  ? "ignacio"
                  : ataqueSaliente?.objetivoId
              }
              alElegirObjetivo={
                seleccionHabilidad
                  ? elegirObjetivoHabilidad
                  : confirmarObjetivo
              }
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
              escudoActivo={Boolean(escudos.ignacio)}
              efectoDefensa={efectosDefensa.ignacio}
              alFinalizarDefensa={(id) =>
                finalizarEfectoDefensa("ignacio", id)
              }
              jugador={{
                nombre: "Ignacio",
                vidas,
                rol: rolDePrueba,
                equipo: equipo?.nombre ?? null,
              }}
              equipo={equipo}
              equipoEnMovimiento={equipoEnMovimiento}
              arrastrandoEquipo={Boolean(arrastreEquipo)}
              alInspeccionarEquipo={manejarSeleccionCarta}
              habilidad={habilidadPropia}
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

        {seleccionHabilidad && (
          <SeleccionObjetivo
            titulo="Yiya Mundano: elegí un jugador"
            detalle={
              "Podés elegirte a vos mismo. Después se tira "
              + "el dado automáticamente."
            }
            puedeCancelar={false}
          />
        )}

        {errorAccion && (
          <p className="mensaje-jugada" role="alert">
            {errorAccion}
          </p>
        )}

        {/* Consultamos siempre el objeto actualizado del jugador.
            La selección de objetivos conserva la prioridad. */}
        {jugadorConsultado
          && !seleccionObjetivo
          && !seleccionHabilidad
          && !confirmandoObjetivo
          && (
            <InspeccionJugador
              jugador={jugadorConsultado}
              escudoActivo={Boolean(
                escudos[jugadorConsultado.id]
              )}
              alCerrar={cerrarInspeccionJugador}
            />
          )}

        <TiradaDado tirada={tiradaDado} />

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