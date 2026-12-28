import { useEffect, useLayoutEffect, useRef } from "react";
import "../estilos/Objetivos.css";

// Obtenemos el centro del retrato en coordenadas del tablero.
// Así la trayectoria respeta el escalado de toda la interfaz.
function puntoDelJugador(jugadorId, tablero) {
  const elemento = jugadorId === "ignacio"
    ? document.querySelector(".panel-propio .retrato-propio")
    : document.querySelector(
        `#panel-jugador-${CSS.escape(jugadorId)} .avatar-jugador`
      );

  if (!elemento) return null;

  const rect = elemento.getBoundingClientRect();
  const limites = tablero.getBoundingClientRect();

  if (!limites.width || !limites.height) return null;

  return {
    x:
      (rect.left + rect.width / 2 - limites.left)
      * tablero.offsetWidth / limites.width,
    y:
      (rect.top + rect.height / 2 - limites.top)
      * tablero.offsetHeight / limites.height,
  };
}

// Calculamos un punto de una curva para dar un pequeño arco al vuelo.
function puntoCurva(inicio, control, fin, avance) {
  const restante = 1 - avance;

  return {
    x:
      restante ** 2 * inicio.x
      + 2 * restante * avance * control.x
      + avance ** 2 * fin.x,
    y:
      restante ** 2 * inicio.y
      + 2 * restante * avance * control.y
      + avance ** 2 * fin.y,
  };
}

// Este componente solo presenta el vuelo.
// La resolución del daño y de las respuestas queda en el contenedor de la partida.
export default function BolaDeNieveEnVuelo({
  animacion,
  alFinalizar,
}) {
  const capa = useRef(null);
  const bola = useRef(null);
  const estela = useRef(null);
  const finalizar = useRef(alFinalizar);

  // Actualizamos la función sin reiniciar una animación en curso.
  useLayoutEffect(() => {
    finalizar.current = alFinalizar;
  }, [alFinalizar]);

  useEffect(() => {
    if (!animacion) return;

    const tablero = capa.current.closest(".pantalla-juego");
    const reducirMovimiento = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let fotograma;
    let inicioTiempo;

    function dibujar(tiempo) {
      // Recalculamos los extremos para soportar cambios de ventana.
      const inicio = puntoDelJugador(animacion.origenId, tablero);
      const fin = puntoDelJugador(animacion.destinoId, tablero);

      // Omitir el efecto visual no debe bloquear la resolución del ataque.
      if (!inicio || !fin || reducirMovimiento) {
        finalizar.current(animacion.id);
        return;
      }

      inicioTiempo ??= tiempo;

      const avance = Math.min(1, (tiempo - inicioTiempo) / 800);
      const control = {
        x: (inicio.x + fin.x) / 2,
        y: Math.min(inicio.y, fin.y) - 70,
      };

      const punto = puntoCurva(inicio, control, fin, avance);

      bola.current.style.transform =
        `translate(${punto.x}px, ${punto.y}px)`;
      bola.current.style.opacity = "1";

      // Los puntos de la estela siguen posiciones anteriores del vuelo.
      [...estela.current.children].forEach((particula, indice) => {
        const retraso = (indice + 1) * 0.025;
        const anterior = Math.max(0, avance - retraso);
        const posicion = puntoCurva(
          inicio,
          control,
          fin,
          anterior
        );

        particula.setAttribute("cx", posicion.x);
        particula.setAttribute("cy", posicion.y);
        particula.setAttribute(
          "opacity",
          avance > retraso ? (1 - indice / 9) * 0.7 : 0
        );
      });

      if (avance === 1) {
        finalizar.current(animacion.id);
      } else {
        fotograma = requestAnimationFrame(dibujar);
      }
    }

    fotograma = requestAnimationFrame(dibujar);

    // Cancelamos el dibujo si se reinicia la escena o cambia el vuelo.
    return () => cancelAnimationFrame(fotograma);
  }, [animacion]);

  if (!animacion) return null;

  return (
    <div
      ref={capa}
      className="capa-bola-nieve"
      data-origen={animacion.origenId}
      data-destino={animacion.destinoId}
      data-vuelo-id={animacion.id}
      aria-hidden="true"
    >
      <svg
        ref={estela}
        viewBox="0 0 1600 900"
        preserveAspectRatio="none"
      >
        {Array.from({ length: 8 }, (_, indice) => (
          <circle
            key={indice}
            r={3.5 - indice * 0.3}
            fill="#d4f5ff"
            opacity="0"
          />
        ))}
      </svg>

      <span ref={bola} className="bola-nieve-animada" />
    </div>
  );
}