const test = require("node:test");
const assert = require("node:assert/strict");

const {
  dismissAlert,
  initializeDismissibleAlerts,
} = require("../../core/static/core/alerts.js");

const createMessageRegion = () => {
  const region = {
    hidden: false,
    alerts: [],
    querySelectorAll(selector) {
      assert.equal(selector, "[data-dismissible-alert]");
      return region.alerts;
    },
  };
  return region;
};

const addAlert = (region) => {
  const alert = {
    removed: false,
    remove() {
      alert.removed = true;
      region.alerts = region.alerts.filter((candidate) => candidate !== alert);
    },
    closest(selector) {
      return selector === "[data-message-region]" ? region : null;
    },
  };
  region.alerts.push(alert);
  return alert;
};

test("dismissAlertは対象alertを削除し残りがあればregionを表示したままにする", () => {
  const region = createMessageRegion();
  const firstAlert = addAlert(region);
  const remainingAlert = addAlert(region);

  assert.equal(dismissAlert(firstAlert), true);
  assert.equal(firstAlert.removed, true);
  assert.deepEqual(region.alerts, [remainingAlert]);
  assert.equal(region.hidden, false);
});

test("dismissAlertは最後のalertを削除したらregionを隠す", () => {
  const region = createMessageRegion();
  const alert = addAlert(region);
  region.hidden = false;

  dismissAlert(alert);

  assert.equal(alert.removed, true);
  assert.deepEqual(region.alerts, []);
  assert.equal(region.hidden, true);
});

test("click委譲でalertを閉じ、同じdocumentを二重初期化しない", () => {
  const region = createMessageRegion();
  const alert = addAlert(region);
  const listeners = [];
  const documentObject = {
    addEventListener(type, listener) {
      assert.equal(type, "click");
      listeners.push(listener);
    },
  };
  const dismissButton = {
    closest(selector) {
      if (selector === "[data-alert-dismiss]") return dismissButton;
      if (selector === "[data-dismissible-alert]") return alert;
      return null;
    },
  };

  assert.equal(initializeDismissibleAlerts(documentObject), true);
  assert.equal(initializeDismissibleAlerts(documentObject), false);
  assert.equal(listeners.length, 1);

  let defaultPrevented = false;
  listeners[0]({
    target: dismissButton,
    preventDefault() {
      defaultPrevented = true;
    },
  });

  assert.equal(defaultPrevented, true);
  assert.equal(alert.removed, true);
  assert.equal(region.hidden, true);
});
