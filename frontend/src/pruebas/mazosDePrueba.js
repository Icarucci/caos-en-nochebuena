// Mazo pequeño y finito, exclusivo de la demostración visual.
export function crearMazoDePrueba(plantillas, cantidad = 12) {
  return Array.from({ length: cantidad }, (_, indice) => ({
    ...plantillas[indice % plantillas.length],
    id: `mazo-prueba-${indice + 1}`,
  }));
}

// Fisher-Yates: cambiamos el orden sin modificar las cartas ni sus IDs.
export function mezclarCartas(cartas, aleatorio = Math.random) {
  const resultado = [...cartas];
  for (let indice = resultado.length - 1; indice > 0; indice -= 1) {
    const otro = Math.floor(aleatorio() * (indice + 1));
    [resultado[indice], resultado[otro]] = [resultado[otro], resultado[indice]];
  }
  return resultado;
}

export function separarDescarteParaMezclar(descarte) {
  return {
    conservada: descarte.at(-1) ?? null,
    reciclables: descarte.slice(0, -1),
  };
}
