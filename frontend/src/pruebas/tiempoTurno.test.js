import test from "node:test";
import assert from "node:assert/strict";
import { segundosHastaVencimiento, formatearTiempoTurno, estadoTiempoTurno } from "../utilidades/tiempoTurno.js";

test("calcula el tiempo desde el vencimiento absoluto, incluso tras saltos de reloj", () => {
  const inicio = 1_000_000;
  const venceEn = inicio + 120_000;
  assert.equal(segundosHastaVencimiento(venceEn, inicio), 120);
  assert.equal(segundosHastaVencimiento(venceEn, inicio + 90_000), 30);
  assert.equal(segundosHastaVencimiento(venceEn, inicio + 110_000), 10);
  assert.equal(segundosHastaVencimiento(venceEn, inicio + 160_000), 0);
});

test("redondea hacia arriba sin mostrar valores negativos ni datos inválidos", () => {
  assert.equal(segundosHastaVencimiento(10_000, 9_001), 1);
  assert.equal(segundosHastaVencimiento(10_000, 10_000), 0);
  assert.equal(segundosHastaVencimiento(null, 10_000), null);
  assert.equal(segundosHastaVencimiento(NaN, 10_000), null);
});

test("formatea minutos y segundos con posiciones estables", () => {
  assert.equal(formatearTiempoTurno(120), "02:00");
  assert.equal(formatearTiempoTurno(61), "01:01");
  assert.equal(formatearTiempoTurno(9), "00:09");
  assert.equal(formatearTiempoTurno(0), "00:00");
  assert.equal(formatearTiempoTurno(-4), "00:00");
  assert.equal(formatearTiempoTurno(null), "--:--");
});

test("distingue el aviso de treinta segundos y la urgencia de diez", () => {
  assert.equal(estadoTiempoTurno(31), "normal");
  assert.equal(estadoTiempoTurno(30), "aviso");
  assert.equal(estadoTiempoTurno(11), "aviso");
  assert.equal(estadoTiempoTurno(10), "urgente");
  assert.equal(estadoTiempoTurno(1), "urgente");
  assert.equal(estadoTiempoTurno(0), "agotado");
  assert.equal(estadoTiempoTurno(null), "sin-turno");
});
