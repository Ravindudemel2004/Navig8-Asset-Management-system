module.exports = {
  testEnvironment: "node",
  testMatch: ["<rootDir>/tests/**/*.test.cjs"],
  transform: { "^.+\\.tsx?$": ["ts-jest", { tsconfig: { module: "CommonJS", target: "ES2022" } }] },
};
