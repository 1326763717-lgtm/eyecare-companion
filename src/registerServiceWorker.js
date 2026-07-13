const registrations = new WeakMap();

function isDevelopmentHost(locationObject) {
  return ["localhost", "127.0.0.1", "[::1]"].includes(locationObject?.hostname);
}

export function registerServiceWorker(options = {}) {
  const navigatorObject = options.navigatorObject ?? globalThis.navigator;
  const locationObject = options.locationObject ?? globalThis.location;
  const consoleObject = options.consoleObject ?? globalThis.console;
  const serviceWorkerContainer = navigatorObject?.serviceWorker;

  if (!serviceWorkerContainer) {
    return Promise.resolve(null);
  }

  if (registrations.has(serviceWorkerContainer)) {
    return registrations.get(serviceWorkerContainer);
  }

  const registrationPromise = serviceWorkerContainer
    .register("./service-worker.js", { scope: "./" })
    .then((registration) => {
      registration.update?.().catch(() => undefined);
      return registration;
    })
    .catch((error) => {
      if (isDevelopmentHost(locationObject)) {
        consoleObject?.info?.(`Service Worker 未注册：${error?.message || "未知原因"}`);
      }
      return null;
    });

  registrations.set(serviceWorkerContainer, registrationPromise);
  return registrationPromise;
}
