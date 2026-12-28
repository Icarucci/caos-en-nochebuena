import test from "node:test";
import assert from "node:assert/strict";
import { estadoInicialMesa, aplicarMensajeMesa, finalizarDescarteVisual } from "../servicios/estadoMesa.js";
import { objetivosCarbon, comandoCarbon } from "../utilidades/carbones.js";

function partida() {
  let mesa = estadoInicialMesa();
  for (const mensaje of [
    "mano:c1\nCARBON\nCarbón\nACCION\nc2\nCARBON\nCarbón\nACCION\ng\nGRINCH\nGrinch\nDESEQUIPAR",
    "vidas:Ignacio\n3\nJulieta\n3\nOmar\n3\nMaría José\n3",
    "cantidades-cartas:Ignacio\n3\nJulieta\n0\nOmar\n2\nMaría José\n1",
    "turno:4\nIgnacio\ntrue\n60\nfalse\nfalse",
    "carbones-disponibles:c1\nJulieta\nc1\nOmar\nc1\nMaría José\nc2\nOmar",
  ]) mesa = aplicarMensajeMesa(mesa, mensaje, 1000);
  return mesa;
}

test("Carbón requiere cartas en la mano rival pero no equipo ni permiso de Bola", () => {
  const mesa = partida();
  assert.deepEqual(objetivosCarbon(mesa, "c1", "Ignacio", 2000), ["Omar", "María José"]);
  assert.equal(comandoCarbon(mesa, "c1", "María José", "Ignacio", 2000), "usar-carbon:c1\nMaría José");
  assert.equal(mesa.turno.puedeAtacar, false);
});

test("permisos privados por ejemplar, repetidos o incompletos no habilitan otras cartas", () => {
  let mesa = partida();
  mesa.carbones.g = ["Omar"]; mesa.carbones.ajena = ["Omar"];
  assert.deepEqual(objetivosCarbon(mesa, "g", "Ignacio", 2000), []);
  assert.deepEqual(objetivosCarbon(mesa, "ajena", "Ignacio", 2000), []);
  const revision = mesa.revisionCarbones;
  assert.equal(aplicarMensajeMesa(mesa, `carbones-disponibles:${mesa.carbonesTexto}`), mesa);
  mesa = aplicarMensajeMesa(mesa, "intercambios-disponibles:g\nOmar");
  assert.equal(mesa.revisionCarbones, revision);
  mesa = aplicarMensajeMesa(mesa, "carbones-disponibles:c1\nOmar\nc1\nOmar");
  assert.deepEqual(mesa.carbones.c1, ["Omar"]);
  mesa = aplicarMensajeMesa(mesa, "carbones-disponibles:c1");
  assert.deepEqual(Object.keys(mesa.carbones), []);
  mesa = aplicarMensajeMesa(partida(), "carbones-disponibles:");
  assert.equal(comandoCarbon(mesa, "c1", "Omar", "Ignacio", 2000), null);
});

test("revalida turno, plazo, ataques, elección, fin y participantes antes de enviar", () => {
  for (const cambiar of [m=>{m.turno.nombre="Omar";},m=>{m.turno.pausado=true;},m=>{m.turno.venceEn=2000;},m=>{m.ataque={};},m=>{m.eleccion=true;},m=>{m.resultado={};},m=>{m.vidas.Ignacio=0;},m=>{m.eliminados=["Ignacio"];},m=>{m.eliminados=["Omar"];},m=>{m.vidas.Omar=0;},m=>{m.cantidades.Omar=0;}]) {
    const mesa = partida(); cambiar(mesa);
    assert.equal(comandoCarbon(mesa, "c1", "Omar", "Ignacio", 2000), null);
  }
  const mesa = partida(); mesa.carbones.c1 = ["Ignacio"];
  assert.deepEqual(objetivosCarbon(mesa, "c1", "Ignacio", 2000), []);
});

test("usar una copia no impide usar la otra en el mismo turno", () => {
  let mesa = partida();
  mesa = aplicarMensajeMesa(mesa, "mano:c2\nCARBON\nCarbón\nACCION");
  assert.equal(comandoCarbon(mesa, "c1", "Omar", "Ignacio", 2000), null);
  assert.equal(comandoCarbon(mesa, "c2", "Omar", "Ignacio", 2000), "usar-carbon:c2\nOmar");
});

test("el descarte confirmado identifica la mano rival sin crearla ni tocar su equipo", () => {
  let mesa = partida();
  mesa = aplicarMensajeMesa(mesa, "equipos-detalle:Omar\neq\nARBOL_NAVIDENO\nÁrbol navideño\nEQUIPO");
  mesa = aplicarMensajeMesa(mesa, "cartas-descartadas:1\nIgnacio\nc1\nCARBON\nCarbón\nACCION\nOmar\nrival-publicada\nESQUIVAR\nEsquivar\nDEFENSA");
  assert.equal(mesa.cartasDescartandose.length, 2);
  assert.equal(mesa.cartasDescartandose[1].jugador, "Omar");
  assert.equal(mesa.cartasDescartandose[1].zonaOrigen, "MANO");
  assert.equal(mesa.mano.some(c=>c.id==="rival-publicada"), false);
  assert.equal(mesa.equipos.Omar.id, "eq");
  for (const evento of mesa.cartasDescartandose) mesa = finalizarDescarteVisual(mesa, evento.id);
  assert.equal(mesa.cartasDescartandose.length, 0);
});
