import test from "node:test";
import assert from "node:assert/strict";
import { estadoInicialMesa, aplicarMensajeMesa, finalizarRoboVisual, finalizarDescarteVisual, cantidadCartasPresentadas, hayPresentacionPendiente } from "../servicios/estadoMesa.js";
import { puedeUsarRegaloEquivocado, comandoRegaloEquivocado } from "../utilidades/regalosEquivocados.js";

const carta = (id,tipo="PAN_DULCE",categoria="COMIDA") => [id,tipo,id,categoria].join("\n");
function partida() {
  let mesa = estadoInicialMesa();
  for (const msg of [
    `mano:${carta("g","REGALO_EQUIVOCADO","ACCION")}\n${carta("pan")}`,
    "vidas:Ignacio\n3", "turno:2\nIgnacio\ntrue\n60\nfalse\nfalse",
    "regalos-equivocados-disponibles:g",
    `equipos-detalle:Ignacio\n${carta("eq","ARBOL_NAVIDENO","EQUIPO")}`,
  ]) mesa = aplicarMensajeMesa(mesa,msg,1000);
  return mesa;
}

test("Regalo equivocado habilita el ejemplar propio y no depende del permiso de Bola de nieve", () => {
  const mesa=partida(),antes=JSON.stringify(mesa);
  assert.equal(puedeUsarRegaloEquivocado(mesa,"g","Ignacio",2000),true);
  assert.equal(comandoRegaloEquivocado(mesa,"g","Ignacio",2000),"usar-regalo-equivocado:g");
  assert.equal(JSON.stringify(mesa),antes);
});

test("se necesita otra carta en la mano y no basta con tener equipo", () => {
  let mesa=partida();mesa=aplicarMensajeMesa(mesa,`mano:${carta("g","REGALO_EQUIVOCADO","ACCION")}`);
  assert.equal(puedeUsarRegaloEquivocado(mesa,"g","Ignacio",2000),false);
  assert.equal(comandoRegaloEquivocado(mesa,"g","Ignacio",2000),null);
  assert.equal(mesa.equipos.Ignacio.id,"eq");
});

test("el tipo, propiedad y permisos se comprueban por identificador sin habilitar cartas ajenas", () => {
  const mesa=partida();mesa.regalosEquivocados.push("pan","ajena");
  assert.equal(puedeUsarRegaloEquivocado(mesa,"pan","Ignacio",2000),false);
  assert.equal(puedeUsarRegaloEquivocado(mesa,"ajena","Ignacio",2000),false);
  const sinPermiso=aplicarMensajeMesa(mesa,"regalos-equivocados-disponibles:");
  assert.equal(comandoRegaloEquivocado(sinPermiso,"g","Ignacio",2000),null);
});

test("las listas duplicadas se normalizan y la lista vacía retira permisos", () => {
  let mesa=aplicarMensajeMesa(partida(),"regalos-equivocados-disponibles:g\ng\nh");
  assert.deepEqual(mesa.regalosEquivocados,["g","h"]);
  mesa=aplicarMensajeMesa(mesa,"regalos-equivocados-disponibles:");
  assert.deepEqual(mesa.regalosEquivocados,[]);
});

test("turno ajeno, pausa, ataque, elección, vencimiento, eliminación y fin impiden jugar", () => {
  for(const cambiar of [m=>{m.turno.nombre="Omar";},m=>{m.turno.pausado=true;},m=>{m.ataque={};},m=>{m.eleccion=true;},m=>{m.turno.venceEn=1999;},m=>{m.eliminados=["Ignacio"];},m=>{m.vidas.Ignacio=0;},m=>{m.resultado={};}]){
    const mesa=partida();cambiar(mesa);assert.equal(comandoRegaloEquivocado(mesa,"g","Ignacio",2000),null);
  }
});

test("la renovación vacía la base del contador y presenta las nuevas cartas al llegar", () => {
  let mesa=aplicarMensajeMesa(partida(),"cantidades-cartas:Ignacio\n2");
  mesa=aplicarMensajeMesa(mesa,`cartas-descartadas:1\nIgnacio\n${carta("g","REGALO_EQUIVOCADO","ACCION")}\nIgnacio\n${carta("pan")}`);
  mesa=aplicarMensajeMesa(mesa,`robos-mazo:1\nPROPIO\nvuelo-nuevo\nIgnacio\n${carta("nueva")}`);
  mesa=aplicarMensajeMesa(mesa,`mano:${carta("nueva")}`);
  mesa=aplicarMensajeMesa(mesa,"cantidades-cartas:Ignacio\n1");
  assert(mesa.cartasDescartandose[0].ordenVisual<mesa.cartasRobandose[0].ordenVisual);
  assert.equal(cantidadCartasPresentadas(mesa,"Ignacio"),0);
  mesa=finalizarDescarteVisual(mesa,"1:g");mesa=finalizarDescarteVisual(mesa,"1:pan");
  assert.equal(hayPresentacionPendiente(mesa),true);
  mesa=finalizarRoboVisual(mesa,"robo-vuelo-nuevo");assert.equal(cantidadCartasPresentadas(mesa,"Ignacio"),1);
  assert.equal(hayPresentacionPendiente(mesa),false);assert.equal(mesa.equipos.Ignacio.id,"eq");
});

test("una carta reciclada puede volver con el mismo ID sin perder su llegada ni inventar duplicados", () => {
  let mesa=aplicarMensajeMesa(partida(),"cantidades-cartas:Ignacio\n2");
  const g=carta("g","REGALO_EQUIVOCADO","ACCION");
  mesa=aplicarMensajeMesa(mesa,`cartas-descartadas:2\nIgnacio\n${g}\nIgnacio\n${carta("pan")}`);
  mesa=aplicarMensajeMesa(mesa,`robos-mazo:2\nPROPIO\nreciclada\nIgnacio\n${g}`);
  mesa=aplicarMensajeMesa(mesa,`mano:${g}`);mesa=aplicarMensajeMesa(mesa,"cantidades-cartas:Ignacio\n1");
  mesa=aplicarMensajeMesa(mesa,"regalos-equivocados-disponibles:");
  mesa=finalizarDescarteVisual(mesa,"2:g");mesa=finalizarDescarteVisual(mesa,"2:pan");
  assert.equal(mesa.cartasRobandose.length,1);assert.equal(mesa.mano.length,1);
  mesa=finalizarRoboVisual(mesa,"robo-reciclada");assert.equal(hayPresentacionPendiente(mesa),false);
  assert.equal(mesa.mano[0].id,"g");assert.equal(puedeUsarRegaloEquivocado(mesa,"g","Ignacio",2000),false);
});


test("un descarte anterior ya reflejado en el estado no se resta otra vez al comenzar un robo", () => {
  let mesa=aplicarMensajeMesa(partida(),"cantidades-cartas:Ignacio\n2");
  mesa=aplicarMensajeMesa(mesa,`cartas-descartadas:3\nIgnacio\n${carta("g","REGALO_EQUIVOCADO","ACCION")}`);
  mesa=aplicarMensajeMesa(mesa,`mano:${carta("pan")}`);
  mesa=aplicarMensajeMesa(mesa,"cantidades-cartas:Ignacio\n1");
  mesa=aplicarMensajeMesa(mesa,`robos-mazo:3\nPROPIO\nposterior\nIgnacio\n${carta("nueva")}`);
  assert.equal(cantidadCartasPresentadas(mesa,"Ignacio"),1);
  mesa=aplicarMensajeMesa(mesa,"cantidades-cartas:Ignacio\n2");
  assert.equal(cantidadCartasPresentadas(mesa,"Ignacio"),1);
  mesa=finalizarRoboVisual(mesa,"robo-posterior");
  assert.equal(cantidadCartasPresentadas(mesa,"Ignacio"),2);
});
