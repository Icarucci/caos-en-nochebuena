import { useLayoutEffect, useRef } from "react";

export default function PanelJugadorPropio({
  jugador,
  habilidad,
  equipo = null,
  equipoEnMovimiento = false,
  arrastrandoEquipo = false,
  alInspeccionarEquipo,
}) {
  const panel = useRef(null);
  const hueco = useRef(null);

  useLayoutEffect(() => {
    function medirHueco() {
      const contenedor = panel.current;
      const espacio = hueco.current;

      if (!contenedor || !espacio) {
        return;
      }

      // Las medidas locales se mantienen aunque escale el tablero.
      contenedor.style.setProperty(
        "--hueco-x",
        `${espacio.offsetLeft}px`
      );

      contenedor.style.setProperty(
        "--hueco-y",
        `${espacio.offsetTop}px`
      );

      contenedor.style.setProperty(
        "--hueco-ancho",
        `${espacio.offsetWidth}px`
      );

      contenedor.style.setProperty(
        "--hueco-alto",
        `${espacio.offsetHeight}px`
      );
    }

    const observador = new ResizeObserver(medirHueco);

    observador.observe(panel.current);
    observador.observe(hueco.current);

    window.addEventListener("resize", medirHueco);
    medirHueco();

    return () => {
      observador.disconnect();
      window.removeEventListener("resize", medirHueco);
    };
  }, []);

  return (
    <aside
      ref={panel}
      className="panel-propio panel-mesa"
      aria-label="Tu rol, habilidad y equipo"
    >
      <div className="ficha-propia">
        <span className="retrato-propio" aria-hidden="true">
          {jugador.nombre.slice(0, 1)}
        </span>

        <div>
          <h2>{jugador.nombre}</h2>

          <p
            className="vidas-propias"
            aria-label={`${jugador.vidas} vidas`}
          >
            {"♥".repeat(jugador.vidas)}
          </p>

          <span className="rol-propio">
            Tu rol: {jugador.rol}
          </span>
        </div>
      </div>

      <div className="recursos-propios">
        <details className="ficha-habilidad">
          <summary>
            <span aria-hidden="true">↗</span>
            {habilidad.nombre}
          </summary>

          <p>{habilidad.descripcion}</p>
        </details>

        <div className="ficha-equipo">
          <span>Equipo</span>

          <button
            ref={hueco}
            id="hueco-equipo-ignacio"
            type="button"
            className={`hueco-equipo${
              arrastrandoEquipo
                ? " hueco-equipo--disponible"
                : ""
            }`}
            aria-label={
              equipo
                ? `Inspeccionar equipo: ${equipo.nombre}`
                : "Espacio de equipo vacío"
            }
            aria-disabled={!equipo || equipoEnMovimiento}
            onClick={() => {
              if (equipo && !equipoEnMovimiento) {
                alInspeccionarEquipo?.(equipo.id);
              }
            }}
          >
            {!equipo && !equipoEnMovimiento && (
              <span>
                Arrastrá un
                <br />
                equipo aquí
              </span>
            )}
          </button>

          <strong>
            {equipo?.nombre ??
              (equipoEnMovimiento
                ? "En movimiento…"
                : "Sin equipo")}
          </strong>
        </div>
      </div>
    </aside>
  );
}