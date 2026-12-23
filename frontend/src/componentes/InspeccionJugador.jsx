import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import { crearTexturaCarta } from "../graficos/crearTexturaCarta";

import "../estilos/InspeccionJugador.css";

// Mostramos también los corazones vacíos para distinguir
// las vidas actuales del máximo del jugador.
function CorazonInspeccion({ lleno }) {
  const id = useId();

  return (
    <svg
      viewBox="0 0 32 30"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#ff8f91" />
          <stop offset="0.45" stopColor="#ff454f" />
          <stop offset="1" stopColor="#c71f36" />
        </linearGradient>
      </defs>

      <path
        d="M16 27C10 22 2 16 2 9 2 1 12-1 16 6 20-1 30 1 30 9c0 7-8 13-14 18Z"
        fill={lleno ? `url(#${id})` : "none"}
        stroke={lleno ? "#ff6971" : "#c1a167"}
        strokeWidth="1.4"
      />
    </svg>
  );
}

// Ilustración de Holly Molly con la paleta del dado de la mesa.
function DadoConCorazon() {
  const id = useId();

  return (
    <svg
      viewBox="0 0 200 145"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id={`${id}-rojo`}
          x2="0.9"
          y2="1"
        >
          <stop stopColor="#fa6667" />
          <stop offset="0.3" stopColor="#b21b34" />
          <stop offset="1" stopColor="#600f25" />
        </linearGradient>

        <radialGradient id={`${id}-luz`}>
          <stop
            stopColor="#ffe3a0"
            stopOpacity="0.5"
          />
          <stop
            offset="1"
            stopColor="#e2b454"
            stopOpacity="0"
          />
        </radialGradient>

        <filter id={`${id}-brillo`}>
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      <ellipse
        cx="99"
        cy="120"
        rx="87"
        ry="20"
        fill={`url(#${id}-luz)`}
      />

      {/* Resplandor y contorno del corazón. */}
      <path
        d="M132 54c-24-31-61 5 0 39 61-34 24-70 0-39Z"
        fill="none"
        stroke="#ffd269"
        strokeWidth="8"
        filter={`url(#${id}-brillo)`}
      />
      <path
        d="M132 54c-24-31-61 5 0 39 61-34 24-70 0-39Z"
        fill="none"
        stroke="#ffe5a0"
        strokeWidth="2.5"
      />

      {/* Caras del dado. */}
      <path
        d="m32 64 49-23 41 25-49 25Z"
        fill={`url(#${id}-rojo)`}
        stroke="#fa9d80"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path
        d="m32 64 41 27 2 42-39-26Z"
        fill="#8d152e"
        stroke="#e36957"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path
        d="m73 91 49-25-4 44-43 23Z"
        fill="#6b1127"
        stroke="#c14943"
        strokeLinejoin="round"
        strokeWidth="2"
      />

      {[
        [53, 64],
        [80, 52],
        [77, 68],
        [75, 82],
        [101, 67],
        [53, 98],
        [94, 108],
      ].map(([cx, cy], indice) => (
        <ellipse
          key={indice}
          cx={cx}
          cy={cy}
          rx="4.3"
          ry="3"
          fill="#f7d78d"
        />
      ))}

      <path
        d="m22 42 2 6 6 2-6 2-2 6-2-6-6-2 6-2Zm148 54 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"
        fill="#ffe8a5"
      />
    </svg>
  );
}

function IlustracionPublica({ habilidad }) {
  const [fallida, setFallida] = useState(false);

  if (habilidad?.imagen && !fallida) {
    return (
      <img
        className="jugador-inspeccion-imagen-habilidad"
        src={habilidad.imagen}
        alt=""
        draggable={false}
        onError={() => setFallida(true)}
      />
    );
  }

  if (habilidad?.id === "HOLLY_MOLLY") {
    return <DadoConCorazon />;
  }

  return (
    <span
      className="jugador-inspeccion-simbolo"
      aria-hidden="true"
    >
      {habilidad?.simbolo ?? "✦"}
    </span>
  );
}

function MiniaturaEquipo({ carta }) {
  const nombre = carta?.nombre;
  const descripcion = carta?.descripcion;
  const simbolo = carta?.simbolo;

  const imagen = useMemo(() => {
    if (!nombre) return null;

    // Reutilizamos el diseño de las cartas del juego.
    // La textura solo genera esta imagen y se libera después.
    const textura = crearTexturaCarta({
      nombre,
      descripcion,
      simbolo,
      categoria: "EQUIPO",
    });

    const url = textura.image.toDataURL("image/png");

    textura.dispose();

    return url;
  }, [nombre, descripcion, simbolo]);

  return imagen ? (
    <img
      className="jugador-inspeccion-carta"
      src={imagen}
      alt={`Carta de equipo: ${nombre}`}
      draggable={false}
    />
  ) : (
    <span
      className="jugador-inspeccion-equipo-vacio"
      aria-hidden="true"
    >
      ✦
    </span>
  );
}

function AdornoNavideno() {
  return (
    <svg
      className="jugador-inspeccion-adorno"
      viewBox="0 0 60 60"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="m13 39 7-11-4-8 13 2 7-10 2 14 11 6-13 3-5 13-5-11Z"
        fill="#174b32"
        stroke="#d9b75e"
        strokeWidth="1.4"
      />
      <path
        d="m16 43 21-18"
        stroke="#c4ad62"
      />
      <circle cx="15" cy="42" r="4" fill="#d33d42" />
      <circle cx="22" cy="45" r="4" fill="#bd2334" />
      <circle cx="19" cy="35" r="4" fill="#f26a60" />
    </svg>
  );
}

// Esta ventana consulta información pública.
// No permite usar habilidades, equipos ni cartas del jugador inspeccionado.
export default function InspeccionJugador({
  jugador,
  escudoActivo = false,
  alCerrar,
}) {
  const fondo = useRef(null);
  const ventana = useRef(null);
  const cerrar = useRef(null);
  const tituloId = useId();

  const actuales = Math.max(
    0,
    Math.floor(jugador.vidas ?? 0)
  );

  const maximo = Math.max(
    actuales,
    Math.floor(jugador.maximoVidas ?? actuales)
  );

  const habilidad = jugador.habilidad;
  const equipo = jugador.cartaEquipo;

  const cantidadCartas = Math.max(
    0,
    Math.floor(jugador.cartas ?? 0)
  );

  useEffect(() => {
    const anterior = document.activeElement;

    // Mientras consultamos la ficha, los controles de la mesa
    // quedan fuera de la navegación con teclado.
    const hermanos = [...fondo.current.parentElement.children]
      .filter((elemento) => elemento !== fondo.current)
      .map((elemento) => ({
        elemento,
        inert: elemento.inert,
      }));

    hermanos.forEach(({ elemento }) => {
      elemento.inert = true;
    });

    cerrar.current?.focus();

    function manejarTecla(evento) {
      if (evento.key === "Escape") {
        evento.preventDefault();
        evento.stopPropagation();
        alCerrar();
      } else if (evento.key === "Tab") {
        const botones = [
          ...ventana.current.querySelectorAll(
            "button:not(:disabled), [tabindex='0']:not([disabled])"
          ),
        ];

        const primero = botones[0];
        const ultimo = botones.at(-1);

        if (
          evento.shiftKey
          && document.activeElement === primero
        ) {
          evento.preventDefault();
          ultimo?.focus();
        } else if (
          !evento.shiftKey
          && document.activeElement === ultimo
        ) {
          evento.preventDefault();
          primero?.focus();
        }
      }
    }

    document.addEventListener(
      "keydown",
      manejarTecla,
      true
    );

    return () => {
      document.removeEventListener(
        "keydown",
        manejarTecla,
        true
      );

      hermanos.forEach(({ elemento, inert }) => {
        elemento.inert = inert;
      });

      // Devolvemos el foco a la ficha que abrió la ventana.
      if (anterior?.isConnected && !anterior.disabled) {
        anterior.focus();
      }
    };
  }, [alCerrar]);

  const destino = document.querySelector(".pantalla-juego");

  if (!destino) return null;

  return createPortal(
    <div
      ref={fondo}
      className="jugador-inspeccion-fondo"
      onClick={(evento) => evento.stopPropagation()}
      onPointerDown={(evento) => {
        evento.stopPropagation();

        // Tocar el contenido no cierra la ventana.
        if (evento.target === evento.currentTarget) {
          evento.preventDefault();
          alCerrar();
        }
      }}
    >
      <section
        ref={ventana}
        className={`jugador-inspeccion-ventana${
          actuales === 0
            ? " jugador-inspeccion--eliminado"
            : ""
        }`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
      >
        <AdornoNavideno />

        <span className="jugador-inspeccion-adorno-opuesto">
          <AdornoNavideno />
        </span>

        <button
          ref={cerrar}
          className="jugador-inspeccion-cerrar"
          type="button"
          aria-label={`Cerrar ficha de ${jugador.nombre}`}
          onClick={alCerrar}
        >
          ×
        </button>

        <header className="jugador-inspeccion-cabecera">
          <span
            className="jugador-inspeccion-avatar"
            aria-hidden="true"
          >
            {jugador.nombre.slice(0, 1)}
          </span>

          <div>
            <span className="jugador-inspeccion-etiqueta">
              Jugador
            </span>
            <h2 id={tituloId}>{jugador.nombre}</h2>
          </div>
        </header>

        {/* Solo mostramos el rol cuando ya es público. */}
        {(jugador.rolPublico || actuales === 0 || escudoActivo) && (
          <div className="jugador-inspeccion-estados">
            {jugador.rolPublico && (
              <span>Rol: {jugador.rolPublico}</span>
            )}

            {actuales === 0 && <span>Eliminado</span>}

            {escudoActivo && <span>Escudo activo</span>}
          </div>
        )}

        <div className="jugador-inspeccion-estadisticas">
          <section aria-label="Vidas del jugador">
            <h3>Vidas</h3>

            <div className="jugador-inspeccion-valor">
              <span
                className="jugador-inspeccion-corazones"
                aria-hidden="true"
              >
                {Array.from(
                  { length: maximo },
                  (_, indice) => (
                    <CorazonInspeccion
                      key={indice}
                      lleno={indice < actuales}
                    />
                  )
                )}
              </span>

              <strong
                aria-label={`${actuales} de ${maximo} vidas`}
              >
                {actuales} de {maximo}
              </strong>
            </div>
          </section>

          <section aria-label="Cantidad de cartas en mano">
            <h3>Cartas en mano</h3>

            <div className="jugador-inspeccion-valor">
              <span
                className="jugador-inspeccion-reversos"
                aria-hidden="true"
              >
                {Array.from(
                  { length: Math.min(cantidadCartas, 5) },
                  (_, indice) => (
                    <span
                      key={indice}
                      style={{
                        transform:
                          `rotate(${(indice - 2) * 5}deg)`,
                      }}
                    >
                      ❄
                    </span>
                  )
                )}
              </span>

              <strong
                aria-label={`${cantidadCartas} cartas en mano`}
              >
                {cantidadCartas}
              </strong>
            </div>
          </section>
        </div>

        <div className="jugador-inspeccion-detalles">
          <section tabIndex={0} aria-label="Habilidad del jugador">
            <h3>Habilidad</h3>
            <h4>{habilidad?.nombre ?? "Sin información"}</h4>

            <div className="jugador-inspeccion-recurso">
              <div className="jugador-inspeccion-ilustracion">
                <IlustracionPublica
                  key={habilidad?.id ?? habilidad?.nombre}
                  habilidad={habilidad}
                />
              </div>

              {habilidad?.tipo && (
                <span className="jugador-inspeccion-insignia">
                  {habilidad.tipo === "ACTIVA"
                    ? "Activa"
                    : "Pasiva"}
                </span>
              )}
            </div>

            <p>
            {habilidad?.descripcion
                ?? "La información de esta habilidad todavía no está disponible."}
            </p>
          </section>

          <section tabIndex={0} aria-label="Equipo del jugador">
            <h3>Equipo</h3>
            <h4>{equipo?.nombre ?? "Sin equipo"}</h4>

            <div className="jugador-inspeccion-recurso">
              <div className="jugador-inspeccion-ilustracion">
                <MiniaturaEquipo carta={equipo} />
              </div>

              <span className="jugador-inspeccion-insignia">
                {equipo ? "Equipado" : "Sin equipo"}
              </span>
            </div>

            <p>
            {equipo?.descripcion
                ?? "Este jugador no tiene un equipo activo."}
            </p>
          </section>
        </div>
      </section>
    </div>,
    destino
  );
}