import { useState } from "react";

import EscenaJuego from "./componentes/EscenaJuego";
import FilaJugadores from "./componentes/FilaJugadores";
import RelojPartida from "./componentes/RelojPartida";
import PanelJugadorPropio from "./componentes/PanelJugadorPropio";
import PanelActividad from "./componentes/PanelActividad";
import AvisoAccion from "./componentes/AvisoAccion";
import PantallaAdaptable from "./componentes/PantallaAdaptable";

import "./App.css";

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
      "Robá el equipo activo de otro jugador y guardalo en tu mano. "
      + "No se equipa automáticamente.",
  },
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
    "Cuando una Bola de nieve esté por quitarte una vida, "
    + "podés descartar tu equipo para bloquearla.",
};

export default function App() {
  const [cartaSeleccionada, setCartaSeleccionada] = useState(null);
  const [cartas, setCartas] = useState(CARTAS_DE_PRUEBA);
  const [movimientosEntrada, setMovimientosEntrada] = useState({});
  const [ataquePendiente, setAtaquePendiente] = useState(true);
  const [vidas, setVidas] = useState(3);
  const [mensajes, setMensajes] = useState(MENSAJES_INICIALES);
  const [resultado, setResultado] = useState("");

  // Permisos exclusivos de esta escena de demostración.
  // En la partida real los informará el servidor.
  const cartasUtilizables = ataquePendiente
    ? cartas
        .filter((carta) => carta.esDefensa)
        .map((carta) => carta.id)
    : [];

  const jugadores = JUGADORES_DE_PRUEBA.map((jugador) =>
    jugador.id === "ignacio"
      ? { ...jugador, vidas, cartas: cartas.length }
      : jugador
  );

  const carta = cartas.find(
    (elemento) => elemento.id === cartaSeleccionada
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

  function manejarUsoCarta(cartaElegida) {
    if (!cartasUtilizables.includes(cartaElegida.id)) return;

    // Respuesta visual local, sin ejecutar el combate real.
    const texto = `Ignacio eligió ${cartaElegida.nombre}.`;

    agregarMensaje(texto);
    setResultado(texto);

    setCartas((anteriores) =>
      anteriores.filter(
        (elemento) => elemento.id !== cartaElegida.id
      )
    );

    setAtaquePendiente(false);
    setCartaSeleccionada(null);
  }

  function recibirDanio() {
    if (!ataquePendiente) return;

    setVidas((anteriores) => anteriores - 1);
    setAtaquePendiente(false);
    setCartaSeleccionada(null);
    setResultado("Ignacio recibe 1 de daño.");

    agregarMensaje("Ignacio recibe 1 de daño.");
  }

  // Cambia únicamente el orden visual de las cartas de nuestra mano.
  function reordenarCarta(cartaId, indiceDestino) {
    setCartas((actuales) => {
      const origen = actuales.findIndex(
        (carta) => carta.id === cartaId
      );

      if (origen < 0) return actuales;

      const destino = Math.max(
        0,
        Math.min(actuales.length - 1, indiceDestino)
      );

      if (origen === destino) return actuales;

      // Conservamos los objetos y sus identificadores.
      const ordenadas = [...actuales];
      const [carta] = ordenadas.splice(origen, 1);

      ordenadas.splice(destino, 0, carta);

      return ordenadas;
    });
  }

  function probarRobo() {
    // Generamos una carta de prueba con identidad propia.
    const plantilla = CARTAS_DE_PRUEBA[
      Math.floor(Math.random() * CARTAS_DE_PRUEBA.length)
    ];

    const nueva = {
      ...plantilla,
      id: crypto.randomUUID(),
    };

    // El origen visual es independiente de su lugar final en la mano.
    const movimiento = {
      id: crypto.randomUUID(),
      cartaId: nueva.id,
      origen: {
        zona: "MAZO",
        jugadorId: null,
      },
      destino: {
        zona: "MANO",
        jugadorId: "ignacio",
      },
    };

    setMovimientosEntrada((actuales) => ({
      ...actuales,
      [nueva.id]: movimiento,
    }));

    // Se suma después de las cartas existentes.
    setCartas((actuales) => [...actuales, nueva]);
    setCartaSeleccionada(null);
  }

  function finalizarEntrada(movimiento) {
    setMovimientosEntrada((actuales) => {
      // Evitamos borrar un movimiento posterior de la misma carta.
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
    setMovimientosEntrada({});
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
          cartaSeleccionada ? " pantalla-juego--inspeccion" : ""
        }`}
      >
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
          </div>

          <div className="informacion-partida">
            <FilaJugadores
              jugadores={jugadores}
              jugadorActivo="julieta"
            />

            <RelojPartida minutos={15 * 60} />
          </div>
        </header>

        <section className="zona-juego" aria-label="Mesa de juego">
          <div className="escena" aria-label="Mesa de cartas en 3D">
            <EscenaJuego
              cartas={cartas}
              cartaSeleccionada={cartaSeleccionada}
              cartasUtilizables={cartasUtilizables}
              movimientosEntrada={movimientosEntrada}
              alFinalizarEntrada={finalizarEntrada}
              alSeleccionarCarta={setCartaSeleccionada}
              alUsarCarta={manejarUsoCarta}
              alReordenarCarta={reordenarCarta}
            />
          </div>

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

        <footer className="barra-inferior" aria-live="polite">
          {carta
            ? `${carta.nombre} · Cerrá con la cruz o tocá fuera.`
            : resultado
              || "Tocá una carta para inspeccionarla · Escena de demostración"}
        </footer>
      </main>
    </PantallaAdaptable>
  );
}