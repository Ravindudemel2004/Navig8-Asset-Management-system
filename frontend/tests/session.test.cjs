const {
  expireSession,
  getSessionExpiration,
  SESSION_EXPIRED_EVENT,
  SESSION_TOKEN_KEY,
} = require("../src/shared/api/session.ts");

const tokenWithPayload = payload => `header.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.signature`;

test("uses the JWT expiration claim as a millisecond deadline", () => {
  expect(getSessionExpiration(tokenWithPayload({ exp: 42 }))).toBe(42_000);
  expect(getSessionExpiration(tokenWithPayload({ exp: 0 }))).toBe(0);
});

test("leaves tokens without a valid expiration to server validation", () => {
  expect(getSessionExpiration("admin-token")).toBeNull();
  expect(getSessionExpiration("header.invalid.signature")).toBeNull();
  expect(getSessionExpiration(tokenWithPayload({ exp: "42" }))).toBeNull();
});

test("a stale request cannot expire a newer session", () => {
  const storage = new Map([[SESSION_TOKEN_KEY, "new-token"]]);
  const listener = jest.fn();
  global.window = Object.assign(new EventTarget(), {
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      removeItem: key => storage.delete(key),
    },
  });
  window.addEventListener(SESSION_EXPIRED_EVENT, listener);
  try {
    expireSession("old-token");
    expect(storage.get(SESSION_TOKEN_KEY)).toBe("new-token");
    expect(listener).not.toHaveBeenCalled();
    expireSession("new-token");
    expect(storage.has(SESSION_TOKEN_KEY)).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);
  } finally {
    delete global.window;
  }
});
