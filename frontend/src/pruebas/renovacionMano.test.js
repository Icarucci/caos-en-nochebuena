import test from "node:test";
import assert from "node:assert/strict";
import { aplicarMensajeMesa, estadoInicialMesa, finalizarDescarteVisual } from "../servicios/estadoMesa.js";
import { esperasRenovacionMano } from "../utilidades/renovacionMano.js";

const carta = (id, tipo = "ESQUIVAR", categoria = "DEFENSA") => [id, tipo, id, categoria].join("\n");
function iniciar() {
  let mesa = aplicarMensajeMesa(estadoInicialMesa(), `mano:${carta("regalo", "REGALO_EQUIVOCADO", "ACCION")}\n${carta("vieja-1")}\n${carta("vieja-2")}`);
  mesa = aplicarMensajeMesa(mesa, `cartas-descartadas:1\nIgnacio\n${carta("regalo", "REGALO_EQUIVOCADO", "ACCION")}\nIgnacio\n${carta("vieja-1")}\nIgnacio\n${carta("vieja-2")}`);
  return aplicarMensajeMesa(mesa, `mano:${carta("nueva-1")}\n${carta("nueva-2")}`);
}

test("la mano nueva adelantada reserva su entrada sin cambiar cartas ni cantidades", () => {
  const mesa = iniciar(), antes = JSON.stringify(mesa);
  const esperas = esperasRenovacionMano(mesa, "Ignacio");
  assert.deepEqual(esperas.map(e => e.cartaId), ["nueva-1", "nueva-2"]);
  for (const espera of esperas) {
    assert.equal(espera.enEspera, true);
    assert.equal(espera.origen.zona, "MAZO");
    assert.deepEqual(espera.destino, { zona: "MANO", jugadorId: "ignacio" });
  }
  assert.equal(JSON.stringify(mesa), antes);
});

test("la espera no termina cuando aterriza Regalo: acompaña a la última carta saliente", () => {
  let mesa = iniciar();
  mesa = finalizarDescarteVisual(mesa, "1:regalo");
  assert.equal(esperasRenovacionMano(mesa, "Ignacio").length, 2);
  mesa = finalizarDescarteVisual(mesa, "1:vieja-1");
  assert.equal(esperasRenovacionMano(mesa, "Ignacio").length, 2);
  mesa = finalizarDescarteVisual(mesa, "1:vieja-2");
  assert.deepEqual(esperasRenovacionMano(mesa, "Ignacio"), []);
});

test("la renovación de otro jugador no oculta nuestra mano", () => {
  assert.deepEqual(esperasRenovacionMano(iniciar(), "Julieta"), []);
});

test("un descarte común no reserva ni oculta cartas que permanecen en mano", () => {
  let mesa = aplicarMensajeMesa(estadoInicialMesa(), `mano:${carta("vieja")}\n${carta("conservada")}`);
  mesa = aplicarMensajeMesa(mesa, `cartas-descartadas:2\nIgnacio\n${carta("vieja")}`);
  assert.deepEqual(esperasRenovacionMano(mesa, "Ignacio"), []);
});
