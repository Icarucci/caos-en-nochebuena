// Este panel presenta una situación del juego; no decide sus reglas ni plazos.
export default function AvisoAccion({ titulo, detalle, segundos }) {
  const tiempo = segundos == null ? null
    : `${String(Math.floor(segundos / 60)).padStart(2, "0")}:${String(segundos % 60).padStart(2, "0")}`;
  return (
    <section className="aviso-accion" aria-label="Acción actual">
      <div className="estandarte-accion" role="status"><h2>{titulo}</h2><p>{detalle}</p></div>
      {tiempo && <span className="tiempo-accion" aria-label={`Tiempo de respuesta: ${tiempo}`}><span aria-hidden="true">◷ </span>{tiempo}</span>}
    </section>
  );
}
