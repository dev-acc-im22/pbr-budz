// Ensure `window.fetch` and `globalThis.fetch` can be assigned/intercepted without throwing:
// "TypeError: Cannot set property fetch of #<Window> which has only a getter"
(function ensureFetchSettable() {
  if (typeof window === "undefined") return;

  try {
    const origFetch = typeof window.fetch === "function" ? window.fetch.bind(window) : undefined;
    let currentFetch = origFetch;

    const defineAccessor = (target: object) => {
      try {
        Object.defineProperty(target, "fetch", {
          get() {
            return currentFetch;
          },
          set(newFetch) {
            currentFetch = typeof newFetch === "function" ? newFetch : currentFetch;
          },
          configurable: true,
          enumerable: true,
        });
      } catch {
        // Continue if target is sealed or not configurable
      }
    };

    defineAccessor(window);

    const proto = Object.getPrototypeOf(window);
    if (proto) {
      defineAccessor(proto);
    }

    if (typeof Window !== "undefined" && Window.prototype && Window.prototype !== proto) {
      defineAccessor(Window.prototype);
    }

    if (typeof globalThis !== "undefined" && globalThis !== window) {
      defineAccessor(globalThis);
    }
  } catch (err) {
    console.warn("[BrandPilot] Error initializing fetch accessor guard:", err);
  }
})();
