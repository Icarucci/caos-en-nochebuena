import test from "node:test";
import assert from "node:assert/strict";
import { aplicarMensajeMesa, estadoInicialMesa, finalizarDescarteVisual, finalizarCombateVisual } from "../servicios/estadoMesa.js";

test("las instantáneas de ataque y reloj no reproducen efectos históricos", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), "ataque:a1\nIgnacio\nJulieta\n40\nfalse\nfalse");
  estado = aplicarMensajeMesa(estado, "ataque:a1\nIgnacio\nJulieta\n39\nfalse\nfalse");
  assert.equal(estado.combateVisual.length, 0);
  estado = aplicarMensajeMesa(estado, "combate-visual:1\nBOLA\na1\nIgnacio\nJulieta");
  assert.equal(estado.combateVisual.length, 1);
  assert.equal(aplicarMensajeMesa(estado, "combate-visual:1\nBOLA\na1\nIgnacio\nJulieta"), estado);
});

test("ordena carta, vuelo, carta de defensa, escudo y regreso de Devolver", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), "cartas-descartadas:1\nIgnacio\nc1\nBOLA_DE_NIEVE\nBola\nATAQUE");
  estado = aplicarMensajeMesa(estado, "combate-visual:1\nBOLA\na1\nIgnacio\nJulieta");
  estado = aplicarMensajeMesa(estado, "cartas-descartadas:2\nJulieta\nc2\nDEVOLVER\nDevolver\nDEFENSA");
  estado = aplicarMensajeMesa(estado, "combate-visual:2\nDEVOLVER\na1\nJulieta\nJulieta\nBOLA\na2\nJulieta\nIgnacio");
  assert.deepEqual(estado.combateVisual.map(e => e.tipo), ["BOLA", "DEVOLVER", "BOLA"]);
  assert(estado.cartasDescartandose[0].ordenVisual < estado.combateVisual[0].ordenVisual);
  assert(estado.combateVisual[0].ordenVisual < estado.cartasDescartandose[1].ordenVisual);
  assert(estado.cartasDescartandose[1].ordenVisual < estado.combateVisual[1].ordenVisual);
  assert.equal(estado.combateVisual[2].destino, "Ignacio");
  assert.equal(finalizarCombateVisual(estado, estado.combateVisual[2].id), estado);
});

test("las vidas autoritativas cambian al confirmar, las mostradas esperan al impacto visual", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), "vidas:Julieta\n3");
  estado = aplicarMensajeMesa(estado, "cartas-descartadas:1\nIgnacio\nc1\nBOLA_DE_NIEVE\nBola\nATAQUE");
  estado = aplicarMensajeMesa(estado, "combate-visual:1\nBOLA\na1\nIgnacio\nJulieta");
  estado = aplicarMensajeMesa(estado, "vidas:Julieta\n0");
  estado = aplicarMensajeMesa(estado, "jugadores-eliminados:Julieta");
  assert.equal(estado.vidas.Julieta, 0);
  assert.equal(estado.vidasPresentadas.Julieta, 3);
  assert.deepEqual(estado.eliminadosPresentados, []);
  estado = finalizarDescarteVisual(estado, "1:c1");
  assert.equal(estado.vidasPresentadas.Julieta, 3);
  const id = estado.combateVisual[0].id;
  estado = finalizarCombateVisual(estado, id);
  assert.equal(estado.vidasPresentadas.Julieta, 0);
  assert.deepEqual(estado.eliminadosPresentados, ["Julieta"]);
  assert.equal(finalizarCombateVisual(estado, id), estado);
});


test("la limpieza de la mano no retrasa la pérdida de vida una vez que llegó la bola", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), "vidas:Julieta\n1");
  estado = aplicarMensajeMesa(estado, "combate-visual:1\nBOLA\na1\nIgnacio\nJulieta");
  estado = aplicarMensajeMesa(estado, "cartas-descartadas:1\nJulieta\nc1\nPAN_DULCE\nPan dulce\nCOMIDA");
  estado = aplicarMensajeMesa(estado, "vidas:Julieta\n0");
  estado = aplicarMensajeMesa(estado, "jugadores-eliminados:Julieta");
  estado = finalizarCombateVisual(estado, estado.combateVisual[0].id);
  assert.equal(estado.cartasDescartandose.length, 1);
  assert.equal(estado.vidasPresentadas.Julieta, 0);
  assert.deepEqual(estado.eliminadosPresentados, ["Julieta"]);
});
