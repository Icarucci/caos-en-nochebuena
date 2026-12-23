import "../estilos/Objetivos.css";

// Compartimos la selección entre ataques y habilidades.
// Una habilidad pasiva puede activarse automáticamente
// y aun así requerir que el jugador elija un objetivo.
export default function SeleccionObjetivo({
  confirmando = false,
  alCancelar,
  titulo = "Elegí un jugador",
  detalle = "Tocá uno de los paneles iluminados para atacar.",
  puedeCancelar = true,
}) {
  return (
    <section
      className="seleccion-objetivo"
      aria-label="Selección de objetivo"
    >
      <div role="status">
        <strong>
          {confirmando
            ? "Confirmando jugada…"
            : titulo}
        </strong>

        <span>
          {confirmando
            ? "Esperá la validación de la acción."
            : detalle}
        </span>
      </div>

      {/* Los ataques pueden cancelarse antes de confirmarlos.
          La elección obligatoria de Yiya permanece pendiente
          hasta que se seleccione un jugador válido. */}
      {puedeCancelar && (
        <button
          type="button"
          onClick={alCancelar}
          disabled={confirmando}
        >
          Cancelar
        </button>
      )}
    </section>
  );
}