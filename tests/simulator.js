const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const N = new Function(html.split('// ==NUCLEO==')[1].split('// ==FIN-NUCLEO==')[0] +
  '; return {describir,bytesExtra,aplicarEdicion,parseToml,cargarConfig,aplicarConfig,planEscrituras,MODELOS,desdeMem,crearPuerta,identificar,leerTodo,ejecutarEscrituras,aplicarRespaldo,frame,parseData,readRequest,hasData,dec28,ACK,T_WRITE,ID_REQUEST,esLectura,igual,writeRequest};')();
let fallos = 0; const ok = (c, t, x) => { console.log((c ? 'OK     ' : 'FAIL   ') + t + (c || !x ? '' : ' -> ' + x)); if (!c) fallos++; };
const idResp = 'F0 00 32 45 58 01 00 00 23 6F 5E 51 1B 44 4E 1C 36 5F 60 4C 09 03 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 60 37 F7'.split(' ').map(h => parseInt(h, 16));
// A synthetic Chocolate memory (1858 bytes): Advanced custom mode, every button in "short / long" mode, a few messages.
const bin0 = new Array(1858).fill(0); bin0[0] = 9;
for (let p = 0; p < 4; p++) {
  const a = 13 + 161 * p; bin0[a] = 4;
  bin0.splice(a + 1, 5, 1, 0, 1, 50 + p, 127);       // short list, message 1: CC (50+p) = 127 on channel 1
  bin0.splice(a + 81, 5, 1, 0, 0, 10 + p, 0);        // long list, message 1: PC (10+p)
}
bin0.length = 1858;

// Simulated pedal: answers like the real one (identification, read, write + confirmation). Options: drop writes, corrupt one byte.
function pedalera(mem0, op = {}) {
  const f = { mem: mem0.slice(), enviados: [] };
  const dev = { dormir: async () => {}, enviados: f.enviados, pedir: async (msg, vale) => {
      f.enviados.push(msg);
      let resp;
      if (N.igual(msg, N.ID_REQUEST)) resp = idResp;
      else if (msg[3] === 0x0D) { const addr = N.dec28(msg.slice(9, 13)), len = N.dec28(msg.slice(13, 17)) >> 4; resp = N.frame(0x0D, addr, len, f.mem.slice(addr, addr + len)); }
      else if (msg[3] === N.T_WRITE) { const { addr, data } = N.parseData(msg); if (!op.descarta) data.forEach((b, i) => { f.mem[addr + i] = (op.rompe === addr + i ? b ^ 1 : b); }); resp = N.ACK; }
      const r = vale(resp); if (!r) throw new Error('invalid response'); return r; } };
  return { f, dev };
}
// Wrapper with the safety gate, like crearDispositivo() in the page.
function conPuerta(dev, puerta) { return { dormir: dev.dormir, pedir: (m, v, e) => puerta.revisar(m) ? dev.pedir(m, v, e) : Promise.reject(new Error('gate')) }; }

(async () => {
  const mod = N.MODELOS.FootCtrl;
  // 1) identify and read
  let { f, dev } = pedalera(bin0);
  const r = await N.identificar(dev);
  ok(r.mod === mod && r.id.version === '031', 'identifies the Chocolate (firmware 031)');
  ok(N.igual(await N.leerTodo(dev, mod), bin0), 'reads all 1858 bytes identical to the memory');
  // 2) full write: button D changed, with the gate and a backup first
  const cfg = N.cargarConfig(N.parseToml('model = "chocolate"\n[D]\nshort = [ { cc = 60, value = 127 } ]\nlong = [ { pc = 5, ch = 2 } ]'), mod);
  const nueva = N.aplicarConfig(mod, bin0, cfg), plan = N.planEscrituras(mod, bin0, nueva);
  let respaldado = null, puerta = N.crearPuerta(); puerta.permitir(plan);
  puerta.habilitada = true;
  const res = await N.ejecutarEscrituras(conPuerta(dev, puerta), mod, bin0, nueva, { respaldo: async v => { respaldado = v.slice(); } });
  ok(res.verificado && res.escrituras === plan.length, 'writes ' + plan.length + ' messages and the read-back matches');
  ok(N.igual(respaldado, bin0), 'took a backup of the previous data BEFORE writing');
  ok(N.igual(f.mem, nueva), 'the simulated pedal ended up exactly as requested');
  ok(f.enviados.filter(m => m[3] === N.T_WRITE).length === plan.length, 'no extra write was sent');
  // 3) gate: writes are rejected when not enabled or outside the plan
  ({ f, dev } = pedalera(bin0)); puerta = N.crearPuerta(); puerta.permitir(plan);
  let rechazo = false; try { await N.ejecutarEscrituras(conPuerta(dev, puerta), mod, bin0, nueva, {}); } catch (e) { rechazo = /gate/.test(e.message); }
  ok(rechazo && N.igual(f.mem, bin0), 'with writing disabled, the gate rejects and the pedal does not change');
  puerta.habilitada = true; puerta.permitir([[0, [1]]]);
  rechazo = false; try { await N.ejecutarEscrituras(conPuerta(dev, puerta), mod, bin0, nueva, {}); } catch (e) { rechazo = /gate/.test(e.message); }
  ok(rechazo && !f.enviados.some(m => m[3] === N.T_WRITE), 'a write outside the plan is rejected before it leaves');
  // 4) verification detects failures
  ({ f, dev } = pedalera(bin0, { descarta: true })); puerta = N.crearPuerta(); puerta.permitir(plan); puerta.habilitada = true;
  let r4 = await N.ejecutarEscrituras(conPuerta(dev, puerta), mod, bin0, nueva, {});
  ok(!r4.verificado, 'if the pedal drops the writes, it says so (not verified)');
  ({ f, dev } = pedalera(bin0, { rompe: plan[0][0] })); puerta = N.crearPuerta(); puerta.permitir(plan); puerta.habilitada = true;
  r4 = await N.ejecutarEscrituras(conPuerta(dev, puerta), mod, bin0, nueva, {});
  ok(!r4.verificado, 'if one byte is wrong, it detects it');
  // 5) global mode change (one byte) and back
  ({ f, dev } = pedalera(bin0)); const m1 = bin0.slice(); m1[0] = 6;
  const p1 = N.planEscrituras(mod, bin0, m1); puerta = N.crearPuerta(); puerta.permitir(p1); puerta.habilitada = true;
  let r5 = await N.ejecutarEscrituras(conPuerta(dev, puerta), mod, bin0, m1, {});
  ok(p1.length === 1 && p1[0][0] === 0 && r5.verificado && f.mem[0] === 6 && N.igual(f.mem.slice(1), bin0.slice(1)), 'changing mode writes 1 byte and leaves the rest alone');
  const p2 = N.planEscrituras(mod, m1, bin0); puerta.permitir(p2);
  r5 = await N.ejecutarEscrituras(conPuerta(dev, puerta), mod, m1, bin0, {});
  ok(r5.verificado && N.igual(f.mem, bin0), 'going back to Advanced custom mode leaves the pedal identical to the original');
  // 6) restore a backup
  ({ f, dev } = pedalera(nueva)); const rest = N.aplicarRespaldo(mod, nueva, bin0), p3 = N.planEscrituras(mod, nueva, rest);
  puerta = N.crearPuerta(); puerta.permitir(p3); puerta.habilitada = true;
  const r6 = await N.ejecutarEscrituras(conPuerta(dev, puerta), mod, nueva, rest, {});
  ok(r6.verificado && N.igual(f.mem, bin0), 'restoring the original backup leaves the pedal identical to it');
  // 7) no changes means no writes
  ({ f, dev } = pedalera(bin0)); const r7 = await N.ejecutarEscrituras(dev, mod, bin0, bin0.slice(), {});
  ok(r7.escrituras === 0 && !f.enviados.length, 'with no changes nothing is sent');
  // 9) with nothing touched, the editor proposes no writes
  const cfg0 = N.desdeMem(mod, bin0);
  ok(N.planEscrituras(mod, bin0, N.aplicarEdicion(mod, bin0, cfg0)).length === 0, 'no changes in the editor: 0 messages to write');
  const cfg1 = N.desdeMem(mod, bin0); cfg1.pedales['1-3'].short = [{ canal: 1, tipo: 1, d1: 20, d2: 127 }];
  const w1 = N.planEscrituras(mod, bin0, N.aplicarEdicion(mod, bin0, cfg1));
  ok(w1.length > 0 && w1.every(([a]) => a >= 13 + 161 * 3 && a < 13 + 161 * 4), 'changing only D: only the record of D is written');
  // 10) Custom keyboard keys and Custom control values: only those bytes are written, and they are verified
  const mk = bin0.slice(); mk[0] = 10; mk[1842] = 25; mk[1846] = 32; mk[1850] = 33; mk[1854] = 26;
  const wk = N.planEscrituras(mod, bin0, mk);
  ok(wk.length === 5 && wk.every(([a, d]) => [0, 1842, 1846, 1850, 1854].includes(a) && d.length === 1), 'keys Z/Space/Enter/up: 5 one-byte writes (mode + 4 keys)');
  ({ f, dev } = pedalera(bin0)); puerta = N.crearPuerta(); puerta.permitir(wk); puerta.habilitada = true;
  const rk = await N.ejecutarEscrituras(conPuerta(dev, puerta), mod, bin0, mk, {});
  ok(rk.verificado && f.mem[1842] === 25 && f.mem[1854] === 26 && N.igual(f.mem, mk), 'the keys are written and verified on the simulated pedal');
  const mc = bin0.slice(); mc[2] = 60; mc[1] = 3; mc[10] = 7;
  const wc = N.planEscrituras(mod, bin0, mc);
  ok(wc.length === 3 && wc.every(([a]) => [1, 2, 10].includes(a)), 'Custom control: CC of A, channel and expression pedal = 3 writes');
  ok(N.describir(mod, 1850) === 'key of button C' && N.describir(mod, 2) === 'Custom control', 'describes the key addresses and Custom control');
  ok(!(N.bytesExtra(N.MODELOS.FootCtrlPlus || { teclas: null }).length), 'the Plus has no extra settings');
  // 8) reads still pass through the gate when writing is not enabled
  puerta = N.crearPuerta(); ok(puerta.revisar(N.ID_REQUEST) && puerta.revisar(N.readRequest(0, 1009)), 'reads and identification pass without enabling anything');
  console.log(fallos ? '\nFAILURES: ' + fallos : '\nSimulated pedal: all good.'); process.exit(fallos ? 1 : 0);
})();
