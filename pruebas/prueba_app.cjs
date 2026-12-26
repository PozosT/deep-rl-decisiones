// Cada ejercicio acepta la respuesta correcta y reconoce cada error que promete reconocer.
const test = require("node:test"), assert = require("node:assert");
const fs = require("node:fs"), path = require("node:path");
const M = require("../app/motor.js");
const dir = path.join(__dirname, "../app/semanas");
const semanas = fs.readdirSync(dir).filter(f => f.endsWith(".js")).map(f => require(path.join(dir, f)));

for (const s of semanas) {
  const todos = s.secciones.flatMap(x => x.ejercicios);
  test(`${s.id}: identificadores únicos y temas definidos`, () => {
    assert.equal(new Set(todos.map(e => e.id)).size, todos.length);
    for (const e of todos) for (const t of [e.tema, ...(e.errores || []).map(x => x.tema), ...(e.opciones || []).map(x => x.tema)])
      if (t) assert.ok(s.temas[t], `${e.id}: tema ${t}`);
  });
  for (const ej of todos.filter(e => e.tipo === "numero")) test(`${s.id} ${ej.id}: respuesta correcta y errores en 300 versiones`, () => {
    const visto = new Set(); let choques = 0;
    for (let k = 0; k < 300; k++) {
      const d = M.datosDe(ej, "est" + k, 0), txt = v => v.map(x => String(x).replace(".", ","));
      assert.deepEqual(M.calificar(ej, txt(ej.solucion(d)), d), { ok: true });
      for (const e of ej.errores) {
        const r = M.calificar(ej, txt(e.valor(d)), d);
        if (r.ok) choques++; else if (r.error === e.id) visto.add(e.id);
      }
    }
    assert.deepEqual([...visto].sort(), ej.errores.map(e => e.id).sort());
    assert.equal(choques, 0, "un error da el mismo número que la respuesta correcta");
  });
  for (const ej of todos.filter(e => e.tipo === "opcion")) test(`${s.id} ${ej.id}: una sola opción correcta y las demás explicadas`, () => {
    assert.equal(ej.opciones.filter(o => o.ok).length, 1);
    ej.opciones.forEach((o, i) => { const r = M.calificar(ej, i, {}); assert.ok(r.ok || (r.error && r.mensaje && r.tema)); });
  });
  for (const ej of todos.filter(e => e.tipo === "clasificar")) test(`${s.id} ${ej.id}: cada confusión tiene explicación`, () => {
    const bien = ej.elementos.map(e => e.es);
    assert.ok(M.calificar(ej, bien, {}).ok);
    ej.elementos.forEach((e, i) => Object.keys(ej.categorias).filter(c => c !== e.es).forEach(c => {
      const r = M.calificar(ej, bien.map((b, j) => j === i ? c : b), {});
      assert.equal(r.error, `${e.es}_como_${c}`); assert.ok(!/undefined/.test(r.mensaje)); assert.deepEqual(r.mal, [i]);
    }));
  });
}

test("números con coma, punto y signo menos", () => {
  assert.equal(M.leerNumero(" 1,5 "), 1.5); assert.equal(M.leerNumero("−2.25"), -2.25);
  assert.ok(Number.isNaN(M.leerNumero("1.000,5"))); assert.ok(Number.isNaN(M.leerNumero("")));
});
test("registro, resumen, repaso y CSV", () => {
  const r = M.nuevoRegistro("abc"), ej = { id: "X", titulo: "t" };
  M.anotar(r, "s01", ej, "=1+1", { ok: false, error: "e", tema: "T" }); M.anotar(r, "s01", ej, "b", { ok: true });
  assert.deepEqual(M.resumen(r, "s01", [ej])[0], { id: "X", titulo: "t", intentos: 2, resuelto: true, alIntento: 2 });
  assert.deepEqual(M.repaso(r, "s01"), [{ tema: "T", errores: 1, pendientes: [] }]);
  assert.ok(M.esRegistro(JSON.parse(JSON.stringify(r)))); assert.ok(!M.esRegistro({ version: 1 }));
  assert.ok(M.csv([r]).includes(`"'=1+1"`));
});
