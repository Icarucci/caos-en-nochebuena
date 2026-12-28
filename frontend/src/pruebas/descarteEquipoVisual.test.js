import test from "node:test";
import assert from "node:assert/strict";
import { aplicarMensajeMesa, estadoInicialMesa, finalizarDescarteVisual, finalizarEquipoVisual, hayPresentacionPendiente } from "../servicios/estadoMesa.js";

const anterior = "equipo-anterior\nARBOL_NAVIDENO\nÁrbol navideño\nEQUIPO";
const nuevo = "equipo-nuevo\nPINZA_DEL_ASADOR\nPinza del asador\nEQUIPO";

test("el descarte reconoce el equipo anterior y conserva su carta pública", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), `equipos-detalle:Ignacio\n${anterior}`);
  const equipo = estado.equipos.Ignacio;
  estado = aplicarMensajeMesa(estado, `cartas-descartadas:1\nIgnacio\n${anterior}`);
  assert.equal(estado.cartasDescartandose[0].zonaOrigen, "EQUIPO");
  assert.equal(estado.cartasDescartandose[0].carta, equipo);
  estado = aplicarMensajeMesa(estado, `equipos-detalle:Ignacio\n${nuevo}`);
  assert.equal(estado.equipos.Ignacio.id, "equipo-nuevo");
  assert.equal(estado.cartasDescartandose[0].carta.id, "equipo-anterior");
  assert.equal(estado.cartasDescartandose[0].zonaOrigen, "EQUIPO");
  estado = finalizarDescarteVisual(estado, "1:equipo-anterior");
  assert.equal(estado.cartasDescartandose.length, 0);
  assert.equal(estado.equipos.Ignacio.id, "equipo-nuevo");
});

test("desequipar conserva el actor aunque el estado real de equipo ya esté vacío", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), `equipos-detalle:Julieta\n${anterior}`);
  estado = aplicarMensajeMesa(estado, `cartas-descartadas:2\nJulieta\n${anterior}`);
  estado = aplicarMensajeMesa(estado, "equipos-detalle:");
  assert.equal(estado.equipos.Julieta, undefined);
  assert.equal(estado.cartasDescartandose[0].zonaOrigen, "EQUIPO");
  assert.equal(estado.cartasDescartandose[0].jugador, "Julieta");
});

test("una carta de EQUIPO descartada desde la mano sigue saliendo de la mano", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), `mano:${nuevo}`);
  estado = aplicarMensajeMesa(estado, `equipos-detalle:Ignacio\n${anterior}`);
  estado = aplicarMensajeMesa(estado, `cartas-descartadas:3\nIgnacio\n${nuevo}`);
  assert.equal(estado.cartasDescartandose[0].zonaOrigen, "MANO");
  assert.equal(estado.equipos.Ignacio.id, "equipo-anterior");
});


test("el equipo nuevo conserva su actor entre el mensaje de mano y el detalle de equipo", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), `mano:${nuevo}`);
  const original = estado.mano[0];
  estado = aplicarMensajeMesa(estado, `equipos-detalle:Ignacio\n${anterior}`);
  estado = aplicarMensajeMesa(estado, `equipos-colocados:4\nIgnacio\n${nuevo}`);
  estado = aplicarMensajeMesa(estado, `cartas-descartadas:4\nIgnacio\n${anterior}`);
  assert.equal(estado.cartasEquipandose[0].carta, original);
  assert(estado.cartasEquipandose[0].ordenVisual < estado.cartasDescartandose[0].ordenVisual);
  estado = aplicarMensajeMesa(estado, "mano:");
  assert.equal(estado.cartasEquipandose[0].carta, original);
  estado = aplicarMensajeMesa(estado, `equipos-detalle:Ignacio\n${nuevo}`);
  estado = finalizarEquipoVisual(estado, "equipar-4-equipo-nuevo");
  assert.equal(hayPresentacionPendiente(estado), true);
  assert.equal(estado.cartasDescartandose[0].carta.id, "equipo-anterior");
  estado = finalizarDescarteVisual(estado, "4:equipo-anterior");
  assert.equal(hayPresentacionPendiente(estado), false);
  assert.equal(estado.equipos.Ignacio.id, "equipo-nuevo");
  assert.equal(finalizarEquipoVisual(estado, "equipar-4-equipo-nuevo"), estado);
});

test("la colocación no se repite y no admite cartas de otra categoría ni paquetes truncados", () => {
  const inicial = estadoInicialMesa();
  const mensaje = `equipos-colocados:5\nJulieta\n${nuevo}`;
  const estado = aplicarMensajeMesa(inicial, mensaje);
  assert.equal(estado.cartasEquipandose.length, 1);
  assert.equal(aplicarMensajeMesa(estado, mensaje), estado);
  assert.equal(aplicarMensajeMesa(inicial, mensaje.replace(/EQUIPO$/, "COMIDA")), inicial);
  assert.equal(aplicarMensajeMesa(inicial, mensaje.split("\n").slice(0, -1).join("\n")), inicial);
});

test("rechazar equipar libera la espera sin cambiar mano, equipo ni crear vuelos", () => {
  let estado = aplicarMensajeMesa(estadoInicialMesa(), `mano:${nuevo}`);
  estado = aplicarMensajeMesa(estado, `equipos-detalle:Ignacio\n${anterior}`);
  const mano = estado.mano, equipos = estado.equipos;
  estado = aplicarMensajeMesa(estado, "equipar-rechazado:equipo-nuevo");
  assert.equal(estado.rechazosEquipo, 1);
  assert.equal(estado.mano, mano); assert.equal(estado.equipos, equipos);
  assert.equal(hayPresentacionPendiente(estado), false);
});
