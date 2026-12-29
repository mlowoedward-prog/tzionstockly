// Run: node scripts/portal.test.js
// Loads the portal script in a stubbed browser context and tests pure logic.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const crypto = require('crypto');
const root = path.join(__dirname, '..');

function load(file) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const stub = new Proxy(function () {}, {
    get: (t, k) => (k === 'classList' ? { add() {}, remove() {}, toggle() {} } : k === 'style' ? {} : stub),
    apply: () => stub
  });
  const store = {};
  const ctx = {
    console, setInterval() {}, setTimeout, clearTimeout, URL, Blob,
    navigator: { onLine: false, userAgent: 'node' },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => delete store[k] },
    document: { getElementById: () => stub, querySelectorAll: () => [], body: stub, addEventListener() {}, hidden: false, createElement: () => stub },
    window: { addEventListener() {}, innerWidth: 1200, matchMedia: () => ({ matches: false }), location: { hash: '' } },
    alert() {}, fetch: async () => ({ ok: false })
  };
  ctx.window.document = ctx.document;
  vm.createContext(ctx);
  vm.runInContext(code + `
;this.__t = {
  isoToDDMMYYYY: typeof isoToDDMMYYYY === 'function' ? isoToDDMMYYYY : null,
  parseDDMMYYYYToISO: typeof parseDDMMYYYYToISO === 'function' ? parseDDMMYYYYToISO : null,
  computeTrendBadge: typeof computeTrendBadge === 'function' ? computeTrendBadge : null,
  hashPass, verifyPass, migrateUserPasswords, sha256Hex, DEFAULT_USERS };`, ctx);
  return ctx.__t;
}

let failed = 0;
function test(name, fn) {
  try { fn(); console.log('ok  ', name); } catch (e) { failed++; console.log('FAIL', name, '-', e.message); }
}

for (const file of ['index.html', 'superadmin.html']) {
  const t = load(file);
  console.log('--', file);
  test('sha256 matches node crypto', () => {
    for (const s of ['', 'abc', 'Jawiza@Admin2026 ünï', 'x'.repeat(200)]) {
      assert.strictEqual(t.sha256Hex(s), crypto.createHash('sha256').update(s).digest('hex'));
    }
  });
  test('hashPass is case-insensitive on email and verifies', () => {
    const u = { email: 'A@b.com', passHash: t.hashPass('a@B.com', 'secret1') };
    assert.ok(t.verifyPass(u, 'secret1'));
    assert.ok(!t.verifyPass(u, 'secret2'));
  });
  test('migrate removes plaintext', () => {
    const list = [{ email: 'x@y.z', pass: 'hello' }];
    t.migrateUserPasswords(list);
    assert.ok(!('pass' in list[0]) && t.verifyPass(list[0], 'hello'));
  });
  test('no default user stores plaintext', () => {
    assert.ok(t.DEFAULT_USERS.every(u => !u.pass && u.passHash));
  });
  test('default accounts still log in', () => {
    const find = e => t.DEFAULT_USERS.find(u => u.email === e);
    assert.ok(t.verifyPass(find('admin@jawiza.com'), 'Jawiza@Admin2026'));
    assert.ok(t.verifyPass(find('maria@jawiza.com'), 'Maria@Jawiza2026'));
  });
}

const t = load('index.html');
test('dd/mm/yyyy conversion', () => {
  assert.strictEqual(t.isoToDDMMYYYY('2026-11-27'), '27/11/2026');
  assert.strictEqual(t.parseDDMMYYYYToISO('27/11/2026'), '2026-11-27');
  assert.strictEqual(t.parseDDMMYYYYToISO('1/2/2026'), '2026-02-01');
  assert.strictEqual(t.parseDDMMYYYYToISO('32/01/2026'), null);
  assert.strictEqual(t.parseDDMMYYYYToISO('13/13/2026'), null);
});
test('trend badge', () => {
  assert.ok(t.computeTrendBadge(150, 100).includes('↑ 50%'));
  assert.ok(t.computeTrendBadge(50, 100).includes('↓ 50%'));
  assert.ok(t.computeTrendBadge(0, 0).includes('flat'));
  assert.ok(t.computeTrendBadge(10, 0).includes('up'));
});
test('portal copies are identical to index.html', () => {
  const a = fs.readFileSync(path.join(root, 'index.html'));
  for (const f of ['storeadminstaff.html', 'tzionstockly_offline_inventory_system.html']) {
    assert.ok(a.equals(fs.readFileSync(path.join(root, f))), f + ' differs - run node scripts/sync-portals.js');
  }
});

console.log(failed ? `\n${failed} FAILED` : '\nAll passed');
process.exit(failed ? 1 : 0);
