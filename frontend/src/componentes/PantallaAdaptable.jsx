import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import "../estilos/PantallaAdaptable.css";
import AvisoOrientacion from "./AvisoOrientacion";
import { esTelefonoMovil } from "../utilidades/dispositivo";

function suscribirOrientacion(avisar) {
  const orientacion = window.matchMedia("(orientation: portrait)");
  orientacion.addEventListener("change", avisar);
  return () => orientacion.removeEventListener("change", avisar);
}

function leerVertical() {
  return window.matchMedia("(orientation: portrait)").matches;
}

// Toda la composición utiliza estas coordenadas.
// Solo cambia su escala exterior.
export default function PantallaAdaptable({
  children,
  ancho = 1600,
  alto = 900,
}) {
  const ventana = useRef(null);
  const [escala, setEscala] = useState(0);
  const [esTelefono] = useState(() => esTelefonoMovil(
    navigator.userAgent, navigator.userAgentData?.mobile
  ));
  const vertical = useSyncExternalStore(suscribirOrientacion, leerVertical);
  const pedirGiro = esTelefono && vertical;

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
        inert={pedirGiro}
        aria-hidden={pedirGiro ? true : undefined}
        style={{
          width: ancho,
          height: alto,
          transform: `translate(-50%, -50%) scale(${escala})`,
        }}
      >
        {children}
      </div>
      {pedirGiro && <AvisoOrientacion />}
    </div>
  );
}