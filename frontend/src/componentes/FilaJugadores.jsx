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
            {/* Los objetivos válidos dependen de la acción.
                Yiya puede incluir al propio jugador.
                Los ataques mantienen únicamente a los rivales. */}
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

            {/* Animación breve de defensa. */}
            <EfectoDefensa
              evento={efectosDefensa[jugador.id]}
              alFinalizar={(id) =>
                alFinalizarDefensa?.(jugador.id, id)
              }
            />

            {/* Indicador que permanece hasta consumir el escudo. */}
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

            {/* Conservamos el espacio de los datos cuando
                se revela el rol de un jugador eliminado. */}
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

            {/* Los roles públicos conservan su distintivo
                mientras el jugador está vivo. */}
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