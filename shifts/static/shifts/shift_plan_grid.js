(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.NsShiftPlanGrid = api;
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const STAFF_SUMMARY_KEYS = ["day", "night", "off"];
  const DAY_SUMMARY_KEYS = [
    "day_count",
    "night_count",
    "day_ability_total",
    "night_ability_total",
  ];
  const DESKTOP_DIMENSIONS = {
    number: 28,
    target: 44,
    name: 128,
    level: 36,
    day: 40,
  };
  const NARROW_DIMENSIONS = {
    number: 22,
    target: 36,
    name: 88,
    level: 32,
    day: 36,
  };

  const emptyStaffSummary = () => ({ day: 0, night: 0, off: 0 });
  const emptyDaySummary = () => ({
    day_count: 0,
    night_count: 0,
    day_ability_total: 0,
    night_ability_total: 0,
  });

  const calculateSummaries = (cells, generationTargetStaffIds) => {
    const staffSummaries = new Map();
    const daySummaries = new Map();

    cells.forEach((cell) => {
      const staffId = String(cell.staffId);
      const currentDate = cell.date;
      const value = cell.value || "";
      const abilityLevel = Number(cell.abilityLevel) || 0;
      const staffSummary = staffSummaries.get(staffId) || emptyStaffSummary();
      const daySummary = daySummaries.get(currentDate) || emptyDaySummary();

      if (value === "day") {
        staffSummary.day += 1;
        if (generationTargetStaffIds.has(staffId)) {
          daySummary.day_count += 1;
          daySummary.day_ability_total += abilityLevel;
        }
      } else if (value === "night") {
        staffSummary.night += 1;
        if (generationTargetStaffIds.has(staffId)) {
          daySummary.night_count += 1;
          daySummary.night_ability_total += abilityLevel;
        }
      } else if (value === "off" || value === "off_request") {
        staffSummary.off += 1;
      }

      staffSummaries.set(staffId, staffSummary);
      daySummaries.set(currentDate, daySummary);
    });

    return { staffSummaries, daySummaries };
  };

  const updateTextIfChanged = (element, value) => {
    if (!element) return false;
    const nextValue = String(value);
    if (element.textContent === nextValue) return false;
    element.textContent = nextValue;
    return true;
  };

  const calculateAutoScale = (availableWidth, dayCount, dimensions) => {
    const totalWidth =
      dimensions.number +
      dimensions.target +
      dimensions.name +
      dimensions.level +
      (dayCount + 3) * dimensions.day;
    if (!availableWidth || !totalWidth) return 1;
    return availableWidth / totalWidth;
  };

  const toNonNegativeNumber = (value) => {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? Math.max(0, numericValue) : 0;
  };

  const calculateGridViewportHeight = (
    viewportHeight,
    containerTop,
    messageRegionHeight,
    bottomGap = 12,
    minimumHeight = 260
  ) => {
    const safeViewportHeight = toNonNegativeNumber(viewportHeight);
    const safeContainerTop = toNonNegativeNumber(containerTop);
    const safeMessageRegionHeight = toNonNegativeNumber(messageRegionHeight);
    const safeBottomGap = toNonNegativeNumber(bottomGap);
    const safeMinimumHeight = toNonNegativeNumber(minimumHeight);
    // 通知バナーの高さだけ表が下がるため、その分を差し引いた位置を基準にする。
    const stableTop = Math.max(
      0,
      safeContainerTop - safeMessageRegionHeight
    );

    return Math.max(
      safeMinimumHeight,
      safeViewportHeight - stableTop - safeBottomGap
    );
  };

  const initializeGridDisplay = (form) => {
    const grid = form.querySelector("[data-shift-grid]");
    const scrollContainer = form.querySelector("[data-shift-grid-scroll]");
    if (!grid || !scrollContainer) return null;

    const dayCount = Number(grid.dataset.dayCount) || 31;

    const applyScale = (scale, dimensions) => {
      // 横方向は利用可能幅まで広げるが、広い画面で行高や文字まで拡大しない。
      const densityScale = Math.min(scale, 1);
      const fixedWidth =
        (dimensions.number +
          dimensions.target +
          dimensions.name +
          dimensions.level) * scale;
      const dayWidth = dimensions.day * scale;
      const gridWidth = fixedWidth + (dayCount + 3) * dayWidth;
      const setPixels = (name, value) =>
        grid.style.setProperty(name, `${value.toFixed(2)}px`);

      setPixels("--number-width", dimensions.number * scale);
      setPixels("--target-width", dimensions.target * scale);
      setPixels("--name-width", dimensions.name * scale);
      setPixels("--level-width", dimensions.level * scale);
      setPixels("--day-width", dayWidth);
      setPixels("--grid-width", gridWidth);
      setPixels("--row-height", 33 * densityScale);
      setPixels("--summary-row-height", 25 * densityScale);
      setPixels("--entry-height", 28 * densityScale);
      setPixels("--entry-radius", Math.max(2, 7 * densityScale));
      setPixels("--grid-font-size", Math.max(3, 11 * densityScale));
      setPixels("--header-day-size", Math.max(4, 13 * densityScale));
      setPixels("--checkbox-size", Math.max(4, 16 * densityScale));
      setPixels("--badge-height", Math.max(5, 20 * densityScale));
      setPixels("--role-badge-size", Math.max(5, 20 * densityScale));
      setPixels("--cell-pad-x", Math.max(0, 2 * densityScale));
      setPixels("--cell-pad-y", Math.max(0, 2 * densityScale));

      form.dataset.shiftGridScale = scale.toFixed(3);
    };

    const updateDisplay = () => {
      const viewportHeight = window.visualViewport?.height || window.innerHeight;
      const containerTop = scrollContainer.getBoundingClientRect().top;
      const messageRegion = form.ownerDocument.querySelector(
        "[data-message-region]"
      );
      const messageRegionHeight =
        messageRegion && !messageRegion.hidden
          ? messageRegion.getBoundingClientRect().height
          : 0;
      const availableHeight = calculateGridViewportHeight(
        viewportHeight,
        containerTop,
        messageRegionHeight
      );
      scrollContainer.style.setProperty(
        "--shift-grid-viewport-height",
        `${availableHeight.toFixed(0)}px`
      );

      const availableWidth = scrollContainer.clientWidth;
      const dimensions =
        availableWidth < 640 ? NARROW_DIMENSIONS : DESKTOP_DIMENSIONS;
      const scale = calculateAutoScale(availableWidth, dayCount, dimensions);
      applyScale(scale, dimensions);
    };

    let animationFrame = null;
    const scheduleDisplayUpdate = () => {
      if (animationFrame !== null) window.cancelAnimationFrame(animationFrame);
      animationFrame = window.requestAnimationFrame(() => {
        animationFrame = null;
        updateDisplay();
      });
    };

    window.addEventListener("resize", scheduleDisplayUpdate, { passive: true });
    window.visualViewport?.addEventListener("resize", scheduleDisplayUpdate, {
      passive: true,
    });
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(scheduleDisplayUpdate);
      observer.observe(scrollContainer);
    }

    updateDisplay();
    return { updateDisplay, scheduleDisplayUpdate };
  };

  const initialize = (documentObject) => {
    const form = documentObject.getElementById("shift-plan-form");
    if (!form || form.dataset.liveSummaryInitialized === "true") return null;

    const cellRecords = [...form.querySelectorAll("[data-shift-cell]")].map(
      (element) => {
        const row = element.closest("[data-shift-staff-row]");
        return {
          element,
          staffId: element.dataset.staffId,
          date: element.dataset.date,
          abilityLevel: Number(row?.dataset.abilityLevel) || 0,
          value: element.matches("select")
            ? element.value
            : element.dataset.shiftValue || "",
        };
      }
    );
    const targetCheckboxes = [
      ...form.querySelectorAll("[data-generation-target-checkbox]"),
    ];
    const staffSummaryElements = new Map(
      [...form.querySelectorAll("[data-staff-summary]")].map((element) => [
        `${element.dataset.staffId}:${element.dataset.staffSummary}`,
        element,
      ])
    );
    const daySummaryElements = new Map(
      [...form.querySelectorAll("[data-day-summary]")].map((element) => [
        `${element.dataset.date}:${element.dataset.daySummary}`,
        element,
      ])
    );
    const validationMarkers = [
      ...form.querySelectorAll("[data-server-validation-marker]"),
    ];
    const staleNotice = form.querySelector("[data-validation-stale-indicator]");
    const previousCellValues = new Map(
      cellRecords.map((cell) => [cell.element, cell.value])
    );
    const previousTargetValues = new Map(
      targetCheckboxes.map((checkbox) => [checkbox, checkbox.checked])
    );

    const markServerValidationStale = () => {
      if (form.dataset.serverValidationStale === "true") return;
      form.dataset.serverValidationStale = "true";
      if (staleNotice) staleNotice.hidden = false;
      validationMarkers.forEach((marker) => {
        marker.dataset.validationStale = "true";
        if (marker.title) {
          marker.dataset.originalValidationTitle = marker.title;
          marker.title = `保存時点の警告（入力変更後は未再検証）: ${marker.title}`;
        }
      });
    };

    const recalculate = ({ markStale = false } = {}) => {
      const startedAt = window.performance.now();
      let inputChanged = false;

      cellRecords.forEach((cell) => {
        const currentValue = cell.element.matches("select")
          ? cell.element.value
          : cell.element.dataset.shiftValue || "";
        if (previousCellValues.get(cell.element) !== currentValue) {
          inputChanged = true;
          previousCellValues.set(cell.element, currentValue);
        }
        cell.value = currentValue;
      });

      const generationTargetStaffIds = new Set();
      targetCheckboxes.forEach((checkbox) => {
        if (previousTargetValues.get(checkbox) !== checkbox.checked) {
          inputChanged = true;
          previousTargetValues.set(checkbox, checkbox.checked);
        }
        if (checkbox.checked) generationTargetStaffIds.add(String(checkbox.value));
      });

      const summaries = calculateSummaries(cellRecords, generationTargetStaffIds);
      let updatedElementCount = 0;

      summaries.staffSummaries.forEach((summary, staffId) => {
        STAFF_SUMMARY_KEYS.forEach((key) => {
          if (
            updateTextIfChanged(
              staffSummaryElements.get(`${staffId}:${key}`),
              summary[key]
            )
          ) {
            updatedElementCount += 1;
          }
        });
      });
      summaries.daySummaries.forEach((summary, currentDate) => {
        DAY_SUMMARY_KEYS.forEach((key) => {
          if (
            updateTextIfChanged(
              daySummaryElements.get(`${currentDate}:${key}`),
              summary[key]
            )
          ) {
            updatedElementCount += 1;
          }
        });
      });

      if (markStale && inputChanged) markServerValidationStale();

      const durationMs = window.performance.now() - startedAt;
      form.dataset.lastSummaryDurationMs = durationMs.toFixed(3);
      form.dispatchEvent(
        new CustomEvent("shift-grid:recalculated", {
          detail: { durationMs, updatedElementCount, inputChanged },
        })
      );
      return { ...summaries, durationMs, updatedElementCount, inputChanged };
    };

    form.addEventListener("change", (event) => {
      if (
        event.target.matches(
          "[data-shift-select], [data-generation-target-checkbox]"
        )
      ) {
        recalculate({ markStale: true });
      } else if (event.target.matches("[data-shift-condition-input]")) {
        markServerValidationStale();
      }
    });

    form.dataset.liveSummaryInitialized = "true";
    initializeGridDisplay(form);
    recalculate();
    return { recalculate, cellRecords };
  };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => initialize(document));
    } else {
      initialize(document);
    }
  }

  return {
    calculateSummaries,
    updateTextIfChanged,
    calculateAutoScale,
    calculateGridViewportHeight,
    initializeGridDisplay,
    initialize,
  };
});
