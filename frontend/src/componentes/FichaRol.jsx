import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { obtenerRolPropio } from "../datos/roles";
import "../estilos/Rol.css";

// Decoración compartida por las esquinas y los títulos.
// Ramita de muérdago con hojas ovaladas y bayas blancas.
// Adorno del render: hojas dentadas y bayas rojas.
function Acebo({ className = "" }) {
  const id = useId();

  return (
    <svg
      className={`rol-acebo ${className}`}
      viewBox="0 0 80 80"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id={`${id}-hoja`}
          x1="0"
          y1="0"
          x2="1"
          y2="1"
        >
          <stop stopColor="#c3c66c" />
          <stop offset="0.35" stopColor="#72933b" />
          <stop offset="0.7" stopColor="#3e6a29" />
          <stop offset="1" stopColor="#203e1c" />
        </linearGradient>

        <radialGradient
          id={`${id}-baya`}
          cx="30%"
          cy="25%"
          r="75%"
        >
          <stop stopColor="#ff9b76" />
          <stop offset="0.3" stopColor="#ec4b37" />
          <stop offset="0.7" stopColor="#bd2027" />
          <stop offset="1" stopColor="#731322" />
        </radialGradient>
      </defs>

      {/* Hojas de contorno dentado y ligeramente curvado. */}
      <g
        fill={`url(#${id}-hoja)`}
        stroke="#a5ab58"
        strokeWidth="0.8"
        strokeLinejoin="round"
      >
        {/* Hoja superior izquierda. */}
        <path
          d="
            M39 43
            Q29 42 25 46
            Q26 36 17 36
            Q21 28 11 25
            Q19 22 14 10
            Q25 17 30 9
            Q30 20 39 18
            Q35 28 44 30
            Q37 35 39 43Z
          "
        />

        {/* Hoja superior derecha. */}
        <path
          d="
            M40 43
            Q41 32 37 28
            Q47 29 48 19
            Q55 24 59 12
            Q62 22 74 18
            Q66 28 73 34
            Q62 33 63 43
            Q53 38 50 49
            Q46 43 40 43Z
          "
        />

        {/* Hoja inferior izquierda. */}
        <path
          d="
            M39 45
            Q34 54 38 60
            Q28 57 26 67
            Q20 62 12 73
            Q14 61 5 58
            Q15 53 11 45
            Q21 48 23 38
            Q29 46 39 45Z
          "
        />
      </g>

      {/* Nervaduras centrales y secundarias. */}
      <g
        fill="none"
        stroke="#c4c37b"
        strokeLinecap="round"
      >
        <path
          d="M40 46 Q29 29 17 14"
          strokeWidth="1.2"
        />
        <path
          d="M40 45 Q55 30 69 22"
          strokeWidth="1.2"
        />
        <path
          d="M40 46 Q24 55 12 67"
          strokeWidth="1.2"
        />

        <g strokeWidth="0.6" opacity="0.7">
          <path d="m29 30-9-2m9 2 3-10" />
          <path d="m34 37-8 1m8-1 5-7" />
          <path d="m52 33 1-9m-1 9 10 1" />
          <path d="m59 28 1-7" />
          <path d="m27 54-8-3m8 3 1 8" />
          <path d="m20 60-7-2" />
        </g>
      </g>

      {/* Bayas agrupadas, con volumen y reflejos. */}
      <g
        fill={`url(#${id}-baya)`}
        stroke="#701820"
        strokeWidth="0.7"
      >
        <circle cx="39" cy="40" r="6.1" />
        <circle cx="46" cy="47" r="6.4" />
        <circle cx="35" cy="51" r="6.2" />
      </g>

      <g fill="#ffe1b3" opacity="0.8">
        <ellipse cx="37" cy="37.8" rx="1.5" ry="1.1" />
        <ellipse cx="44" cy="44.6" rx="1.6" ry="1.2" />
        <ellipse cx="33" cy="48.7" rx="1.5" ry="1.1" />
      </g>
    </svg>
  );
}

function VentanaRol({ rol, alCerrar }) {
  const fondo = useRef(null);
  const cerrar = useRef(null);
  const titulo = useId();
  const descripcion = useId();
  const [imagenFallida, setImagenFallida] = useState(false);

  useEffect(() => {
    const anterior = document.activeElement;

    // La mesa queda fuera de la navegación mientras leemos el rol.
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
        // La cruz es el único control de esta ventana informativa.
        evento.preventDefault();
        cerrar.current?.focus();
      }
    }

    document.addEventListener("keydown", manejarTecla, true);

    return () => {
      document.removeEventListener(
        "keydown",
        manejarTecla,
        true
      );

      hermanos.forEach(({ elemento, inert }) => {
        elemento.inert = inert;
      });

      // Recuperamos el foco en la etiqueta que abrió la ventana.
      if (anterior?.isConnected) {
        anterior.focus();
      }
    };
  }, [alCerrar]);

  const destino = document.querySelector(".pantalla-juego");

  if (!destino) return null;

  return createPortal(
    <div
      ref={fondo}
      className="rol-fondo"
      onClick={(evento) => evento.stopPropagation()}
      onPointerDown={(evento) => {
        evento.stopPropagation();

        // Solo cerramos cuando se toca fuera de la ventana.
        if (evento.target === evento.currentTarget) {
          evento.preventDefault();
          alCerrar();
        }
      }}
    >
      <section
        className="rol-ventana"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titulo}
        aria-describedby={descripcion}
      >
        <Acebo className="rol-acebo-izquierdo" />
        <Acebo className="rol-acebo-derecho" />

        <button
          ref={cerrar}
          className="rol-cerrar"
          type="button"
          aria-label="Cerrar explicación de tu rol"
          onClick={alCerrar}
        >
          ×
        </button>

        <header className="rol-cabecera">
          <span className="rol-etiqueta">Tu rol</span>
          <h2 id={titulo}>{rol.nombre}</h2>
          <div className="rol-bando-fila">
            <svg
                className="rol-bando-adorno"
                viewBox="0 0 60 24"
                aria-hidden="true"
                focusable="false"
            >
                <path
                  d="
                    M5 15
                    C1 15 2 8 7 8
                    C16 7 22 19 32 18
                    C40 18 46 10 43 6
                    C40 2 34 4 36 8
                  "
                />
            </svg>

            <span className="rol-bando">{rol.bando}</span>

            <svg
                className="rol-bando-adorno rol-bando-adorno--derecho"
                viewBox="0 0 60 24"
                aria-hidden="true"
                focusable="false"
            >
                <path
                  d="
                    M5 15
                    C1 15 2 8 7 8
                    C16 7 22 19 32 18
                    C40 18 46 10 43 6
                    C40 2 34 4 36 8
                  "
                />
            </svg>
          </div>
        </header>

        <div className="rol-contenido">
          <div className="rol-retrato">
            {rol.imagen && !imagenFallida ? (
              <img
                src={rol.imagen}
                alt={`Ilustración de ${rol.nombre}`}
                draggable={false}
                onError={() => setImagenFallida(true)}
              />
            ) : (
              <span aria-hidden="true">{rol.simbolo}</span>
            )}
          </div>

          <div
            className="rol-explicacion"
            id={descripcion}
          >
            <section>
              <h3>
                <Acebo />
                Tu objetivo
              </h3>
              <p>{rol.objetivo}</p>
            </section>

            <section>
              <h3>
                <Acebo />
                ¿Cómo ganás?
              </h3>
              <p>{rol.victoria}</p>
            </section>
          </div>
        </div>

        <footer className="rol-aviso">
          <svg
            viewBox="0 0 32 36"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M8 15V10a8 8 0 0 1 16 0v5"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
            />
            <rect
              x="3"
              y="14"
              width="26"
              height="20"
              rx="4"
              fill="currentColor"
            />
            <path
              d="M16 20a3 3 0 0 0-1 5v4h2v-4a3 3 0 0 0-1-5"
              fill="#123221"
            />
          </svg>

          <p>{rol.aviso}</p>
        </footer>
      </section>
    </div>,
    destino
  );
}

export default function FichaRol({ rol, alAbrir }) {
  const [abierta, setAbierta] = useState(false);
  const cerrar = useCallback(() => setAbierta(false), []);
  const datos = obtenerRolPropio(rol);

  return (
    <>
      <button
        className="rol-propio rol-consultar"
        type="button"
        aria-label={`Ver tu rol: ${datos.nombre}`}
        aria-haspopup="dialog"
        aria-expanded={abierta}
        onClick={() => {
          alAbrir?.();
          setAbierta(true);
        }}
      >
        Tu rol: {datos.nombre}
      </button>

      {abierta && (
        <VentanaRol
          key={datos.nombre}
          rol={datos}
          alCerrar={cerrar}
        />
      )}
    </>
  );
}