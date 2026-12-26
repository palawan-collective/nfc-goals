import "@testing-library/jest-dom";

// jsdom can be run without an opaque origin in some Node versions; make sure
// Web Storage exists before any module reads it at import time.
if (typeof window !== "undefined") {
  for (const key of ["localStorage", "sessionStorage"] as const) {
    let available = false;
    try {
      const probe = window[key];
      available = Boolean(probe && typeof probe.getItem === "function");
    } catch {
      available = false;
    }
    if (!available) {
      const store = new Map<string, string>();
      const storage: Storage = {
        get length() {
          return store.size;
        },
        clear: () => store.clear(),
        getItem: (name) => (store.has(name) ? store.get(name)! : null),
        key: (index) => Array.from(store.keys())[index] ?? null,
        removeItem: (name) => {
          store.delete(name);
        },
        setItem: (name, value) => {
          store.set(String(name), String(value));
        },
      };
      Object.defineProperty(window, key, { value: storage, configurable: true });
      Object.defineProperty(globalThis, key, { value: storage, configurable: true });
    }
  }
}

if (typeof window !== "undefined") {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => {},
    }),
  });
}
