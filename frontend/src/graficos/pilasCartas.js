// Las capas visibles se limitan para cuidar el rendimiento en celulares.
export const ESCALA_PILA = 1.35 / 1.36;
export const BASE_PILA = 0.052;
export const GROSOR_CAPA = 0.014;
export const MAXIMO_CAPAS = 12;

export function alturaPila(cantidad) {
  return Math.min(0.46, Math.max(0, cantidad) * GROSOR_CAPA);
}

export function capasPila(cantidad) {
  const total = Math.max(0, Math.floor(cantidad));
  const visibles = Math.min(MAXIMO_CAPAS, total);
  const altura = alturaPila(total);
  return Array.from({ length: visibles }, (_, indice) => ({
    indiceReal: visibles === 1 ? total - 1
      : Math.round(indice * (total - 1) / (visibles - 1)),
    y: visibles === 1 ? altura / 2
      : GROSOR_CAPA / 2 + indice * (altura - GROSOR_CAPA) / (visibles - 1),
    x: indice === visibles - 1 ? 0 : Math.sin(indice * 3.7) * 0.012,
    giro: indice === visibles - 1 ? 0 : Math.sin(indice * 2.3) * 0.018,
  }));
}
