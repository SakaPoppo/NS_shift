const test = require("node:test");
const assert = require("node:assert/strict");

const {
  calculateSummaries,
  calculateAutoScale,
  calculateGridViewportHeight,
  updateTextIfChanged,
} = require("../../shifts/static/shifts/shift_plan_grid.js");

const mapValue = (map, key) => map.get(key);

test("勤務区分ごとの個人集計と日別集計をPython側と同じ基準で計算する", () => {
  const cells = [
    { staffId: 1, date: "2026-08-01", abilityLevel: 4, value: "day" },
    { staffId: 1, date: "2026-08-02", abilityLevel: 4, value: "night" },
    { staffId: 1, date: "2026-08-03", abilityLevel: 4, value: "off" },
    { staffId: 1, date: "2026-08-04", abilityLevel: 4, value: "off_request" },
    { staffId: 1, date: "2026-08-05", abilityLevel: 4, value: "after_night" },
    { staffId: 1, date: "2026-08-06", abilityLevel: 4, value: "paid_leave" },
    { staffId: 1, date: "2026-08-07", abilityLevel: 4, value: "special_leave" },
    { staffId: 1, date: "2026-08-08", abilityLevel: 4, value: "training" },
    { staffId: 1, date: "2026-08-09", abilityLevel: 4, value: "" },
  ];

  const result = calculateSummaries(cells, new Set(["1"]));

  assert.deepEqual(mapValue(result.staffSummaries, "1"), {
    day: 1,
    night: 1,
    off: 2,
  });
  assert.deepEqual(mapValue(result.daySummaries, "2026-08-01"), {
    day_count: 1,
    night_count: 0,
    day_ability_total: 4,
    night_ability_total: 0,
  });
  assert.deepEqual(mapValue(result.daySummaries, "2026-08-02"), {
    day_count: 0,
    night_count: 1,
    day_ability_total: 0,
    night_ability_total: 4,
  });
});

test("生成対象外スタッフは個人集計へ含め日別集計から除外する", () => {
  const cells = [
    { staffId: 1, date: "2026-08-01", abilityLevel: 3, value: "day" },
    { staffId: 2, date: "2026-08-01", abilityLevel: 5, value: "day" },
    { staffId: 2, date: "2026-08-02", abilityLevel: 5, value: "night" },
  ];

  const result = calculateSummaries(cells, new Set(["1"]));

  assert.deepEqual(mapValue(result.staffSummaries, "2"), {
    day: 1,
    night: 1,
    off: 0,
  });
  assert.deepEqual(mapValue(result.daySummaries, "2026-08-01"), {
    day_count: 1,
    night_count: 0,
    day_ability_total: 3,
    night_ability_total: 0,
  });
  assert.deepEqual(mapValue(result.daySummaries, "2026-08-02"), {
    day_count: 0,
    night_count: 0,
    day_ability_total: 0,
    night_ability_total: 0,
  });
});

test("同じ集計値ではDOMを書き換えない", () => {
  const element = { textContent: "3" };

  assert.equal(updateTextIfChanged(element, 3), false);
  assert.equal(updateTextIfChanged(element, 4), true);
  assert.equal(element.textContent, "4");
});

test("自動倍率は画面幅に応じて表を余白なく収める倍率を計算する", () => {
  const dimensions = { number: 28, target: 44, name: 128, level: 36, day: 40 };

  assert.ok(calculateAutoScale(2000, 31, dimensions) > 1);
  assert.ok(calculateAutoScale(400, 31, dimensions) < 0.3);
  assert.ok(calculateAutoScale(1200, 31, dimensions) > 0.7);
  assert.ok(calculateAutoScale(1200, 31, dimensions) < 0.8);

  const narrowDimensions = {
    number: 22,
    target: 36,
    name: 88,
    level: 32,
    day: 36,
  };
  const narrowScale = calculateAutoScale(358, 31, narrowDimensions);
  const scaledWidth =
    (narrowDimensions.number +
      narrowDimensions.target +
      narrowDimensions.name +
      narrowDimensions.level +
      34 * narrowDimensions.day) *
    narrowScale;
  assert.ok(narrowScale < 0.3);
  assert.ok(scaledWidth <= 358 + 1e-9);

  [28, 29, 30, 31].forEach((dayCount) => {
    [320, 390, 768, 1440].forEach((availableWidth) => {
      const responsiveDimensions =
        availableWidth < 640 ? narrowDimensions : dimensions;
      const scale = calculateAutoScale(
        availableWidth,
        dayCount,
        responsiveDimensions
      );
      const totalWidth =
        responsiveDimensions.number +
        responsiveDimensions.target +
        responsiveDimensions.name +
        responsiveDimensions.level +
        (dayCount + 3) * responsiveDimensions.day;
      assert.ok(Math.abs(totalWidth * scale - availableWidth) <= 1e-9);
    });
  });
});

test("通知バナーの有無でstableTopが同じならgrid縦サイズは変わらない", () => {
  const withoutMessage = calculateGridViewportHeight(900, 300, 0);
  const withMessage = calculateGridViewportHeight(900, 352, 52);

  assert.equal(withMessage, withoutMessage);
  assert.equal(withoutMessage, 588);
});

test("grid縦サイズはviewportの変化に追従しminimumHeightを守る", () => {
  assert.equal(calculateGridViewportHeight(1000, 300, 0), 688);
  assert.equal(calculateGridViewportHeight(1200, 300, 0), 888);
  assert.equal(calculateGridViewportHeight(400, 300, 0), 260);
  assert.equal(calculateGridViewportHeight(400, 300, 0, 12, 300), 300);
});

test("負の通知領域高と負の計算結果は安全に丸める", () => {
  assert.equal(calculateGridViewportHeight(900, 300, -100), 588);
  assert.equal(calculateGridViewportHeight(100, 300, 0), 260);
  assert.equal(calculateGridViewportHeight(900, 100, 300), 888);
});
