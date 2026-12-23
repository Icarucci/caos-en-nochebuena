import Vidas from "./Vidas";
import EfectoDefensa from "./EfectoDefensa";

export default function FilaJugadores({
  jugadores,
  jugadorActivo,
  seleccionando = false,
  objetivos = [],
  confirmando = false,
  objetivoConfirmando = null,
  objetivoAtaque = null,
  jugadorDefendiendo = null,
  alElegirObjetivo,
  efectosDefensa = {},
  alFinalizarDefensa,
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
        ].filter(Boolean).join(" ");

        return (
          <article
            key={jugador.id}
            id={`panel-jugador-${jugador.id}`}
            className={clases}
          >
            {/* Durante la selección, el panel completo permite atacar.
                Nunca habilitamos jugadores eliminados. */}
            {seleccionando && esObjetivo && jugador.vidas > 0 && (
              <button
                className="elegir-objetivo-jugador"
                type="button"
                disabled={confirmando}
                aria-label={`Atacar a ${jugador.nombre}`}
                onClick={() => alElegirObjetivo?.(jugador.id)}
              />
            )}
            {/* Cada jugador muestra su propia defensa.
            El ID permite identificar qué animación terminó. */}
            <EfectoDefensa
              evento={efectosDefensa[jugador.id]}
              alFinalizar={(id) =>
                alFinalizarDefensa?.(jugador.id, id)
              }
            />

            <span className="avatar-jugador" aria-hidden="true">
              {jugador.nombre.slice(0, 1)}
            </span>

            <strong className="nombre-jugador">
              {jugador.nombre}
            </strong>

            {/* Conservamos la animación de pérdida de vidas. */}
            <span className="vidas-jugador">
              <Vidas cantidad={jugador.vidas} />
            </span>

            {/* El rol revelado ocupa el mismo espacio que los datos,
                sin alterar la posición del resto del panel. */}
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

              {/* Solo mostramos el rol público del jugador. */}
              <span className="rol-revelado">
                <small>Rol</small>
                <strong>
                  {jugador.rolPublico ?? "Revelando…"}
                </strong>
              </span>
            </div>

            {/* Papá Noel conserva su distintivo mientras está vivo. */}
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