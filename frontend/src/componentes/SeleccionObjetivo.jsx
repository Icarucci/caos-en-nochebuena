import "../estilos/Objetivos.css";

// Muestra las instrucciones mientras elegimos a quién atacar.
// La confirmación y los permisos se resuelven desde App.
export default function SeleccionObjetivo({
  confirmando = false,
  alCancelar,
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
            : "Elegí un jugador"}
        </strong>

        <span>
          {confirmando
            ? "Esperá la validación de la acción."
            : "Tocá uno de los paneles iluminados para atacar."}
        </span>
      </div>

      {/* Antes de confirmar, cancelar conserva la carta.
          Durante la validación evitamos acciones duplicadas. */}
      <button
        type="button"
        onClick={alCancelar}
        disabled={confirmando}
      >
        Cancelar
      </button>
    </section>
  );
}