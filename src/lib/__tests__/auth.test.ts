// @vitest-environment node
import { describe, test, expect, vi, beforeEach } from "vitest";
import { SignJWT } from "jose";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

const mockCookieStore = {
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
};

vi.mock("next/headers", () => ({
  cookies: vi.fn(() => Promise.resolve(mockCookieStore)),
}));

import { createSession, getSession, deleteSession, verifySession } from "@/lib/auth";

const JWT_SECRET = new TextEncoder().encode("development-secret-key");

async function makeToken(userId: string, email: string, expiresIn = "7d") {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  return new SignJWT({ userId, email, expiresAt })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(expiresIn)
    .setIssuedAt()
    .sign(JWT_SECRET);
}

describe("createSession", () => {
  beforeEach(() => vi.clearAllMocks());

  test("sets auth-token cookie with httpOnly and correct options", async () => {
    await createSession("user123", "test@example.com");

    expect(mockCookieStore.set).toHaveBeenCalledWith(
      "auth-token",
      expect.any(String),
      expect.objectContaining({
        httpOnly: true,
        secure: false, // NODE_ENV is "test"
        sameSite: "lax",
        path: "/",
        expires: expect.any(Date),
      })
    );
  });

  test("token payload contains userId and email", async () => {
    await createSession("user42", "user@example.com");

    const [, token] = mockCookieStore.set.mock.calls[0];
    const { jwtVerify } = await import("jose");
    const { payload } = await jwtVerify(token, JWT_SECRET);

    expect(payload.userId).toBe("user42");
    expect(payload.email).toBe("user@example.com");
  });
});

describe("getSession", () => {
  beforeEach(() => vi.clearAllMocks());

  test("returns null when no cookie is present", async () => {
    mockCookieStore.get.mockReturnValue(undefined);
    expect(await getSession()).toBeNull();
  });

  test("returns session payload for a valid token", async () => {
    const token = await makeToken("user123", "test@example.com");
    mockCookieStore.get.mockReturnValue({ value: token });

    const session = await getSession();

    expect(session).toMatchObject({ userId: "user123", email: "test@example.com" });
  });

  test("returns null for an invalid token", async () => {
    mockCookieStore.get.mockReturnValue({ value: "not-a-valid-jwt" });
    expect(await getSession()).toBeNull();
  });

  test("returns null for an expired token", async () => {
    const token = await makeToken("user123", "test@example.com", "-1s");
    mockCookieStore.get.mockReturnValue({ value: token });
    expect(await getSession()).toBeNull();
  });
});

describe("deleteSession", () => {
  test("deletes the auth-token cookie", async () => {
    await deleteSession();
    expect(mockCookieStore.delete).toHaveBeenCalledWith("auth-token");
  });
});

describe("verifySession", () => {
  test("returns null when request has no auth cookie", async () => {
    const request = new NextRequest("http://localhost/api/test");
    expect(await verifySession(request)).toBeNull();
  });

  test("returns session payload for a valid token in request", async () => {
    const token = await makeToken("user123", "test@example.com");
    const request = new NextRequest("http://localhost/api/test", {
      headers: { cookie: `auth-token=${token}` },
    });

    const session = await verifySession(request);

    expect(session).toMatchObject({ userId: "user123", email: "test@example.com" });
  });

  test("returns null for an invalid token in request", async () => {
    const request = new NextRequest("http://localhost/api/test", {
      headers: { cookie: "auth-token=invalid-token" },
    });
    expect(await verifySession(request)).toBeNull();
  });

  test("returns null for an expired token in request", async () => {
    const token = await makeToken("user123", "test@example.com", "-1s");
    const request = new NextRequest("http://localhost/api/test", {
      headers: { cookie: `auth-token=${token}` },
    });
    expect(await verifySession(request)).toBeNull();
  });
});
