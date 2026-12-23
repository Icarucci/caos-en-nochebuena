import { useEffect, useLayoutEffect, useRef } from "react";
import "../estilos/EfectoDefensa.css";

// Presenta una defensa aceptada sin modificar las reglas del combate.
export default function EfectoDefensa({
  evento,
  alFinalizar,
}) {
  const finalizar = useRef(alFinalizar);
  const id = evento?.id;

  // Actualizamos la función sin reiniciar la animación.
  useLayoutEffect(() => {
    finalizar.current = alFinalizar;
  }, [alFinalizar]);

  useEffect(() => {
    if (!id) return;

    const reducido = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    // Respaldo por si el navegador interrumpe la animación.
    const temporizador = setTimeout(() => {
      finalizar.current?.(id);
    }, reducido ? 220 : 900);

    return () => clearTimeout(temporizador);
  }, [id]);

  if (!evento) return null;

  return (
    <span
      key={id}
      className="efecto-defensa"
      aria-hidden="true"
      data-defensa={evento.tipo}
      onAnimationEnd={(eventoAnimacion) => {
        // Solo la animación del contenedor termina todo el efecto.
        if (
          eventoAnimacion.target
          === eventoAnimacion.currentTarget
        ) {
          finalizar.current?.(id);
        }
      }}
    >
      <svg
        className="efecto-defensa-escudo"
        viewBox="0 0 100 116"
        fill="none"
        focusable="false"
      >
        {/* Silueta exterior del escudo. */}
        <path
          d="M50 5 92 21v31c0 27-17 46-42 59C25 98 8 79 8 52V21L50 5Z"
          fill="#dafaff"
          fillOpacity="0.88"
          stroke="#f5ffff"
          strokeWidth="4"
          strokeLinejoin="round"
        />

        {/* Interior celeste translúcido. */}
        <path
          d="m50 15 32 12v25c0 21-12 37-32 48-20-11-32-27-32-48V27l32-12Z"
          fill="#248da9"
          fillOpacity="0.5"
          stroke="#8aefff"
          strokeWidth="2"
        />

        {/* El símbolo distingue el bloqueo de la devolución. */}
        {evento.tipo === "DEVOLVER" ? (
          <g
            stroke="#fff"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* Flecha curva de regreso al atacante. */}
            <path d="M70 65C75 43 45 29 32 48" />
            <path d="M31 36v13h13" />
          </g>
        ) : (
          <g
            stroke="#fff"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* Tres ejes y sus ramificaciones forman el copo. */}
            <path d="M50 35v44M31 46l38 22M31 68l38-22" />
            <path d="m44 38 6 4 6-4M44 76l6-4 6 4" />
            <path d="m38 42.5-1 7-6 3.5M62 71.5l1-7 6-3.5" />
            <path d="m31 61 6 3.5 1 7M69 53l-6-3.5-1-7" />
          </g>
        )}
      </svg>
    </span>
  );
}