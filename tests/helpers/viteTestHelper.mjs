/**
 * Test helper: loads application modules through Vite's SSR module loader so that the same
 * source the browser runs is what the unit tests exercise (alias-free, no build step).
 * Each test file calls `loadModules()` once and receives a map of the modules it asked for.
 *
 * `mockAuthService` keeps its state in module scope; tests that need a clean slate call
 * `resetMockAuth()` which re-instantiates the module graph for that path (query-string cache bust).
 */
import { createServer } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// tests/helpers/viteTestHelper.mjs -> project root is two directories up.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

let serverPromise = null;

export function getServer() {
  if (!serverPromise) {
    serverPromise = createServer({
      root: ROOT,
      configFile: path.join(ROOT, 'vite.config.js'),
      server: { middlewareMode: true, hmr: false },
      appType: 'custom',
      logLevel: 'error',
      optimizeDeps: { noDiscovery: true },
    });
  }
  return serverPromise;
}

/** Load modules by repo-relative path, e.g. loadModules({ auth: '/src/modules/auth/services/mockAuthService.js' }) */
export async function loadModules(mapping) {
  const server = await getServer();
  const out = {};
  for (const [key, rel] of Object.entries(mapping)) {
    out[key] = await server.ssrLoadModule(rel);
  }
  return out;
}

/** Load a module with a fresh instance (busts Vite's SSR module cache via a unique query). */
export async function loadFresh(rel) {
  const server = await getServer();
  return server.ssrLoadModule(`${rel}?t=${Date.now()}&n=${Math.random().toString(36).slice(2)}`);
}

export async function closeServer() {
  if (serverPromise) {
    const server = await serverPromise.catch(() => null);
    serverPromise = null;
    if (server) {
      // Bound the close: Vite's SSR loader may keep file watchers alive in some sandboxes.
      await Promise.race([server.close(), new Promise((r) => setTimeout(r, 2000))]);
    }
  }
}

/** Minimal browser-ish globals for modules that touch window/sessionStorage/navigator. */
export function installBrowserGlobals() {
  if (typeof globalThis.window !== 'undefined') return;
  // Storage-like object mirroring the real Storage contract: data keys are own enumerable
  // properties (so `{...localStorage}` / Object.keys() list them) while the methods live on
  // the prototype (non-enumerable) exactly like window.localStorage.
  const mem = new Map();
  class StorageShim {
    getItem(k) { return mem.has(k) ? mem.get(k) : null; }
    setItem(k, v) {
      mem.set(k, String(v));
      Object.defineProperty(this, k, { value: String(v), enumerable: true, configurable: true, writable: true });
    }
    removeItem(k) { mem.delete(k); delete this[k]; }
    clear() { mem.clear(); for (const k of Object.keys(this)) delete this[k]; }
    key(i) { return [...mem.keys()][i] ?? null; }
    get length() { return mem.size; }
  }
  const storage = new StorageShim();      // sessionStorage
  const localShim = new StorageShim();    // localStorage — a separate store, as in browsers
  globalThis.window = {
    sessionStorage: storage,
    localStorage: localShim,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
    location: { href: 'http://localhost/', pathname: '/', search: '', origin: 'http://localhost' },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  };
  globalThis.sessionStorage = storage;
  globalThis.localStorage = localShim;
  globalThis.navigator = { userAgent: 'node-test-agent', clipboard: { writeText: async () => {}, readText: async () => '' } };
  globalThis.location = globalThis.window.location;
  globalThis.Blob = globalThis.Blob || class Blob {};
  globalThis.URL = globalThis.URL || URL;
  if (!globalThis.URL.createObjectURL) globalThis.URL.createObjectURL = () => 'blob:mock';
  if (!globalThis.URL.revokeObjectURL) globalThis.URL.revokeObjectURL = () => {};
}

/** Sign in through the mock service and return an authenticated session id (MFA code is the fixed demo code). */
export async function signIn(mockAuthService, { email = 'owner@algocontrol.demo', password = 'AlgoControl#2026', code = '482913' } = {}) {
  const first = await mockAuthService.login({ email, password });
  if (!first.ok) throw new Error(`login failed: ${first.code}`);
  if (first.stage === 'authenticated') return first.session.id;
  const second = await mockAuthService.verifyMfa({ challengeId: first.challenge.id, code });
  if (!second.ok) throw new Error(`mfa failed: ${second.code}`);
  return second.session.id;
}
