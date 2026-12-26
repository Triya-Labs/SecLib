import { useEffect, useRef, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/** Service worker registration, update prompt and install prompt. */
export function usePwa() {
  const [offlineReady, setOfflineReady] = useState(false);
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    const onInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener("beforeinstallprompt", onInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    // The precache list only exists in production builds.
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    const container = navigator.serviceWorker;
    // The first install also takes control of the page; only a later version needs a reload.
    let hadController = Boolean(container.controller);

    const onControllerChange = () => {
      if (hadController) window.location.reload();
      hadController = true;
    };
    const onVisible = () => {
      // Installed apps can stay open for days, so look for updates on return.
      if (document.visibilityState === "visible") {
        registrationRef.current?.update().catch(() => {});
      }
    };
    container.addEventListener("controllerchange", onControllerChange);
    document.addEventListener("visibilitychange", onVisible);

    container
      .register("/sw.js")
      .then((registration) => {
        registrationRef.current = registration;
        if (registration.waiting && container.controller) setWaiting(registration.waiting);
        const track = (worker: ServiceWorker | null) => {
          worker?.addEventListener("statechange", () => {
            if (worker.state === "installed" && container.controller) setWaiting(worker);
          });
        };
        track(registration.installing);
        registration.addEventListener("updatefound", () => track(registration.installing));
        return container.ready;
      })
      .then(() => setOfflineReady(true))
      .catch(() => setOfflineReady(false));

    return () => {
      container.removeEventListener("controllerchange", onControllerChange);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  async function install() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    // The browser allows each prompt event to be used once.
    setInstallPrompt(null);
  }

  return {
    offlineReady,
    updateReady: waiting !== null,
    applyUpdate: () => waiting?.postMessage("SKIP_WAITING"),
    canInstall: installPrompt !== null,
    install,
  };
}
