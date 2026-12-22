import { useState } from "react";
import EscenaJuego from "./componentes/EscenaJuego";
import FilaJugadores from "./componentes/FilaJugadores";
import RelojPartida from "./componentes/RelojPartida";
import PanelJugadorPropio from "./componentes/PanelJugadorPropio";
import PanelActividad from "./componentes/PanelActividad";
import AvisoAccion from "./componentes/AvisoAccion";
import PantallaAdaptable from "./componentes/PantallaAdaptable";
import "./App.css";

const ALTO_CABECERA = 200;

// Datos locales para probar las interacciones y animaciones.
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

const HABILIDAD_PROPIA = {
  nombre: "Zafaroni",
  descripcion:
    "Cuando una Bola de nieve esté por quitarte una vida, " +
    "podés descartar tu equipo para bloquearla.",
};

export default function App() {
  const [cartaSeleccionada, setCartaSeleccionada] = useState(null);
  const [cartas, setCartas] = useState(CARTAS_DE_PRUEBA);
  const [cartasOtros, setCartasOtros] = useState(CANTIDADES_INICIALES);
  const [descarte, setDescarte] = useState(DESCARTE_INICIAL);
  const [movimientosCartas, setMovimientosCartas] = useState({});
  const [cartasEnTransito, setCartasEnTransito] = useState({});
  const [ataquePendiente, setAtaquePendiente] = useState(true);
  const [vidas, setVidas] = useState(3);
  const [mensajes, setMensajes] = useState(MENSAJES_INICIALES);
  const [resultado, setResultado] = useState("");

  // En la partida real, estos permisos vendrán de Spring Boot.
  const cartasUtilizables = ataquePendiente
    ? cartas
        .filter(
          (carta) =>
            carta.esDefensa && !movimientosCartas[carta.id]
        )
        .map((carta) => carta.id)
    : [];

  const jugadores = JUGADORES_DE_PRUEBA.map((jugador) =>
    jugador.id === "ignacio"
      ? { ...jugador, vidas, cartas: cartas.length }
      : { ...jugador, cartas: cartasOtros[jugador.id] }
  );

  const ultimaDescartada = descarte.at(-1) ?? null;

  const carta =
    cartas.find((elemento) => elemento.id === cartaSeleccionada) ??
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

  function recibirDanio() {
    if (!ataquePendiente) {
      return;
    }

    setVidas((anteriores) => anteriores - 1);
    setAtaquePendiente(false);
    setCartaSeleccionada(null);
    setResultado("Ignacio recibe 1 de daño.");
    agregarMensaje("Ignacio recibe 1 de daño.");
  }

  function reordenarCarta(cartaId, indiceDestino) {
    setCartas((actuales) => {
      const origen = actuales.findIndex(
        (carta) => carta.id === cartaId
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

    // Priorizamos la seleccionada. Si no hay una carta de
    // nuestra mano seleccionada, entregamos la última disponible.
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

    // La carta sale de la mano, pero sigue visible mientras viaja.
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
    if (
      movimientosCartas[movimiento.cartaId]?.id !==
      movimiento.id
    ) {
      return;
    }

    const cartaEnVuelo =
      cartasEnTransito[movimiento.cartaId];

    if (cartaEnVuelo) {
      if (movimiento.destino.zona === "DESCARTE") {
        setDescarte((actuales) => [
          ...actuales,
          cartaEnVuelo,
        ]);
      } else if (
        movimiento.destino.zona === "MANO" &&
        movimiento.destino.jugadorId !== "ignacio"
      ) {
        // El receptor suma la carta cuando termina la animación.
        const receptor = movimiento.destino.jugadorId;

        setCartasOtros((actuales) => ({
          ...actuales,
          [receptor]: actuales[receptor] + 1,
        }));
      }

      // Retiramos la representación de la carta en vuelo.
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
      return restantes;
    });
  }

  function reiniciarVista() {
    setCartasOtros(CANTIDADES_INICIALES);
    setCartasEnTransito({});
    setDescarte(DESCARTE_INICIAL);
    setMovimientosCartas({});
    setCartas(CARTAS_DE_PRUEBA);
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
                equipo: "Árbol navideño",
              }}
              habilidad={HABILIDAD_PROPIA}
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