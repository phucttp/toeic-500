"use strict";

(() => {
  const button = document.querySelector("#install-app");
  if (!window.isSecureContext || !["https:", "http:"].includes(location.protocol)) return;

  const dialog = document.querySelector("#install-dialog");
  const standalone = window.matchMedia("(display-mode: standalone)");
  let installPrompt;
  let installed = navigator.standalone === true;

  function updateButton() {
    button.hidden = installed || standalone.matches;
    button.textContent = installPrompt ? "Cài ứng dụng" : "Cách cài";
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    updateButton();
  });

  window.addEventListener("appinstalled", () => {
    installed = true;
    installPrompt = null;
    if (dialog.open) dialog.close();
    updateButton();
  });
  standalone.addEventListener("change", updateButton);

  button.addEventListener("click", async () => {
    if (!installPrompt) {
      dialog.showModal();
      return;
    }

    const prompt = installPrompt;
    installPrompt = null;
    button.disabled = true;
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted") installed = true;
    } catch {
      dialog.showModal();
    } finally {
      button.disabled = false;
      updateButton();
    }
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(error => {
      console.warn("TOEIC 500: offline setup failed.", error);
    });
  }
  updateButton();
})();
