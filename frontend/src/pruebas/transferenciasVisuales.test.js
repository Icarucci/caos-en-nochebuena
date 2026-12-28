import test from "node:test";
import assert from "node:assert/strict";
import { aplicarMensajeMesa, estadoInicialMesa, finalizarRoboVisual, cantidadCartasPresentadas, hayPresentacionPendiente } from "../servicios/estadoMesa.js";

const carta = "uuid-privado\nPAN_DULCE\nPan dulce\nCOMIDA";
const entrante = `transferencias-cartas:1\nENTRANTE\nvuelo-1\nMANO\nJulieta\nIgnacio\n${carta}`;
const saliente = `transferencias-cartas:1\nSALIENTE\nvuelo-1\nMANO\nIgnacio\nJulieta\n${carta}`;
const oculto = "transferencias-cartas:1\nOCULTO\nnonce-publico\nMANO\nJulieta\nOmar";

test("los terceros solo crean un actor oculto entre las fichas reales", () => {
  const estado = aplicarMensajeMesa(estadoInicialMesa(), oculto);
  const evento = estado.cartasRobandose[0];
  assert.equal(evento.origen, "Julieta"); assert.equal(evento.jugador, "Omar");
  assert.equal(evento.zonaOrigen, "MANO"); assert.equal(evento.propio, false);
  for (const campo of ["carta", "cartaId", "tipo", "categoria"]) assert.equal(Object.hasOwn(evento, campo), false);
  assert.equal(estado.mano.length, 0);
});

test("la salida conserva la carta conocida aunque ya no esté en nuestra mano", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), `mano:${carta}`);
  const original = estado.mano[0];
  estado = aplicarMensajeMesa(estado, saliente);
  estado = aplicarMensajeMesa(estado, "mano:");
  assert.equal(estado.cartasRobandose.length, 1);
  assert.equal(estado.cartasRobandose[0].carta, original);
  assert.equal(estado.cartasRobandose[0].saliente, true);
  assert.equal(estado.cartasRobandose[0].propio, false);
  estado = finalizarRoboVisual(estado, "transferencia-vuelo-1");
  assert.equal(hayPresentacionPendiente(estado), false);
  assert.equal(finalizarRoboVisual(estado, "transferencia-vuelo-1"), estado);
});

test("una llegada privada no se convierte en un robo del mazo y actualiza el contador al llegar", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), "cantidades-cartas:Ignacio\n4");
  estado = aplicarMensajeMesa(estado, entrante);
  assert.equal(estado.cartasRobandose[0].transferencia, true);
  assert.equal(estado.cartasRobandose[0].propio, true);
  estado = aplicarMensajeMesa(estado, `mano:${carta}`);
  estado = aplicarMensajeMesa(estado, "cantidades-cartas:Ignacio\n5");
  assert.equal(cantidadCartasPresentadas(estado, "Ignacio"), 4);
  estado = finalizarRoboVisual(estado, "transferencia-vuelo-1");
  assert.equal(cantidadCartasPresentadas(estado, "Ignacio"), 5);
  assert.equal(estado.mano[0].id, "uuid-privado");
});

test("si una recibida vuelve a salir, se cancela su llegada sin cancelar una salida conocida", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), entrante);
  estado = aplicarMensajeMesa(estado, `mano:${carta}`);
  estado = aplicarMensajeMesa(estado, saliente.replace("cartas:1", "cartas:2").replace("vuelo-1", "vuelo-2"));
  estado = aplicarMensajeMesa(estado, "mano:");
  assert.deepEqual(estado.cartasRobandose.map(e => e.id), ["transferencia-vuelo-2"]);
});

test("los lotes de mazo y transferencias no colisionan y se mantienen en orden visual", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), "robos-mazo:1\nOCULTO\nmazo-1\nJulieta");
  estado = aplicarMensajeMesa(estado, oculto);
  assert.equal(estado.cartasRobandose.length, 2);
  assert.notEqual(estado.cartasRobandose[0].lote, estado.cartasRobandose[1].lote);
  assert(estado.cartasRobandose[0].ordenVisual < estado.cartasRobandose[1].ordenVisual);
  assert.equal(aplicarMensajeMesa(estado, oculto), estado);
});

test("no acepta paquetes incompletos, identidades privadas anexadas a OCULTO, zonas inválidas ni nonces duplicados", () => {
  const vacio = estadoInicialMesa();
  for (const msg of [entrante.split("\n").slice(0, -1).join("\n"), `${oculto}\n${carta}`, oculto.replace("MANO", "MAZO"), `${oculto}\nOCULTO\nnonce-publico\nMANO\nJulieta\nOmar`]) {
    assert.equal(aplicarMensajeMesa(vacio, msg), vacio);
  }
  const equipo = aplicarMensajeMesa(vacio, entrante.replace("MANO", "EQUIPO"));
  assert.equal(equipo.cartasRobandose[0].zonaOrigen, "EQUIPO");
});
