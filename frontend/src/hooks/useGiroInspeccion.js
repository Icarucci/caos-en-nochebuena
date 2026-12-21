import { useEffect, useRef, useState } from "react";

const limitar = (valor, minimo, maximo) =>
  Math.max(minimo, Math.min(maximo, valor));

// Giro temporal reutilizable para inspeccionar objetos.
export default function useGiroInspeccion(activa) {
  const giro = useRef({ x: 0, y: 0 });
  const gesto = useRef(null);
  const [girando, setGirando] = useState(false);

  useEffect(() => {
    if (!activa) return;

    function mover(evento) {
      const actual = gesto.current;

      if (!actual || evento.pointerId !== actual.id) return;

      // Conservamos la sensibilidad con el tablero escalado.
      giro.current = {
        x: limitar(
          -(evento.clientY - actual.y) / actual.alto,
          -0.35,
          0.35
        ),
        y: limitar(
          (evento.clientX - actual.x) / actual.alto,
          -0.55,
          0.55
        ),
      };
    }

    function soltar(evento) {
      const actual = gesto.current;

      if (
        evento?.pointerId != null &&
        evento.pointerId !== actual?.id
      ) {
        return;
      }

      gesto.current = null;
      setGirando(false);
      giro.current = { x: 0, y: 0 };

      if (actual?.capturador.hasPointerCapture(actual.id)) {
        actual.capturador.releasePointerCapture(actual.id);
      }
    }

    // También restauramos la carta al soltar fuera
    // o cambiar de ventana.
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
    window.addEventListener("lostpointercapture", soltar);
    window.addEventListener("blur", soltar);

    return () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar);
      window.removeEventListener("lostpointercapture", soltar);
      window.removeEventListener("blur", soltar);
      soltar();
    };
  }, [activa]);

  function iniciarGiro(evento) {
    if (!activa || evento.button !== 0 || gesto.current) return;

    evento.stopPropagation();
    setGirando(true);

    const limites =
      evento.nativeEvent.target.getBoundingClientRect();

    gesto.current = {
      id: evento.pointerId,
      x: evento.clientX,
      y: evento.clientY,
      alto: Math.max(1, limites.height * 0.78),
      capturador: evento.target,
    };

    // Seguimos recibiendo el gesto aunque salga de la carta.
    evento.target.setPointerCapture(evento.pointerId);
  }

  return { giro, iniciarGiro, girando };
}