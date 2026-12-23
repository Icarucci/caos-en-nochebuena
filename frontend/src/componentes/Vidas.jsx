import { useEffect, useId, useState } from "react";
import "../estilos/Vidas.css";

// Cada corazón es un dibujo independiente.
// Esto permite animarlo sin desplazar a los demás.
function Corazon() {
  const gradiente = useId();

  return (
    <svg
      className="vida-dibujo"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id={gradiente}
          x1="0"
          y1="0"
          x2="0.7"
          y2="1"
        >
          <stop offset="0%" stopColor="#ff8792" />
          <stop offset="48%" stopColor="#f44757" />
          <stop offset="100%" stopColor="#b91f37" />
        </linearGradient>
      </defs>

      <path
        fill={`url(#${gradiente})`}
        stroke="#ffb5b7"
        strokeWidth="0.55"
        d="
          M12 21
          C10.3 19.5 2 13.3 2 7.7
          C2 4.5 4.3 2.5 7.1 2.5
          C9.1 2.5 10.9 3.6 12 5.3
          C13.1 3.6 14.9 2.5 16.9 2.5
          C19.7 2.5 22 4.5 22 7.7
          C22 13.3 13.7 19.5 12 21Z
        "
      />

      <path
        d="M5 7.9c0-1.9 1.6-3.1 3.2-2.7"
        fill="none"
        stroke="#ffe5e2"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

// Direcciones hacia las que salen los fragmentos del estallido.
const PARTICULAS = [
  ["0em", "-1.1em", "0deg"],
  ["0.85em", "-0.8em", "45deg"],
  ["1.1em", "0em", "90deg"],
  ["0.8em", "0.85em", "135deg"],
  ["0em", "1.1em", "180deg"],
  ["-0.8em", "0.8em", "225deg"],
  ["-1.1em", "0em", "270deg"],
  ["-0.85em", "-0.8em", "315deg"],
];

export default function Vidas({
  cantidad,
  maximo = 3,
  textoEliminado = "Eliminado",
  anunciar = false,
}) {
  const actuales = Number.isFinite(cantidad)
    ? Math.max(0, Math.floor(cantidad))
    : 0;

  const [estado, setEstado] = useState(() => ({
    cantidad: actuales,
    maximo: Math.max(maximo, actuales),
    perdidas: [],
    secuencia: 0,
  }));

  // Comparamos con la cantidad anterior para detectar las pérdidas.
  // Al montar el componente no reproducimos daños anteriores.
  if (
    estado.cantidad !== actuales ||
    maximo > estado.maximo
  ) {
    const secuencia = estado.secuencia + 1;

    const nuevas =
      actuales < estado.cantidad
        ? Array.from(
            { length: estado.cantidad - actuales },
            (_, indice) => ({
              id: `${secuencia}-${actuales + indice}`,
              indice: actuales + indice,
            })
          )
        : [];

    // La condición evita repetir esta actualización.
    // React vuelve a renderizar antes de mostrar el cambio.
    setEstado({
      cantidad: actuales,
      maximo: Math.max(estado.maximo, maximo, actuales),
      perdidas:
        actuales > estado.cantidad
          ? []
          : [...estado.perdidas, ...nuevas],
      secuencia,
    });
  }

  useEffect(() => {
    if (!estado.perdidas.length) {
      return;
    }

    // Respaldo si el navegador no informa el final de la animación.
    const demora = matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
      ? 0
      : 950;

    const temporizador = setTimeout(() => {
      setEstado((anterior) =>
        anterior.perdidas.length
          ? { ...anterior, perdidas: [] }
          : anterior
      );
    }, demora);

    return () => clearTimeout(temporizador);
  }, [estado.perdidas]);

  function terminar(id) {
    setEstado((anterior) => ({
      ...anterior,
      perdidas: anterior.perdidas.filter(
        (perdida) => perdida.id !== id
      ),
    }));
  }

  // El cartel espera a que termine el último estallido.
  const eliminado =
    actuales === 0 && estado.perdidas.length === 0;

  return (
    <span
      className="indicador-vidas"
      style={{
        "--cantidad-huecos": Math.max(1, estado.maximo),
      }}
      role={anunciar ? "status" : "img"}
      aria-label={
        actuales > 0
          ? `${actuales} vidas`
          : "Sin vidas. Eliminado"
      }
      data-eliminado={eliminado ? "true" : "false"}
    >
      {/* Corazones que todavía conservamos. */}
      {Array.from({ length: actuales }, (_, indice) => (
        <span
          className="vida-corazon"
          key={indice}
          style={{ "--indice-vida": indice }}
          aria-hidden="true"
        >
          <Corazon />
        </span>
      ))}

      {/* Conservamos temporalmente el corazón perdido para animarlo. */}
      {estado.perdidas.map((perdida) => (
        <span
          className="vida-perdida"
          key={perdida.id}
          style={{ "--indice-vida": perdida.indice }}
          aria-hidden="true"
          onAnimationEnd={(evento) => {
            // Ignoramos los eventos de sus partículas y del SVG.
            if (
              evento.target === evento.currentTarget &&
              evento.animationName === "vida-finalizar"
            ) {
              terminar(perdida.id);
            }
          }}
        >
          <Corazon />

          {PARTICULAS.map(([x, y, giro], indice) => (
            <span
              key={indice}
              className="vida-particula"
              style={{
                "--particula-x": x,
                "--particula-y": y,
                "--particula-giro": giro,
              }}
            />
          ))}
        </span>
      ))}

      {eliminado && (
        <span className="estado-eliminado">
          {textoEliminado}
        </span>
      )}
    </span>
  );
}