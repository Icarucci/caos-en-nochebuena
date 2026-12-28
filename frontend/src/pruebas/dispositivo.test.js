import test from "node:test";
import assert from "node:assert/strict";
import { esTelefonoMovil } from "../utilidades/dispositivo.js";

test("identifica teléfonos Android y iPhone sin depender del ancho de ventana", () => {
  assert.equal(esTelefonoMovil("Mozilla/5.0 (Linux; Android 14) AppleWebKit Chrome/131 Mobile Safari/537.36"), true);
  assert.equal(esTelefonoMovil("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)"), true);
});

test("no confunde computadoras y tablets con teléfonos", () => {
  for (const ua of ["Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "Mozilla/5.0 (Macintosh; Intel Mac OS X)", "Mozilla/5.0 (iPad; CPU OS 18_0)", "Mozilla/5.0 (Linux; Android 14) AppleWebKit Chrome/131 Safari/537.36"]) assert.equal(esTelefonoMovil(ua), false);
});

test("prioriza la señal móvil del navegador cuando está disponible", () => {
  assert.equal(esTelefonoMovil("agente reducido", true), true);
  assert.equal(esTelefonoMovil("Android Mobile", false), false);
});
