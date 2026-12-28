import test from "node:test";
import assert from "node:assert/strict";
import { aplicarMensaje, estadoInicialSala } from "../servicios/salas.js";

test("interpreta permisos y presencia sin deducir identidades ni roles", () => {
  let estado = aplicarMensaje(estadoInicialSala(), "anfitrion:true");
  estado = aplicarMensaje(estado, "puede-iniciar:false");
  estado = aplicarMensaje(estado, "jugadores:1:Ignacio\n0:Julieta");
  assert.equal(estado.anfitrion, true);
  assert.equal(estado.puedeIniciar, false);
  assert.deepEqual(estado.jugadores, [{ nombre: "Ignacio", conectado: true }, { nombre: "Julieta", conectado: false }]);
  assert.equal(estado.rol, null);
});

test("el historial reemplaza los mensajes al reconectar, sin duplicarlos", () => {
  let estado = aplicarMensaje(estadoInicialSala(), "mensaje-sala:CHAT\nIgnacio: Hola: ¿jugamos?");
  estado = aplicarMensaje(estado, "historial-sala:SISTEMA\nEntró Ignacio\nCHAT\nIgnacio: Hola: ¿jugamos?");
  assert.equal(estado.mensajes.length, 2);
  assert.equal(estado.mensajes[1].texto, "Ignacio: Hola: ¿jugamos?");
  assert.equal(aplicarMensaje(estado, "historial-sala:").mensajes.length, 0);
});

test("rol y habilidad solo se confirman con respuesta del servidor", () => {
  let estado = aplicarMensaje(estadoInicialSala(), "rol-propio:Rodolfo\n3\nProtegé a Papá Noel.");
  assert.equal(estado.rolConfirmado, false);
  estado = aplicarMensaje(estado, "rol-confirmado:true");
  assert.equal(estado.rolConfirmado, true);
  estado = aplicarMensaje(estado, "fase:ELECCION_DE_HABILIDAD");
  estado = aplicarMensaje(estado, "opciones-habilidad:TURBOMAN\nTurboman\nRobá de otro jugador.\nEL_BRUTO\nEl bruto\nEfecto de prueba.");
  assert.equal(estado.opciones.length, 2);
  assert.equal(estado.habilidad, null);
  estado = aplicarMensaje(estado, "habilidad-elegida:TURBOMAN\nTurboman\nRobá de otro jugador.");
  assert.equal(estado.habilidad.id, "TURBOMAN");
  assert.equal(estado.fase, "ELECCION_DE_HABILIDAD");
});

test("ignora estados de juego sin convertirlos en datos de prueba", () => {
  const estado = estadoInicialSala();
  assert.equal(aplicarMensaje(estado, "mano-propia:carta-privada"), estado);
  assert.equal(aplicarMensaje(estado, "mensaje-nuevo:desconocido"), estado);
});
