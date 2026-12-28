import test from "node:test";
import assert from "node:assert/strict";
import { aplicarMensajeMesa, estadoInicialMesa, cantidadCartasPresentadas, finalizarRoboVisual, finalizarDescarteVisual } from "../servicios/estadoMesa.js";
import { objetivosIntercambio, comandoIntercambio } from "../utilidades/intercambios.js";

function partida() {
  let mesa = estadoInicialMesa();
  for (const msg of [
    "mano:i1\nINTERCAMBIO_DE_REGALOS\nIntercambio de regalos\nACCION\ng1\nGRINCH\nGrinch\nDESEQUIPAR",
    "vidas:Ignacio\n3\nJulieta\n3\nOmar\n3\nMaría José\n3",
    "cantidades-cartas:Ignacio\n2\nJulieta\n0\nOmar\n5\nMaría José\n1",
    "turno:4\nIgnacio\ntrue\n60\nfalse\nfalse",
    "intercambios-disponibles:i1\nJulieta\ni1\nOmar\ni1\nMaría José",
  ]) mesa = aplicarMensajeMesa(mesa, msg, 1000);
  return mesa;
}

test("los permisos de intercambio admiten distintos objetivos y manos vacías sin exigir equipo", () => {
  const mesa = partida();
  assert.deepEqual(objetivosIntercambio(mesa, "i1", "Ignacio", 2000), ["Julieta", "Omar", "María José"]);
  assert.equal(mesa.cantidades.Julieta, 0); assert.equal(Object.keys(mesa.equipos).length, 0);
  assert.equal(mesa.turno.puedeAtacar, false);
});

test("el permiso de otra carta o de otro ejemplar no habilita el intercambio", () => {
  let mesa = partida(); mesa.intercambios.g1 = ["Julieta"]; mesa.intercambios.ajena = ["Julieta"];
  assert.deepEqual(objetivosIntercambio(mesa, "g1", "Ignacio", 2000), []);
  assert.deepEqual(objetivosIntercambio(mesa, "ajena", "Ignacio", 2000), []);
  mesa = aplicarMensajeMesa(mesa, "intercambios-disponibles:");
  assert.equal(comandoIntercambio(mesa, "i1", "Julieta", "Ignacio", 2000), null);
});

test("una lista repetida no cancela la selección y actualizar otros permisos no cambia su revisión", () => {
  let mesa = partida(); const revision = mesa.revisionIntercambios;
  assert.equal(aplicarMensajeMesa(mesa, `intercambios-disponibles:${mesa.intercambiosTexto}`), mesa);
  mesa = aplicarMensajeMesa(mesa, "acciones-equipo-disponibles:g1\nJulieta");
  assert.equal(mesa.revisionIntercambios, revision);
  mesa = aplicarMensajeMesa(mesa, "intercambios-disponibles:i1\nJulieta\ni1\nJulieta");
  assert.deepEqual(mesa.intercambios.i1, ["Julieta"]);
  assert.equal(mesa.revisionIntercambios, revision + 1);
  mesa = aplicarMensajeMesa(mesa, "intercambios-disponibles:i1");
  assert.deepEqual(Object.keys(mesa.intercambios), []);
});

test("se excluyen el propio jugador, eliminados y quienes no tienen vidas", () => {
  const mesa = partida(); mesa.intercambios.i1 = ["Ignacio", "Julieta", "Omar", "María José"];
  mesa.eliminados = ["Omar"]; mesa.vidas.Julieta = 0;
  assert.deepEqual(objetivosIntercambio(mesa, "i1", "Ignacio", 2000), ["María José"]);
});

test("turno ajeno, pausa, elección, ataque, vencimiento y fin impiden enviar la acción", () => {
  for (const cambiar of [m=>{m.turno.nombre="Omar";},m=>{m.turno.pausado=true;},m=>{m.eleccion=true;},m=>{m.ataque={};},m=>{m.turno.venceEn=1999;},m=>{m.resultado={};},m=>{m.vidas.Ignacio=0;}]) {
    const mesa = partida(); cambiar(mesa);
    assert.equal(comandoIntercambio(mesa, "i1", "Julieta", "Ignacio", 2000), null);
  }
});

test("el comando usa el nombre público exacto y no modifica las manos ni los equipos", () => {
  const mesa = partida(), antes = JSON.stringify(mesa);
  assert.equal(comandoIntercambio(mesa, "i1", "María José", "Ignacio", 2000), "usar-intercambio-de-regalos:i1\nMaría José");
  assert.equal(JSON.stringify(mesa), antes);
  const sinCarta = aplicarMensajeMesa(mesa, "mano:");
  assert.equal(comandoIntercambio(sinCarta, "i1", "Julieta", "Ignacio", 2000), null);
});

const carta = (id,tipo="PAN_DULCE",categoria="COMIDA") => [id,tipo,id,categoria].join("\n");

test("si queda vacía al descartar la acción, el contador recibe cartas desde cero al aterrizar", () => {
  let mesa = aplicarMensajeMesa(estadoInicialMesa(), "cantidades-cartas:Ignacio\n1\nJulieta\n2");
  mesa = aplicarMensajeMesa(mesa, `cartas-descartadas:1\nIgnacio\n${carta("i1","INTERCAMBIO_DE_REGALOS","ACCION")}`);
  mesa = aplicarMensajeMesa(mesa, `transferencias-cartas:1\nENTRANTE\na\nMANO\nJulieta\nIgnacio\n${carta("a")}\nENTRANTE\nb\nMANO\nJulieta\nIgnacio\n${carta("b")}`);
  mesa = aplicarMensajeMesa(mesa, "cantidades-cartas:Ignacio\n2\nJulieta\n0");
  mesa = finalizarDescarteVisual(mesa, "1:i1");
  assert.equal(cantidadCartasPresentadas(mesa,"Ignacio"),0);
  mesa = finalizarRoboVisual(mesa,"transferencia-a"); assert.equal(cantidadCartasPresentadas(mesa,"Ignacio"),1);
  mesa = finalizarRoboVisual(mesa,"transferencia-b"); assert.equal(cantidadCartasPresentadas(mesa,"Ignacio"),2);
});

test("el intercambio simultáneo no conserva en el contador las cartas que están saliendo", () => {
  let mesa = aplicarMensajeMesa(estadoInicialMesa(), "cantidades-cartas:Ignacio\n2\nJulieta\n2");
  mesa = aplicarMensajeMesa(mesa, `transferencias-cartas:1\nSALIENTE\ns1\nMANO\nIgnacio\nJulieta\n${carta("s1")}\nSALIENTE\ns2\nMANO\nIgnacio\nJulieta\n${carta("s2")}\nENTRANTE\ne1\nMANO\nJulieta\nIgnacio\n${carta("e1")}\nENTRANTE\ne2\nMANO\nJulieta\nIgnacio\n${carta("e2")}`);
  assert.equal(cantidadCartasPresentadas(mesa,"Ignacio"),0);
  assert.equal(cantidadCartasPresentadas(mesa,"Julieta"),0);
  for (const id of ["s1","s2","e1","e2"]) mesa = finalizarRoboVisual(mesa,`transferencia-${id}`);
  assert.equal(cantidadCartasPresentadas(mesa,"Ignacio"),2);assert.equal(cantidadCartasPresentadas(mesa,"Julieta"),2);
});

test("el equipo saliente no se descuenta como una carta de la mano", () => {
  let mesa = aplicarMensajeMesa(estadoInicialMesa(), "cantidades-cartas:Ignacio\n4\nJulieta\n2");
  mesa = aplicarMensajeMesa(mesa, `transferencias-cartas:1\nSALIENTE\ns\nEQUIPO\nIgnacio\nJulieta\n${carta("eq","ARBOL_NAVIDENO","EQUIPO")}\nENTRANTE\ne\nMANO\nJulieta\nIgnacio\n${carta("e")}`);
  mesa = aplicarMensajeMesa(mesa,"cantidades-cartas:Ignacio\n5\nJulieta\n2");
  assert.equal(cantidadCartasPresentadas(mesa,"Ignacio"),4);
});
