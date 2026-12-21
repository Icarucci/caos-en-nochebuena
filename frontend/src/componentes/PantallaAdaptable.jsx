import { useEffect, useRef, useState } from "react";

// Toda la composición utiliza estas coordenadas.
// Solo cambia su escala exterior.
export default function PantallaAdaptable({
  children,
  ancho = 1600,
  alto = 900,
}) {
  const ventana = useRef(null);
  const [escala, setEscala] = useState(0);

  useEffect(() => {
    const observador = new ResizeObserver(([entrada]) => {
      const { width, height } = entrada.contentRect;

      // Conservamos la proporción y mostramos el tablero completo.
      setEscala(Math.min(width / ancho, height / alto));
    });

    observador.observe(ventana.current);

    return () => observador.disconnect();
  }, [ancho, alto]);

  return (
    <div className="ventana-juego" ref={ventana}>
      <div
        className="lienzo-adaptable"
        style={{
          width: ancho,
          height: alto,
          transform: `translate(-50%, -50%) scale(${escala})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}