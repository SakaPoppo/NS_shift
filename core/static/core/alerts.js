(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.NsShiftAlerts = api;
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const initializedDocuments = new WeakSet();

  const getMessageRegion = (alert) =>
    alert.closest ? alert.closest("[data-message-region]") : null;

  const dismissAlert = (alert) => {
    if (!alert) return false;

    const messageRegion = getMessageRegion(alert);
    alert.remove();

    if (messageRegion) {
      const remainingAlerts = messageRegion.querySelectorAll(
        "[data-dismissible-alert]"
      );
      messageRegion.hidden = remainingAlerts.length === 0;
    }

    return true;
  };

  const initializeDismissibleAlerts = (documentObject) => {
    if (!documentObject || initializedDocuments.has(documentObject)) return false;
    initializedDocuments.add(documentObject);

    documentObject.addEventListener("click", (event) => {
      const dismissButton = event.target?.closest?.("[data-alert-dismiss]");
      if (!dismissButton) return;

      const alert = dismissButton.closest("[data-dismissible-alert]");
      if (!alert) return;

      event.preventDefault();
      dismissAlert(alert);
    });

    return true;
  };

  if (typeof document !== "undefined") {
    const initialize = () => initializeDismissibleAlerts(document);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initialize, { once: true });
    } else {
      initialize();
    }
  }

  return {
    dismissAlert,
    initializeDismissibleAlerts,
  };
});
