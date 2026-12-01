const { preference, resolveTheme } = require("../src/shared/theme/preference.ts");
test.each([
  [null, "system"],
  ["unknown", "system"],
  ["light", "light"],
  ["dark", "dark"],
])("reads stored preference %s", (stored, expected) => expect(preference(stored)).toBe(expected));
test.each([
  ["system", true, "dark"],
  ["system", false, "light"],
  ["dark", false, "dark"],
  ["light", true, "light"],
])("resolves %s with system dark %s", (mode, system, expected) =>
  expect(resolveTheme(mode, system)).toBe(expected),
);
