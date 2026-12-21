// Recibe solo los datos privados del jugador que usa esta pantalla.
export default function PanelJugadorPropio({ jugador, habilidad }) {
  return (
    <aside className="panel-propio panel-mesa" aria-label="Tu rol, habilidad y equipo">
      <div className="ficha-propia">
        <span className="retrato-propio" aria-hidden="true">{jugador.nombre.slice(0, 1)}</span>
        <div>
          <h2>{jugador.nombre}</h2>
          <p className="vidas-propias" aria-label={`${jugador.vidas} vidas`}>{"♥".repeat(jugador.vidas)}</p>
          <span className="rol-propio">Tu rol: {jugador.rol}</span>
        </div>
      </div>
      <div className="recursos-propios">
        <details className="ficha-habilidad">
          <summary><span aria-hidden="true">↗</span>{habilidad.nombre}</summary>
          <p>{habilidad.descripcion}</p>
        </details>
        <div className="ficha-equipo"><span>Equipo</span><strong>{jugador.equipo ?? "Sin equipo"}</strong></div>
      </div>
    </aside>
  );
}
