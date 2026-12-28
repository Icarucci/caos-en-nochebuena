import test from "node:test";
import assert from "node:assert/strict";
import { aplicarMensajeMesa, estadoInicialMesa, finalizarDescarteVisual } from "../servicios/estadoMesa.js";

test("usa los identificadores de la mano propia y conserva las cartas si llega el mismo estado", () => {
  const mensaje = "mano:uuid-1\nBOLA_DE_NIEVE\nBola de nieve\nATAQUE\nuuid-2\nESQUIVAR\nEsquivar\nDEFENSA";
  const estado = aplicarMensajeMesa(estadoInicialMesa(), mensaje);
  assert.equal(estado.mano.length, 2);
  assert.equal(estado.mano[0].id, "uuid-1");
  assert.equal(estado.mano[1].esDefensa, true);
  assert.equal(aplicarMensajeMesa(estado, mensaje), estado);
  const publico = aplicarMensajeMesa(estado, "cantidades-cartas:Julieta\n6");
  assert.equal(publico.cantidades.Julieta, 6);
  assert.equal(publico.mano, estado.mano);
});

test("el equipo y el descarte conservan el ejemplar exacto, también al quedar vacíos", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), "equipos-detalle:Julieta\nequipo-uuid\nARBOL_NAVIDENO\nÁrbol navideño\nEQUIPO");
  assert.equal(estado.equipos.Julieta.id, "equipo-uuid");
  estado = aplicarMensajeMesa(estado, "descarte-superior:descarte-uuid\nESQUIVAR\nEsquivar\nDEFENSA");
  assert.equal(estado.superior.id, "descarte-uuid");
  assert.equal(aplicarMensajeMesa(estado, "descarte-superior:").superior, null);
  assert.equal(Object.keys(aplicarMensajeMesa(estado, "equipos-detalle:").equipos).length, 0);
});

test("pausa el reloj con el valor del servidor y recalcula al reanudar", () => {
  const inicial = aplicarMensajeMesa(estadoInicialMesa(), "turno:2\nIgnacio\ntrue\n40\ntrue\nfalse", 1000);
  assert.equal(inicial.turno.venceEn, 41000);
  const pausado = aplicarMensajeMesa(inicial, "turno:2\nIgnacio\nfalse\n36\nfalse\ntrue", 5000);
  assert.equal(pausado.turno.venceEn, null);
  assert.equal(pausado.turno.segundos, 36);
  const reanudado = aplicarMensajeMesa(pausado, "turno:2\nIgnacio\ntrue\n36\ntrue\nfalse", 100000);
  assert.equal(reanudado.turno.venceEn, 136000);
});

test("los nombres reservados no modifican el prototipo de los mapas", () => {
  const estado = aplicarMensajeMesa(estadoInicialMesa(), "vidas:__proto__\n3\nconstructor\n4");
  assert.equal(estado.vidas.__proto__, 3);
  assert.equal(estado.vidas.constructor, 4);
  assert.equal(Object.getPrototypeOf(estado.vidas), null);
});

test("solo habilita las respuestas y habilidades informadas por Java", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), "ataque:ataque-id\nJulieta\nIgnacio\n25\nfalse\ntrue");
  assert.equal(estado.ataque.puedeResponder, false);
  estado = aplicarMensajeMesa(estado, "habilidad-activable:EL_MEAN_MACHINE\nEl Mean Machine\n4\ntrue\ntrue\nJulieta");
  assert.deepEqual(estado.activable.objetivos, ["Julieta"]);
  assert.equal(aplicarMensajeMesa(estado, "ataque:ninguno").ataque, null);
});

test("la fila conserva las posiciones originales cuando una actualización omite a un eliminado", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), "orden-turnos:Ignacio\nJulieta\nOmar\nMale");
  estado = aplicarMensajeMesa(estado, "roles-revelados:Omar\nLadrón");
  estado = aplicarMensajeMesa(estado, "jugadores-eliminados:Omar");
  estado = aplicarMensajeMesa(estado, "orden-turnos:Ignacio\nJulieta\nMale");
  assert.deepEqual(estado.orden, ["Ignacio", "Julieta", "Omar", "Male"]);
  assert.equal(estado.revelados.Omar, "Ladrón");
  assert.equal(estado.revelados.Julieta, undefined);
});

test("solo una confirmación pública crea el vuelo y reutiliza la carta propia", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), "mano:uuid-propio\nESQUIVAR\nEsquivar\nDEFENSA");
  const carta = estado.mano[0];
  assert.equal(estado.cartasDescartandose.length, 0);
  estado = aplicarMensajeMesa(estado, "cartas-descartadas:1\nIgnacio\nuuid-propio\nESQUIVAR\nEsquivar\nDEFENSA");
  assert.equal(estado.cartasDescartandose[0].carta, carta);
  assert.equal(estado.mano.length, 1); // La instantánea de la mano llega por separado.
  assert.equal(aplicarMensajeMesa(estado, "cartas-descartadas:1\nIgnacio\nuuid-propio\nESQUIVAR\nEsquivar\nDEFENSA"), estado);
});

test("agrupa descartes múltiples y conserva los eventos durante las instantáneas siguientes", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), "cartas-descartadas:2\nJulieta\na\nESQUIVAR\nEsquivar\nDEFENSA\nJulieta\nb\nPAN_DULCE\nPan dulce\nCOMIDA");
  assert.deepEqual(estado.cartasDescartandose.map(e => e.carta.id), ["a", "b"]);
  assert.equal(estado.cartasDescartandose[1].demora, 0.08);
  estado = aplicarMensajeMesa(estado, "mano:");
  estado = aplicarMensajeMesa(estado, "descarte-superior:b\nPAN_DULCE\nPan dulce\nCOMIDA");
  assert.equal(estado.cartasDescartandose.length, 2);
  assert.equal(estado.superior.id, "b");
  assert.equal(aplicarMensajeMesa(estado, "cartas-descartadas:3\nJulieta\ntruncado"), estado);
});

test("la finalización visual no vuelve a consumir cartas ni borra movimientos nuevos", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), "cartas-descartadas:1\nOmar\na\nESQUIVAR\nEsquivar\nDEFENSA");
  estado = aplicarMensajeMesa(estado, "cartas-descartadas:2\nOmar\nb\nESQUIVAR\nEsquivar\nDEFENSA");
  const mano = estado.mano;
  estado = finalizarDescarteVisual(estado, "1:a");
  assert.equal(estado.mano, mano);
  assert.deepEqual(estado.cartasDescartandose.map(e => e.id), ["2:b"]);
  assert.equal(finalizarDescarteVisual(estado, "1:a"), estado);
});
