import test from "node:test";
import assert from "node:assert/strict";
import { separarCartasEscena } from "../utilidades/cartasEscena.js";

const carta = id => ({ id, nombre: id });

test("Regalo equivocado retira de la mano todas las cartas que están viajando al descarte", () => {
  const mano = [carta("regalo"), carta("pan"), carta("esquivar")];
  const transito = Object.fromEntries(mano.map(c => [c.id, c]));
  const equipo = carta("equipo");
  const antes = JSON.stringify({ mano, equipo, transito });
  const escena = separarCartasEscena(mano, equipo, transito);
  assert.deepEqual(escena.mano, []);
  assert.deepEqual(escena.transito, mano);
  assert.equal(escena.equipo, equipo);
  assert.equal(JSON.stringify({ mano, equipo, transito }), antes);
});

test("el actor de tránsito prevalece sobre una instantánea de la misma carta en mano o equipo", () => {
  const saliente = carta("misma");
  const escena = separarCartasEscena([carta("misma"), carta("otra")], carta("misma"), { a: saliente, b: saliente });
  assert.deepEqual(escena.mano.map(c => c.id), ["otra"]);
  assert.equal(escena.equipo, null);
  assert.deepEqual(escena.transito, [saliente]);
});

test("cada llegada vuelve a la mano una sola vez y conserva el orden confirmado", () => {
  const nueva = carta("nueva"), reciclada = carta("reciclada");
  const mano = [nueva, reciclada];
  assert.deepEqual(separarCartasEscena(mano, null, { reciclada }).mano, [nueva]);
  assert.deepEqual(separarCartasEscena(mano, null, {}).mano, [nueva, reciclada]);
});

test("equipar y reemplazar tampoco deja una copia en mano ni duplica el equipo", () => {
  const nuevo = carta("nuevo"), anterior = carta("anterior");
  const escena = separarCartasEscena([nuevo, nuevo], nuevo, { anterior, nuevo });
  assert.deepEqual(escena.mano, []);
  assert.equal(escena.equipo, null);
  assert.deepEqual(escena.transito, [anterior, nuevo]);
  const llegada = separarCartasEscena([nuevo], nuevo, {});
  assert.deepEqual(llegada.mano, []);
  assert.equal(llegada.equipo, nuevo);
});
