// Engine worker: hosts the crforge engine (TeaVM build) off the main thread.
// Protocol: {id, method, args} in; {id, result} or {id, error} out. Every engine call returns
// JSON text, passed through unparsed (the page parses it).
// The WebAssembly GC build is used when the browser supports it; else the JavaScript build.
let engine = null;
let flavor = null;

async function load(prefer) {
  const base = self.location.href.replace(/[^/]*$/, "");
  if (prefer !== "js" && typeof WebAssembly === "object") {
    try {
      importScripts(base + "engine.wasm-runtime.js");
      const teavm = await self.TeaVM.wasmGC.load(base + "engine.wasm");
      teavm.exports.main([]);
      engine = teavm.exports;
      flavor = "wasm";
      return;
    } catch (e) {
      // WasmGC unsupported here: fall back to the JavaScript build.
    }
  }
  importScripts(base + "engine.js");
  self.main([]);
  engine = self;
  flavor = "js";
}

self.onmessage = async (ev) => {
  const { id, method, args } = ev.data;
  try {
    if (method === "init") {
      if (!engine) await load(args && args[0]);
      self.postMessage({ id, result: JSON.stringify({ ok: true, flavor }) });
      return;
    }
    if (method === "addTables") {
      // args[0]: array of [fileName, jsonText]
      for (const [name, text] of args[0]) engine.addTable(name, text);
      self.postMessage({ id, result: engine.finishTables() });
      return;
    }
    const fn = engine[method];
    if (typeof fn !== "function") throw new Error("no engine method " + method);
    self.postMessage({ id, result: fn(...(args || [])) });
  } catch (e) {
    self.postMessage({ id, error: String((e && e.message) || e) });
  }
};
