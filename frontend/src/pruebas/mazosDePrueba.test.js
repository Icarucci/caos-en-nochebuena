import test from "node:test";
import assert from "node:assert/strict";
import { crearMazoDePrueba, mezclarCartas, separarDescarteParaMezclar } from "./mazosDePrueba.js";
import { alturaPila, capasPila, MAXIMO_CAPAS } from "../graficos/pilasCartas.js";

test("la superior queda fuera del nuevo mazo, conservando el mismo objeto", () => {
  const cartas = Array.from({ length: 30 }, (_, id) => ({ id }));
  const { conservada, reciclables } = separarDescarteParaMezclar(cartas);
  assert.equal(conservada, cartas.at(-1));
  const mezcladas = mezclarCartas(reciclables, () => 0);
  assert.deepEqual(new Set(mezcladas), new Set(cartas.slice(0, -1)));
  assert(!mezcladas.includes(conservada));
  assert.deepEqual(cartas.map((carta) => carta.id), Array.from({ length: 30 }, (_, id) => id));
});

test("un descarte vacío o con una sola carta no permite reciclar", () => {
  assert.deepEqual(separarDescarteParaMezclar([]), { conservada: null, reciclables: [] });
  const carta = { id: "superior" };
  assert.deepEqual(separarDescarteParaMezclar([carta]), { conservada: carta, reciclables: [] });
});

test("dos cartas permiten reciclar exactamente una", () => {
  const inferior = { id: "inferior" };
  const superior = { id: "superior" };
  assert.deepEqual(separarDescarteParaMezclar([inferior, superior]), {
    conservada: superior, reciclables: [inferior],
  });
});

test("cada carta del mazo de prueba tiene un ID único", () => {
  const cartas = crearMazoDePrueba([{ nombre: "Prueba", id: "plantilla" }]);
  assert.equal(cartas.length, 12);
  assert.equal(new Set(cartas.map((carta) => carta.id)).size, 12);
});

test("la representación limita capas y altura sin cambiar la cantidad lógica", () => {
  assert.equal(capasPila(0).length, 0);
  assert.equal(capasPila(1).length, 1);
  assert.equal(capasPila(200).length, MAXIMO_CAPAS);
  assert.equal(capasPila(200).at(-1).indiceReal, 199);
  assert(alturaPila(200) <= 0.46);
});
