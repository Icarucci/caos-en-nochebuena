import test from "node:test";
import assert from "node:assert/strict";
import { aplicarMensajeMesa, estadoInicialMesa, finalizarRoboVisual, cantidadCartasPresentadas } from "../servicios/estadoMesa.js";

const propios = "robos-mazo:1\nPROPIO\nv1\nIgnacio\nc1\nPAN_DULCE\nPan dulce\nCOMIDA\nPROPIO\nv2\nIgnacio\nc2\nESQUIVAR\nEsquivar\nDEFENSA";

test("un robo ajeno no contiene ni genera la cara o la identidad de la carta", () => {
  const estado = aplicarMensajeMesa(estadoInicialMesa(), "robos-mazo:1\nOCULTO\nvisual-publico\nJulieta");
  const evento = estado.cartasRobandose[0];
  assert.equal(evento.propio, false);
  for (const campo of ["carta", "tipo", "cartaId", "nombreCarta"]) assert.equal(Object.hasOwn(evento, campo), false);
  assert.equal(estado.mano.length, 0);
  assert.equal(evento.id, "robo-visual-publico");
});

test("los contadores no retroceden al recibir el evento antes de la instantánea", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), "cantidades-cartas:Ignacio\n4");
  estado = aplicarMensajeMesa(estado, propios);
  assert.equal(cantidadCartasPresentadas(estado, "Ignacio"), 4);
  estado = aplicarMensajeMesa(estado, "cantidades-cartas:Ignacio\n6");
  assert.equal(cantidadCartasPresentadas(estado, "Ignacio"), 4);
  estado = finalizarRoboVisual(estado, "robo-v1");
  assert.equal(cantidadCartasPresentadas(estado, "Ignacio"), 5);
  estado = finalizarRoboVisual(estado, "robo-v2");
  assert.equal(cantidadCartasPresentadas(estado, "Ignacio"), 6);
  assert.equal(estado.cantidades.Ignacio, 6);
  assert.equal(finalizarRoboVisual(estado, "robo-v1"), estado);
});

test("el primer robo se presenta sobre la mano inicial sin inventar otras cartas", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), propios);
  estado = aplicarMensajeMesa(estado, "cantidades-cartas:Ignacio\n6\nJulieta\n4");
  assert.equal(cantidadCartasPresentadas(estado, "Ignacio"), 4);
  assert.equal(cantidadCartasPresentadas(estado, "Julieta"), 4);
  assert.equal(estado.mano.length, 0); // La mano llega por su mensaje privado.
  assert.equal(estado.cartasRobandose[0].carta.id, "c1");
});

test("si la carta sale antes de llegar, se cancela ese actor sin bloquear otros robos", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), propios);
  estado = aplicarMensajeMesa(estado, "mano:c1\nPAN_DULCE\nPan dulce\nCOMIDA\nc2\nESQUIVAR\nEsquivar\nDEFENSA");
  estado = aplicarMensajeMesa(estado, "mano:c2\nESQUIVAR\nEsquivar\nDEFENSA");
  assert.deepEqual(estado.cartasRobandose.map(e => e.id), ["robo-v2"]);
  assert.equal(finalizarRoboVisual(estado, "robo-v1"), estado);
});

test("duplicados e información truncada no crean vuelos adicionales", () => {
  const estado = aplicarMensajeMesa(estadoInicialMesa(), propios);
  assert.equal(aplicarMensajeMesa(estado, propios), estado);
  assert.equal(aplicarMensajeMesa(estado, "robos-mazo:2\nPROPIO\nv3\nIgnacio\nc3"), estado);
  assert.equal(aplicarMensajeMesa(estado, "robos-mazo:2\nOCULTO\nv3\nJulieta\ndatos-privados"), estado);
  const siguiente = aplicarMensajeMesa(estado, "combate-visual:1\nBOLA\na1\nIgnacio\nJulieta");
  assert(siguiente.cartasRobandose[0].ordenVisual < siguiente.combateVisual[0].ordenVisual);
});
