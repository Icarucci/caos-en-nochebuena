// La orientación sola no identifica un teléfono: una PC también puede
// tener una ventana angosta o una pantalla táctil.
export function esTelefonoMovil(userAgent = "", indicadorMovil) {
  if (typeof indicadorMovil === "boolean") return indicadorMovil;
  // Excluye iPad y tablets Android que no se identifican como Mobile.
  return /iPhone|iPod|Android.*Mobile|Windows Phone/i.test(userAgent);
}
