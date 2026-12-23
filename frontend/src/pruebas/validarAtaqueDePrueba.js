// Adaptador temporal para probar la interfaz sin conectar el backend.
// No representa una validación real de las reglas de la partida.
export function validarAtaqueDePrueba({
  carta,
  objetivoId,
  objetivosValidos,
  rechazar,
  signal,
}) {
  return new Promise((resolve, reject) => {
    // Si la solicitud ya fue cancelada, no iniciamos la espera.
    if (signal.aborted) {
      reject(new DOMException("Solicitud cancelada", "AbortError"));
      return;
    }

    function cancelar() {
      clearTimeout(temporizador);
      reject(new DOMException("Solicitud cancelada", "AbortError"));
    }

    // Simulamos una pequeña demora de respuesta.
    const temporizador = setTimeout(() => {
      signal.removeEventListener("abort", cancelar);

      // Permite comprobar que un rechazo conserve la carta en la mano.
      if (rechazar) {
        reject(
          new Error(
            "Jugada rechazada en la prueba. Conservás tu carta."
          )
        );
        return;
      }

      // Comprobaciones mínimas exclusivas de esta demostración.
      if (
        !carta ||
        carta.categoria !== "ATAQUE" ||
        !objetivosValidos.includes(objetivoId)
      ) {
        reject(
          new Error(
            "La carta o el objetivo ya no están habilitados."
          )
        );
        return;
      }

      resolve();
    }, 300);

    // Reiniciar la escena puede cancelar una solicitud pendiente.
    signal.addEventListener("abort", cancelar, { once: true });
  });
}