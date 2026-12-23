import { useLayoutEffect, useRef } from "react";
import FichaHabilidad from "./FichaHabilidad";

// Agrupa los datos propios, la habilidad y el equipo activo.
export default function PanelJugadorPropio({
  jugador,
  habilidad,
  equipo = null,
  equipoEnMovimiento = false,
  arrastrandoEquipo = false,
  alInspeccionarEquipo,
  puedeUsarHabilidad = false,
  alUsarHabilidad,
  alAbrirHabilidad,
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

      // Las medidas locales mantienen alineado el espacio
      // de equipo aunque cambie la escala del tablero.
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
            role="status"
            aria-label={
              jugador.vidas > 0
                ? `${jugador.vidas} vidas`
                : "Sin vidas. Fuiste eliminado"
            }
          >
            {jugador.vidas > 0 ? (
              "♥".repeat(jugador.vidas)
            ) : (
              <span className="estado-eliminado">
                Fuiste eliminado
              </span>
            )}
          </p>

          <span className="rol-propio">
            Tu rol: {jugador.rol}
          </span>
        </div>
      </div>

      <div className="recursos-propios">
        {/* La ficha decide qué mostrar según el tipo
            de habilidad y su disponibilidad actual. */}
        <FichaHabilidad
          habilidad={habilidad}
          puedeUsarse={puedeUsarHabilidad}
          alUsar={alUsarHabilidad}
          alAbrir={alAbrirHabilidad}
        />

        {/* Conservamos el espacio y las medidas del equipo. */}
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