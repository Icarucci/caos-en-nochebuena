import Vidas from "./Vidas";
import EfectoDefensa from "./EfectoDefensa";
import EscudoHabilidad from "./EscudoHabilidad";

export default function FilaJugadores({
  jugadores,
  jugadorActivo,
  seleccionando = false,
  objetivos = [],
  confirmando = false,
  objetivoConfirmando = null,
  jugadorDefendiendo = null,
  objetivoAtaque = null,
  alElegirObjetivo,
  efectosDefensa = {},
  alFinalizarDefensa,
  escudos = {},
  accionObjetivo = "Atacar a",
  alInspeccionar,
  jugadorInspeccionado = null,
}) {
  return (
    <section
      className={`fila-jugadores${
        seleccionando ? " fila-jugadores--seleccionando" : ""
      }`}
      aria-label="Jugadores"
      aria-busy={confirmando}
      style={{
        gridTemplateColumns:
          `repeat(${jugadores.length}, minmax(0, 1fr))`,
      }}
    >
      {jugadores.map((jugador) => {
        const esObjetivo = objetivos.includes(jugador.id);

        const clases = [
          "panel-jugador",
          jugador.id === jugadorActivo
            && "panel-jugador--activo",
          esObjetivo
            && "panel-jugador--objetivo",
          jugador.id === jugadorDefendiendo
            && "panel-jugador--defendiendo",
          jugador.id === objetivoConfirmando
            && "panel-jugador--confirmando",
          jugador.id === objetivoAtaque
            && "panel-jugador--objetivo-elegido",
          jugador.id === jugadorInspeccionado
            && "panel-jugador--inspeccionado",
        ].filter(Boolean).join(" ");

        return (
          <article
            key={jugador.id}
            id={`panel-jugador-${jugador.id}`}
            className={clases}
          >
            {/* Durante una selección, el clic confirma el objetivo.
                Los jugadores eliminados no se pueden seleccionar. */}
            {seleccionando && esObjetivo && jugador.vidas > 0 && (
              <button
                className="elegir-objetivo-jugador"
                type="button"
                disabled={confirmando}
                aria-label={`${accionObjetivo} ${jugador.nombre}`}
                onClick={() =>
                  alElegirObjetivo?.(jugador.id)
                }
              />
            )}

            {/* Fuera de una selección, el clic abre la ficha.
                También podemos inspeccionar jugadores eliminados. */}
            {!seleccionando && alInspeccionar && (
              <button
                className="inspeccionar-jugador"
                type="button"
                aria-label={`Ver jugador ${jugador.nombre}`}
                aria-haspopup="dialog"
                aria-expanded={
                  jugador.id === jugadorInspeccionado
                }
                onClick={() =>
                  alInspeccionar(jugador.id)
                }
              />
            )}

            <EfectoDefensa
              evento={efectosDefensa[jugador.id]}
              alFinalizar={(id) =>
                alFinalizarDefensa?.(jugador.id, id)
              }
            />

            <EscudoHabilidad
              activo={Boolean(escudos[jugador.id])}
            />

            <span
              className="avatar-jugador"
              aria-hidden="true"
            >
              {jugador.nombre.slice(0, 1)}
            </span>

            <strong className="nombre-jugador">
              {jugador.nombre}
            </strong>

            <span className="vidas-jugador">
              <Vidas cantidad={jugador.vidas} />
            </span>

            {/* El rol revelado conserva el espacio de los datos
                para mantener estable el tamaño de la ficha. */}
            <div className="datos-jugador">
              <span className="cartas-jugador">
                {jugador.cartas} cartas
              </span>

              <span
                className="equipo-jugador"
                title={jugador.equipo ?? "Sin equipo"}
              >
                {jugador.equipo ?? "Sin equipo"}
              </span>

              <span className="rol-revelado">
                <small>Rol</small>
                <strong>
                  {jugador.rolPublico ?? "Revelando…"}
                </strong>
              </span>
            </div>

            {/* Distintivo del rol público mientras sigue vivo. */}
            {jugador.rolPublico && jugador.vidas > 0 && (
              <span className="rol-publico">
                {jugador.rolPublico}
              </span>
            )}
          </article>
        );
      })}
    </section>
  );
}