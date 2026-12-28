import { aplicarMensajeMesa, estadoInicialMesa } from "./estadoMesa.js";
// El servidor conserva la autoridad: el navegador solo interpreta sus mensajes.
export const SESION_SALA = "caos:sesion-actual";

export async function consultarSalas(signal) {
  const respuesta = await fetch("/api/salas/publicas", { signal, cache: "no-store" });
  if (!respuesta.ok) throw new Error("No pudimos consultar las salas. Comprobá que el servidor esté encendido.");
  return respuesta.json();
}

export async function crearSala(tipo) {
  const respuesta = await fetch(`/api/salas?${new URLSearchParams({ tipo })}`, { method: "POST" });
  if (!respuesta.ok) throw new Error("No se pudo crear la sala. Probá nuevamente.");
  return respuesta.json();
}

export function leerSesion() {
  try {
    const sesion = JSON.parse(sessionStorage.getItem(SESION_SALA) ?? "null");
    return sesion?.codigo && sesion?.nombre && sesion?.identificador ? sesion : null;
  } catch { return null; }
}

export function guardarSesion(sesion) {
  // Las mismas claves permiten continuar en la interfaz clásica del servidor.
  const valor = JSON.stringify(sesion);
  sessionStorage.setItem(SESION_SALA, valor);
  sessionStorage.setItem("nombreJugador", sesion.nombre);
  localStorage.setItem(SESION_SALA, valor);
  localStorage.setItem(`caos:jugador:${sesion.codigo}:${sesion.nombre.toLowerCase()}`, valor);
}

export function borrarSesion(sesion) {
  if (!sesion) return;
  for (const [almacen, clave] of [
    [sessionStorage, SESION_SALA], [localStorage, SESION_SALA],
    [localStorage, `caos:jugador:${sesion.codigo}:${sesion.nombre.toLowerCase()}`],
  ]) {
    try {
      if (JSON.parse(almacen.getItem(clave) ?? "null")?.identificador === sesion.identificador) almacen.removeItem(clave);
    } catch { /* Un registro antiguo no impide abandonar. */ }
  }
}

export function urlConexion(sesion, accion) {
  const consulta = new URLSearchParams({ sala: sesion.codigo, nombre: sesion.nombre });
  if (accion) {
    consulta.set("accion", accion);
    consulta.set("identificador", sesion.identificador);
  }
  return `${location.protocol === "https:" ? "wss:" : "ws:"}//${location.host}/ws?${consulta}`;
}

function leerMensajes(texto) {
  const lineas = texto ? texto.split("\n") : [];
  const mensajes = [];
  for (let i = 0; i + 1 < lineas.length; i += 2) {
    if (["CHAT", "SISTEMA"].includes(lineas[i])) mensajes.push({ tipo: lineas[i], texto: lineas[i + 1] });
  }
  return mensajes;
}

export function estadoInicialSala() {
  return { mesa: estadoInicialMesa(), confirmada: false, anfitrion: false, puedeIniciar: false, jugadores: [], mensajes: [], fase: "", rol: null, rolConfirmado: false, opciones: [], habilidad: null };
}

export function aplicarMensaje(estado, mensaje) {
  const corte = mensaje.indexOf(":");
  const tipo = corte < 0 ? mensaje : mensaje.slice(0, corte);
  const dato = corte < 0 ? "" : mensaje.slice(corte + 1);
  switch (tipo) {
    case "sala-confirmada": return { ...estado, confirmada: true };
    case "anfitrion": return { ...estado, anfitrion: dato === "true" };
    case "puede-iniciar": return { ...estado, puedeIniciar: dato === "true" };
    case "jugadores": return { ...estado, jugadores: dato ? dato.split("\n").map(linea => ({ conectado: linea.startsWith("1:"), nombre: linea.slice(2) })) : [] };
    case "historial-sala": return { ...estado, mensajes: leerMensajes(dato) };
    case "mensaje-sala": return { ...estado, mensajes: [...estado.mensajes, ...leerMensajes(dato)].slice(-300) };
    case "fase": return { ...estado, fase: dato };
    case "rol-confirmado": return { ...estado, rolConfirmado: dato === "true" };
    case "rol-propio": {
      const [nombre, vidas, objetivo] = dato.split("\n");
      return { ...estado, rol: { nombre, vidas: Number(vidas), objetivo } };
    }
    case "opciones-habilidad": {
      const campos = dato.split("\n");
      const opciones = [];
      for (let i = 0; i + 2 < campos.length; i += 3) opciones.push({ id: campos[i], nombre: campos[i + 1], descripcion: campos[i + 2] });
      return { ...estado, opciones };
    }
    case "habilidad-elegida": {
      const [id, nombre, descripcion] = dato.split("\n");
      return { ...estado, habilidad: { id, nombre, descripcion } };
    }
    default: {
      const mesa = aplicarMensajeMesa(estado.mesa, mensaje);
      return mesa === estado.mesa ? estado : { ...estado, mesa };
    }
  }
}

export const ERRORES_CONEXION = {
  1008: "La sala o el acceso guardado ya no están disponibles.",
  4008: "La sala está llena: admite hasta 8 jugadores.",
  4009: "Ingresá un nombre válido de hasta 20 caracteres.",
  4010: "Esta partida ya comenzó.",
  4011: "Tu jugador continuó en otra pestaña o abandonó la sala.",
  4012: "Ese nombre ya está en uso en esta sala.",
  4013: "El anfitrión te expulsó de la sala.",
  4014: "La partida terminó.",
};
