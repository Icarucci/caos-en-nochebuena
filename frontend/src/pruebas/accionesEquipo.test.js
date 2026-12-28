import test from "node:test";
import assert from "node:assert/strict";
import { aplicarMensajeMesa, estadoInicialMesa } from "../servicios/estadoMesa.js";
import { objetivosContraEquipo, comandoContraEquipo } from "../utilidades/accionesEquipo.js";

function partida() {
  let mesa = estadoInicialMesa();
  for (const msg of [
    "mano:g1\nGRINCH\nGrinch\nDESEQUIPAR\nt1\nEN_TARLIPES\nEn tarlipes\nDESEQUIPAR\nb1\nBOLA_DE_NIEVE\nBola de nieve\nATAQUE",
    "vidas:Ignacio\n3\nJulieta\n3\nOmar\n3\nMaría José\n3",
    "equipos-detalle:Ignacio\ne1\nARBOL_NAVIDENO\nÁrbol navideño\nEQUIPO\nJulieta\ne2\nPINZA_DEL_ASADOR\nPinza del asador\nEQUIPO\nMaría José\ne3\nBULLY_NAVIDENO\nBully navideño\nEQUIPO",
    "turno:3\nIgnacio\ntrue\n60\ntrue\nfalse",
    "acciones-equipo-disponibles:g1\nJulieta\ng1\nMaría José\nt1\nJulieta",
  ]) mesa = aplicarMensajeMesa(mesa, msg, 1000);
  return mesa;
}

test("los permisos conservan las parejas por carta, sin duplicados, y se retiran al vaciarse", () => {
  let mesa = aplicarMensajeMesa(partida(), "acciones-equipo-disponibles:g1\nJulieta\ng1\nJulieta\nt1\nMaría José");
  assert.deepEqual(mesa.accionesEquipo.g1, ["Julieta"]);
  assert.deepEqual(mesa.accionesEquipo.t1, ["María José"]);
  mesa = aplicarMensajeMesa(mesa, "acciones-equipo-disponibles:");
  assert.deepEqual(Object.keys(mesa.accionesEquipo), []);
  mesa = aplicarMensajeMesa(partida(), "acciones-equipo-disponibles:g1");
  assert.deepEqual(Object.keys(mesa.accionesEquipo), []);
});

test("Grinch y En tarlipes solo habilitan los destinatarios autorizados para ese ejemplar", () => {
  const mesa = partida();
  assert.deepEqual(objetivosContraEquipo(mesa, "g1", "Ignacio", 2000), ["Julieta", "María José"]);
  assert.deepEqual(objetivosContraEquipo(mesa, "t1", "Ignacio", 2000), ["Julieta"]);
  assert.equal(comandoContraEquipo(mesa, "t1", "María José", "Ignacio", 2000), null);
});

test("tener un equipo público no crea permisos ni permite usar una carta ajena o de otro tipo", () => {
  let mesa = partida(); mesa.accionesEquipo.b1 = ["Julieta"]; mesa.accionesEquipo.ajena = ["Julieta"];
  assert.deepEqual(objetivosContraEquipo(mesa, "b1", "Ignacio", 2000), []);
  assert.deepEqual(objetivosContraEquipo(mesa, "ajena", "Ignacio", 2000), []);
  mesa = aplicarMensajeMesa(mesa, "acciones-equipo-disponibles:");
  assert.deepEqual(objetivosContraEquipo(mesa, "g1", "Ignacio", 2000), []);
});

test("se retiran objetivos sin equipo, eliminados, sin vidas y el propio jugador", () => {
  const mesa = partida(); mesa.accionesEquipo.g1 = ["Ignacio", "Omar", "Julieta", "María José"];
  mesa.vidas.Julieta = 0;
  assert.deepEqual(objetivosContraEquipo(mesa, "g1", "Ignacio", 2000), ["María José"]);
  mesa.eliminados = ["María José"];
  assert.deepEqual(objetivosContraEquipo(mesa, "g1", "Ignacio", 2000), []);
});

test("cambio de turno, pausa, ataque, elección, eliminación, fin y vencimiento deshabilitan la acción", () => {
  const cambios = [
    m => { m.turno.nombre = "Julieta"; }, m => { m.turno.pausado = true; },
    m => { m.ataque = { objetivo: "Ignacio" }; }, m => { m.eleccion = true; },
    m => { m.vidas.Ignacio = 0; }, m => { m.eliminados = ["Ignacio"]; },
    m => { m.resultado = { gano: true }; }, m => { m.turno.venceEn = 1999; },
  ];
  for (const cambiar of cambios) {
    const mesa = partida(); cambiar(mesa);
    assert.deepEqual(objetivosContraEquipo(mesa, "g1", "Ignacio", 2000), []);
    assert.equal(comandoContraEquipo(mesa, "g1", "Julieta", "Ignacio", 2000), null);
  }
});

test("el comando conserva el nombre público exacto y no modifica cartas ni equipos", () => {
  const mesa = partida(), antes = JSON.stringify(mesa);
  assert.equal(comandoContraEquipo(mesa, "g1", "María José", "Ignacio", 2000), "usar-carta-contra-equipo:g1\nMaría José");
  assert.equal(JSON.stringify(mesa), antes);
});

test("al tocar un objetivo que acaba de perder el equipo, no se genera ningún comando", () => {
  let mesa = partida();
  assert.equal(objetivosContraEquipo(mesa, "g1", "Ignacio", 2000).includes("Julieta"), true);
  mesa = aplicarMensajeMesa(mesa, "equipos-detalle:");
  assert.equal(comandoContraEquipo(mesa, "g1", "Julieta", "Ignacio", 2000), null);
  mesa = aplicarMensajeMesa(partida(), "mano:");
  assert.equal(comandoContraEquipo(mesa, "g1", "Julieta", "Ignacio", 2000), null);
});


test("actualizar permisos invalida la selección anterior y repetirlos no cambia su revisión", () => {
  const mesa = partida(), revision = mesa.revisionAccionesEquipo;
  assert.equal(aplicarMensajeMesa(mesa, `acciones-equipo-disponibles:${mesa.accionesEquipoTexto}`), mesa);
  const sinPermisos = aplicarMensajeMesa(mesa, "acciones-equipo-disponibles:");
  assert.equal(sinPermisos.revisionAccionesEquipo, revision + 1);
  const restaurada = aplicarMensajeMesa(sinPermisos, `acciones-equipo-disponibles:${mesa.accionesEquipoTexto}`);
  assert(restaurada.revisionAccionesEquipo > revision);
  assert.deepEqual(objetivosContraEquipo(restaurada, "g1", "Ignacio", 2000), ["Julieta", "María José"]);
});

test("estas acciones no dependen de que siga disponible el ataque con Bola de nieve", () => {
  const mesa = partida(); mesa.turno.puedeAtacar = false;
  assert.equal(comandoContraEquipo(mesa, "g1", "Julieta", "Ignacio", 2000), "usar-carta-contra-equipo:g1\nJulieta");
  assert.equal(comandoContraEquipo(mesa, "t1", "Julieta", "Ignacio", 2000), "usar-carta-contra-equipo:t1\nJulieta");
});
