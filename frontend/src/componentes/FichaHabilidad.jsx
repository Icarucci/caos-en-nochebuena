import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import "../estilos/Habilidad.css";

// Compartimos la ilustración entre la miniatura y la ventana.
function ImagenHabilidad({ habilidad }) {
  const [fallida, setFallida] = useState(false);

  return (
    <span className="habilidad-ilustracion" aria-hidden="true">
      {habilidad.imagen && !fallida ? (
        <img
          src={habilidad.imagen}
          alt=""
          draggable={false}
          onError={() => setFallida(true)}
        />
      ) : (
        <span className="habilidad-simbolo-alternativo">
          {habilidad.simbolo ?? "✦"}
        </span>
      )}
    </span>
  );
}

// Una habilidad puede ser activa sin estar disponible para usar.
function EstadoHabilidad({
  habilidad,
  puedeUsarse,
  alUsar,
  alConsultar,
}) {
  const esActiva = habilidad.tipo === "ACTIVA";

  if (
    esActiva &&
    puedeUsarse &&
    typeof alUsar === "function"
  ) {
    return (
      <button
        className="habilidad-accion"
        type="button"
        onClick={alUsar}
      >
        <span aria-hidden="true">✦</span>
        Usar habilidad
        <span aria-hidden="true">✦</span>
      </button>
    );
  }

  const texto = esActiva ? "Activa" : "Pasiva";

  // En la miniatura también podemos tocar el estado
  // para abrir la explicación.
  return alConsultar ? (
    <button
      className="habilidad-estado"
      type="button"
      onClick={alConsultar}
    >
      {texto}
    </button>
  ) : (
    <span className="habilidad-estado">{texto}</span>
  );
}

function VentanaHabilidad({
  habilidad,
  puedeUsarse,
  alUsar,
  alCerrar,
}) {
  const ventana = useRef(null);
  const cerrar = useRef(null);
  const tituloId = useId();
  const descripcionId = useId();

  useEffect(() => {
    // Recordamos el elemento que abrió la ventana.
    const anterior = document.activeElement;

    cerrar.current?.focus();

    function manejarTecla(evento) {
      if (evento.key === "Escape") {
        evento.preventDefault();
        alCerrar();
      } else if (evento.key === "Tab") {
        // Mientras está abierta, el teclado navega
        // únicamente por los botones de esta ventana.
        const botones = [
          ...ventana.current.querySelectorAll(
            "button:not(:disabled)"
          ),
        ];

        const primero = botones[0];
        const ultimo = botones.at(-1);

        if (
          evento.shiftKey &&
          document.activeElement === primero
        ) {
          evento.preventDefault();
          ultimo?.focus();
        } else if (
          !evento.shiftKey &&
          document.activeElement === ultimo
        ) {
          evento.preventDefault();
          primero?.focus();
        }
      }
    }

    document.addEventListener("keydown", manejarTecla);

    return () => {
      document.removeEventListener("keydown", manejarTecla);

      // Al cerrar, devolvemos el foco al elemento anterior.
      if (anterior?.isConnected) {
        anterior.focus();
      }
    };
  }, [alCerrar]);

  // El portal coloca la ventana sobre el tablero completo,
  // sin quedar limitada por las dimensiones del panel izquierdo.
  return createPortal(
    <div
      className="habilidad-fondo"
      onPointerDown={(evento) => {
        evento.stopPropagation();

        // Solo cerramos si tocamos el fondo, no el contenido.
        if (evento.target === evento.currentTarget) {
          evento.preventDefault();
          alCerrar();
        }
      }}
    >
      <section
        ref={ventana}
        className="habilidad-ventana"
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        aria-describedby={descripcionId}
      >
        <button
          ref={cerrar}
          className="cerrar-carta cerrar-habilidad"
          type="button"
          aria-label={`Cerrar habilidad ${habilidad.nombre}`}
          onClick={alCerrar}
        >
          ×
        </button>

        <h2 id={tituloId}>{habilidad.nombre}</h2>

        <div
          className="habilidad-separador"
          aria-hidden="true"
        >
          ✦
        </div>

        <ImagenHabilidad
          key={habilidad.imagen}
          habilidad={habilidad}
        />

        <p
          id={descripcionId}
          className="habilidad-descripcion"
        >
          {habilidad.descripcion}
        </p>

        <EstadoHabilidad
          habilidad={habilidad}
          puedeUsarse={puedeUsarse}
          alUsar={alUsar}
        />
      </section>
    </div>,
    document.querySelector(".pantalla-juego")
  );
}

export default function FichaHabilidad({
  habilidad,
  puedeUsarse = false,
  alUsar,
  alAbrir,
}) {
  const [abierta, setAbierta] = useState(false);

  const cerrarVentana = useCallback(() => {
    setAbierta(false);
  }, []);

  const habilitada =
    habilidad.tipo === "ACTIVA" &&
    puedeUsarse &&
    typeof alUsar === "function";

  function abrir() {
    alAbrir?.();
    setAbierta(true);
  }

  function usar() {
    if (!habilitada) {
      return;
    }

    alUsar();
    setAbierta(false);
  }

  return (
    <section
      className={`ficha-habilidad${
        habilitada ? " ficha-habilidad--disponible" : ""
      }`}
      onClick={(evento) => {
        // También permitimos abrirla al tocar su borde.
        if (evento.target === evento.currentTarget) {
          abrir();
        }
      }}
    >
      <div
        className="habilidad-contenido"
        onClick={(evento) => {
          // Los espacios entre elementos también abren la explicación.
          // Cada botón conserva su propia acción.
          if (!evento.target.closest("button")) {
            abrir();
          }
        }}
      >
        <button
        className="habilidad-consultar"
        type="button"
        onClick={abrir}
        aria-label={`Ver habilidad ${habilidad.nombre}`}
        aria-haspopup="dialog"
        aria-expanded={abierta}
        >
        <strong>{habilidad.nombre}</strong>

        <ImagenHabilidad
            key={habilidad.imagen}
            habilidad={habilidad}
        />
        </button>

        <EstadoHabilidad
          habilidad={habilidad}
          puedeUsarse={habilitada}
          alUsar={usar}
          alConsultar={abrir}
        />
      </div>

      {abierta && (
        <VentanaHabilidad
          habilidad={habilidad}
          puedeUsarse={habilitada}
          alUsar={usar}
          alCerrar={cerrarVentana}
        />
      )}
    </section>
  );
}