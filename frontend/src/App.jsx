import { useState } from "react";
import EscenaJuego from "./componentes/EscenaJuego";
import FilaJugadores from "./componentes/FilaJugadores";
import RelojPartida from "./componentes/RelojPartida";
import PanelJugadorPropio from "./componentes/PanelJugadorPropio";
import PanelActividad from "./componentes/PanelActividad";
import AvisoAccion from "./componentes/AvisoAccion";
import PantallaAdaptable from "./componentes/PantallaAdaptable";
import "./estilos/App.css";

const ALTO_CABECERA = 200;

// Datos locales para probar las interacciones.
// Al conectar Spring Boot, vendrán del estado del servidor.
const CARTAS_DE_PRUEBA = [
  {
    id: "bola",
    nombre: "Bola de nieve",
    simbolo: "❄",
    categoria: "ATAQUE",
    esDefensa: false,
    descripcion:
      "Lanzá una bola a otro jugador. Si no la bloquea o devuelve, " +
      "le quita una vida.",
  },
  {
    id: "esquivar",
    nombre: "Esquivar",
    simbolo: "↗",
    categoria: "DEFENSA",
    esDefensa: true,
    descripcion:
      "Bloqueá la Bola de nieve que te está atacando sin perder vidas.",
  },
  {
    id: "devolver",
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
      "Robá el equipo activo de otro jugador y guardalo en tu mano. " +
      "No se equipa automáticamente.",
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

const CANTIDADES_INICIALES = Object.fromEntries(
  JUGADORES_DE_PRUEBA.map((jugador) => [
    jugador.id,
    jugador.cartas,
  ])
);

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

// El tipo indica si requiere una activación.
// Su disponibilidad se calcula por separado.
const HABILIDAD_PROPIA = {
  nombre: "Zafaroni",
  tipo: "ACTIVA",
  simbolo: "↗",
  imagen: "/images/habilidades/zafaroni.png",
  descripcion:
    "Cuando una Bola de nieve esté por quitarte una vida, " +
    "podés descartar tu equipo para bloquearla.",
};

export default function App() {
  const [cartaSeleccionada, setCartaSeleccionada] = useState(null);
  const [cartas, setCartas] = useState(MANO_INICIAL);
  const [cartasOtros, setCartasOtros] = useState(CANTIDADES_INICIALES);
  const [equipo, setEquipo] = useState(null);
  const [arrastreEquipo, setArrastreEquipo] = useState(null);
  const [descarte, setDescarte] = useState(DESCARTE_INICIAL);
  const [movimientosCartas, setMovimientosCartas] = useState({});
  const [cartasEnTransito, setCartasEnTransito] = useState({});
  const [ataquePendiente, setAtaquePendiente] = useState(true);
  const [vidas, setVidas] = useState(3);
  const [mensajes, setMensajes] = useState(MENSAJES_INICIALES);
  const [resultado, setResultado] = useState("");

  // Evitamos iniciar otra operación de equipo mientras
  // todavía se está colocando, retirando o reemplazando.
  const equipoEnMovimiento = Object.values(
    movimientosCartas
  ).some(
    (movimiento) =>
      movimiento.origen.zona === "EQUIPO" ||
      movimiento.destino.zona === "EQUIPO"
  );

  // Permiso local de Zafaroni para esta demostración:
  // debemos estar recibiendo un ataque y tener equipo disponible.
  const puedeUsarHabilidad =
    HABILIDAD_PROPIA.tipo === "ACTIVA" &&
    ataquePendiente &&
    vidas > 0 &&
    Boolean(equipo) &&
    !equipoEnMovimiento;

  const cartasEquipables =
    !ataquePendiente && !equipoEnMovimiento
      ? cartas
          .filter(
            (actual) =>
              actual.categoria === "EQUIPO" &&
              !movimientosCartas[actual.id]
          )
          .map((actual) => actual.id)
      : [];

  const cartasUtilizables = ataquePendiente
    ? cartas
        .filter(
          (actual) =>
            actual.esDefensa &&
            !movimientosCartas[actual.id]
        )
        .map((actual) => actual.id)
    : [
        ...cartasEquipables,
        ...(equipo && !equipoEnMovimiento ? [equipo.id] : []),
      ];

  // Nuestros datos públicos reflejan el estado actual.
  const jugadores = JUGADORES_DE_PRUEBA.map((jugador) =>
    jugador.id === "ignacio"
      ? {
          ...jugador,
          vidas,
          cartas: cartas.length,
          equipo: equipo?.nombre ?? null,

          // En esta demostración revelamos nuestro rol al quedar eliminados.
          // En la partida real, rolPublico vendrá del servidor.
          rolPublico:
            vidas <= 0 ? "Rodolfo" : jugador.rolPublico,
        }
      : {
          ...jugador,
          cartas: cartasOtros[jugador.id],
        }
  );

  const ultimaDescartada = descarte.at(-1) ?? null;

  const carta =
    cartas.find((elemento) => elemento.id === cartaSeleccionada) ??
    (equipo?.id === cartaSeleccionada ? equipo : null) ??
    (ultimaDescartada?.id === cartaSeleccionada
      ? ultimaDescartada
      : null);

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

  function manejarUsoCarta(cartaElegida, origenVisual) {
    if (!cartasUtilizables.includes(cartaElegida.id)) {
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

    const texto = `Ignacio eligió ${cartaElegida.nombre}.`;

    const movimiento = {
      id: crypto.randomUUID(),
      cartaId: cartaElegida.id,
      origen: { zona: "MANO", jugadorId: "ignacio" },
      origenVisual,
      destino: { zona: "DESCARTE", jugadorId: null },
    };

    setMovimientosCartas((actuales) => ({
      ...actuales,
      [cartaElegida.id]: movimiento,
    }));

    setCartasEnTransito((actuales) => ({
      ...actuales,
      [cartaElegida.id]: cartaElegida,
    }));

    setCartas((anteriores) =>
      anteriores.filter(
        (elemento) => elemento.id !== cartaElegida.id
      )
    );

    agregarMensaje(texto);
    setResultado(texto);
    setAtaquePendiente(false);
    setCartaSeleccionada(null);
  }

  function equiparCarta(cartaId, origenVisual) {
    // Validamos el equipo nuevo antes de retirar el anterior.
    if (!cartasEquipables.includes(cartaId)) {
      return;
    }

    const elegida = cartas.find(
      (actual) => actual.id === cartaId
    );

    if (!elegida) {
      return;
    }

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

    // El reemplazo reserva ambos movimientos.
    // El nuevo espera hasta que termine la retirada anterior.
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

  // Control local para probar una retirada sin reemplazo.
  function desequiparCarta(origenVisual) {
    if (!equipo || ataquePendiente || equipoEnMovimiento) {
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

  // Prueba visual de Zafaroni.
  // En la integración, Spring Boot autorizará y resolverá el efecto.
  function usarHabilidad() {
    if (!puedeUsarHabilidad) {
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

    // El equipo bloquea el ataque: no modificamos las vidas.
    setEquipo(null);
    setAtaquePendiente(false);
    setCartaSeleccionada(null);

    agregarMensaje(
      "Ignacio usa Zafaroni y descarta su equipo " +
        "para bloquear la Bola de nieve."
    );
  }

  // Permite volver a ensayar una defensa después de equiparnos.
  function probarAtaque() {
    if (
      ataquePendiente ||
      equipoEnMovimiento ||
      vidas <= 0
    ) {
      return;
    }

    setAtaquePendiente(true);
    setCartaSeleccionada(null);

    agregarMensaje(
      "Julieta lanza una Bola de nieve a Ignacio " +
        "en la prueba visual."
    );
  }

  function recibirDanio() {
    if (!ataquePendiente || vidas <= 0) {
      return;
    }

    setVidas((anteriores) => Math.max(0, anteriores - 1));
    setAtaquePendiente(false);
    setCartaSeleccionada(null);
    setResultado("Ignacio recibe 1 de daño.");
    agregarMensaje("Ignacio recibe 1 de daño.");
  }

  function reordenarCarta(cartaId, indiceDestino) {
    setCartas((actuales) => {
      const origen = actuales.findIndex(
        (actual) => actual.id === cartaId
      );

      if (origen < 0) {
        return actuales;
      }

      const destino = Math.max(
        0,
        Math.min(actuales.length - 1, indiceDestino)
      );

      if (origen === destino) {
        return actuales;
      }

      const ordenadas = [...actuales];
      const [cartaMovida] = ordenadas.splice(origen, 1);

      ordenadas.splice(destino, 0, cartaMovida);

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

  function probarRobo() {
    const plantilla =
      CARTAS_DE_PRUEBA[
        Math.floor(Math.random() * CARTAS_DE_PRUEBA.length)
      ];

    recibirCartaDePrueba(
      { ...plantilla, id: crypto.randomUUID() },
      "MAZO"
    );
  }

  function probarEntregaJugador(jugadorId) {
    const jugador = JUGADORES_DE_PRUEBA.find(
      (actual) => actual.id === jugadorId
    );

    if (!jugador || jugadorId === "ignacio") {
      return;
    }

    const elegida =
      cartas.find(
        (actual) => actual.id === cartaSeleccionada
      ) ??
      cartas.findLast(
        (actual) => !movimientosCartas[actual.id]
      );

    if (!elegida || movimientosCartas[elegida.id]) {
      return;
    }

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
      `Ignacio entrega una carta a ${jugador.nombre} ` +
        "en la prueba de transferencia."
    );
  }

  function probarRoboJugador(jugadorId) {
    if (
      !jugadorId ||
      jugadorId === "ignacio" ||
      !cartasOtros[jugadorId]
    ) {
      return;
    }

    const plantilla =
      CARTAS_DE_PRUEBA[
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

    const jugador = JUGADORES_DE_PRUEBA.find(
      (actual) => actual.id === jugadorId
    );

    agregarMensaje(
      `Ignacio recibe una carta de ${jugador.nombre} ` +
        "en la prueba de transferencia."
    );
  }

  function probarDescarte() {
    if (!ultimaDescartada) {
      return;
    }

    setDescarte((actuales) => actuales.slice(0, -1));
    recibirCartaDePrueba(ultimaDescartada, "DESCARTE");
  }

  function finalizarMovimiento(movimiento) {
    // Ignoramos avisos de movimientos cancelados o reemplazados.
    if (
      movimientosCartas[movimiento.cartaId]?.id !==
      movimiento.id
    ) {
      return;
    }

    const cartaEnVuelo =
      cartasEnTransito[movimiento.cartaId];

    if (cartaEnVuelo) {
      if (movimiento.destino.zona === "EQUIPO") {
        setEquipo(cartaEnVuelo);

        agregarMensaje(
          `Ignacio equipa ${cartaEnVuelo.nombre} ` +
            "en la prueba visual."
        );
      } else if (movimiento.destino.zona === "DESCARTE") {
        setDescarte((actuales) => [
          ...actuales,
          cartaEnVuelo,
        ]);

        if (movimiento.origen.zona === "EQUIPO") {
          agregarMensaje(
            `Ignacio desequipa ${cartaEnVuelo.nombre} ` +
              "y lo envía al descarte."
          );
        }
      } else if (
        movimiento.destino.zona === "MANO" &&
        movimiento.destino.jugadorId !== "ignacio"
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

      // El equipo anterior ya llegó al descarte.
      // Ahora puede comenzar la entrada de su reemplazo.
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
            alSeleccionarCarta={setCartaSeleccionada}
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
                ataquePendiente ||
                equipoEnMovimiento ||
                vidas <= 0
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
                .filter((jugador) => jugador.id !== "ignacio")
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
              title="Entrega la carta seleccionada o la última disponible de tu mano"
              disabled={
                !cartas.some(
                  (actual) => !movimientosCartas[actual.id]
                )
              }
              value=""
              onChange={(evento) =>
                probarEntregaJugador(evento.target.value)
              }
            >
              <option value="">
                Entregar carta a…
              </option>

              {jugadores
                .filter((jugador) => jugador.id !== "ignacio")
                .map((jugador) => (
                  <option
                    key={jugador.id}
                    value={jugador.id}
                  >
                    {jugador.nombre}
                  </option>
                ))}
            </select>
          </div>

          <div className="informacion-partida">
            <FilaJugadores
              jugadores={jugadores}
              jugadorActivo="julieta"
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
              jugador={{
                nombre: "Ignacio",
                vidas,
                rol: "Rodolfo",
                equipo: equipo?.nombre ?? null,
              }}
              equipo={equipo}
              equipoEnMovimiento={equipoEnMovimiento}
              arrastrandoEquipo={Boolean(arrastreEquipo)}
              alInspeccionarEquipo={setCartaSeleccionada}
              habilidad={HABILIDAD_PROPIA}
              puedeUsarHabilidad={puedeUsarHabilidad}
              alUsarHabilidad={usarHabilidad}
              alAbrirHabilidad={() => setCartaSeleccionada(null)}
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
                detalle="Julieta lanzó una Bola de nieve"
                segundos={42}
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

        <footer
          className="barra-inferior"
          aria-live="polite"
        >
          {carta
            ? `${carta.nombre} · Cerrá con la cruz o tocá fuera.`
            : resultado ||
              "Tocá una carta para inspeccionarla · Escena de demostración"}
        </footer>
      </main>
    </PantallaAdaptable>
  );
}