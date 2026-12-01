import { http, HttpResponse } from "msw";
import type { DashboardStats } from "../features/admin/models/types";
import { SUPPORTED_WORK, supportedWorkTasks } from "../features/assets/models/supportedWork";
import { isRoom, type Location, type LocationInput } from "../features/assets/models/locations";

const createdAt = "2026-01-01T00:00:00Z";

interface AssetType {
  id: string;
  name: string;
  version: number;
  bookable: boolean;
  createdAt: string;
  updatedAt: string;
  attributes: { key: string; label: string; type: string; required: boolean }[];
}

interface Asset {
  id: string;
  name: string;
  typeId: string;
  locationId: string | null;
  status: string;
  attributes: Record<string, unknown>;
  tags: string[];
  bookable: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Tag {
  id: string;
  name: string;
}

interface Schema {
  id: string;
  title: string;
  approvedAt: string;
}

interface Booking {
  id: string;
  assetId: string;
  assetName: string;
  userId: string;
  userName: string;
  start: string;
  end: string;
  status: string;
  purpose: string;
  createdAt: string;
}

interface User {
  id: string;
  email: string;
  name: string;
  roles: string[];
}

const types: AssetType[] = [
  { id: "lab", name: "Laboratory", version: 1, bookable: true, createdAt, updatedAt: createdAt, attributes: [{ key: "capacity", label: "Capacity", type: "number", required: true }] },
  { id: "hall", name: "Lecture hall", version: 1, bookable: true, createdAt, updatedAt: createdAt, attributes: [{ key: "seats", label: "Seats", type: "number", required: true }] },
];

const assets: Asset[] = [
  { id: "lab-02", name: "Electronics Lab 02", typeId: "lab", locationId: "loc-1", status: "available", attributes: { capacity: 30 }, tags: [], bookable: true, createdAt, updatedAt: createdAt },
  { id: "hall-a", name: "Engineering Lecture Hall A", typeId: "hall", locationId: "loc-2", status: "available", attributes: { seats: 100 }, tags: [], bookable: true, createdAt, updatedAt: createdAt },
];

const locations: Location[] = [
  { id: "dept-1", name: "Computer Engineering", kind: "department", parentId: null },
  { id: "loc-1", name: "Electronics Lab", kind: "lab", parentId: "dept-1" },
  { id: "loc-2", name: "Lecture Hall A", kind: "lecture_room", parentId: "dept-1" },
];

function isAssignedRoom(id: unknown) {
  return locations.some(place => place.id === id && isRoom(place.kind)
    && locations.some(parent => parent.id === place.parentId && parent.kind === "department"));
}
const tags: Tag[] = [{ id: "tag-1", name: "Computer" }];
const schemas: Schema[] = [{ id: "schema-microscope", title: "Microscope", approvedAt: "2026-01-10T00:00:00Z" }];
const bookings: Booking[] = [
  { id: "bk-1", assetId: "hall-a", assetName: "Engineering Lecture Hall A", userId: "preview-student", userName: "Student", start: "2026-02-01T10:00:00Z", end: "2026-02-01T11:00:00Z", status: "PENDING", purpose: "Lecture", createdAt: "2026-01-15T00:00:00Z" },
];

const admin: User = { id: "preview-admin", email: "admin@efac.test", name: "Admin", roles: ["admin"] };
const student: User = { id: "preview-student", email: "student@efac.test", name: "Student", roles: ["student"] };

const tokenKey = "token";

function token() {
  return typeof localStorage === "undefined" ? null : localStorage.getItem(tokenKey);
}

function signedIn(request: Request) {
  const current = token();
  return !!current && request.headers.get("Authorization") === `Bearer ${current}`;
}

function currentUser() {
  return token() === "admin-token" ? admin : token() === "student-token" ? student : null;
}

function isAdmin(request: Request) {
  return signedIn(request) && currentUser()?.roles.includes("admin") === true;
}

function unauthorized() {
  return HttpResponse.json({ error: { code: "unauthorized", message: "Invalid login or session." } }, { status: 401 });
}

function forbidden() {
  return HttpResponse.json({ error: { code: "forbidden", message: "Requires admin role" } }, { status: 403 });
}

export const handlers = [
  http.post("/api/v1/auth/register", async ({ request }) => {
    const data = await request.json() as { email?: string; password?: string };
    if (!data?.email || !data?.password) {
      return HttpResponse.json({ error: { code: "validation", message: "Email and password required" } }, { status: 422 });
    }
    if (data.password.length < 8) {
      return HttpResponse.json({ error: { code: "validation", message: "Use a password of at least eight characters" } }, { status: 422 });
    }
    return HttpResponse.json({ id: "new-user", name: data.email.split("@")[0], email: data.email, roles: ["student"] }, { status: 201 });
  }),

  http.post("/api/v1/auth/login", async ({ request }) => {
    const data = await request.json() as { email?: string; password?: string };
    let session: string | null = null;
    let user = null;
    if (data?.email === "admin" && data?.password === "adminpass") {
      session = "admin-token";
      user = admin;
    } else if (data?.email === "student@efac.test" && data?.password === "studentpass") {
      session = "student-token";
      user = student;
    }
    if (!session || !user) return unauthorized();
    localStorage.setItem(tokenKey, session);
    return HttpResponse.json({ token: session, user });
  }),

  http.get("/api/v1/auth/me", ({ request }) => {
    const user = signedIn(request) ? currentUser() : null;
    return user ? HttpResponse.json(user) : unauthorized();
  }),

  http.get("/api/v1/dashboard", ({ request }) => {
    if (!isAdmin(request)) return signedIn(request) ? forbidden() : unauthorized();
    const bookingStatuses: Record<string, number> = {
      PENDING: 0, NEGOTIATING: 0, APPROVED: 0, REJECTED: 0, CANCELLED: 0,
    };
    const requesters = new Map<string, DashboardStats["requesterBookings"][number]>();
    for (const booking of bookings) {
      bookingStatuses[booking.status] = (bookingStatuses[booking.status] ?? 0) + 1;
      const user = [admin, student].find(account => account.id === booking.userId);
      const row: DashboardStats["requesterBookings"][number] = requesters.get(booking.userId) ?? {
        userId: booking.userId, email: user?.email ?? null, role: user?.roles[0] ?? null,
        total: 0, statuses: {},
      };
      row.total += 1;
      row.statuses[booking.status] = (row.statuses[booking.status] ?? 0) + 1;
      requesters.set(booking.userId, row);
    }
    return HttpResponse.json({
      assets: assets.length,
      pending: bookingStatuses.PENDING,
      users: 2,
      totalBookings: bookings.length,
      bookingStatuses,
      requesterBookings: [...requesters.values()].sort((a, b) => b.total - a.total),
    } satisfies DashboardStats);
  }),

  http.get("/api/v1/users", ({ request }) => isAdmin(request)
    ? HttpResponse.json([admin, student])
    : signedIn(request) ? forbidden() : unauthorized()),

  http.get("/api/v1/asset-types", () => HttpResponse.json(types)),

  http.get("/api/v1/asset-types/:id", ({ params }) => {
    const type = types.find((t) => t.id === params.id);
    return type
      ? HttpResponse.json(type)
      : HttpResponse.json({ error: { code: "not_found", message: "Asset type not found" } }, { status: 404 });
  }),

  http.post("/api/v1/asset-types", async ({ request }) => {
    if (!isAdmin(request)) return forbidden();
    const data = await request.json() as { name?: string; bookable?: boolean; attributes?: unknown[] };
    const created = { id: `type-${Date.now()}`, name: data.name ?? "Untitled", version: 1, bookable: data.bookable ?? true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), attributes: (data.attributes ?? []) as { key: string; label: string; type: string; required: boolean }[] };
    types.push(created as typeof types[number]);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch("/api/v1/asset-types/:id", async ({ request, params }) => {
    if (!isAdmin(request)) return forbidden();
    const index = types.findIndex((t) => t.id === params.id);
    if (index === -1) return HttpResponse.json({ error: { code: "not_found", message: "Asset type not found" } }, { status: 404 });
    const data = await request.json() as Record<string, unknown>;
    types[index] = { ...types[index], ...data, version: types[index].version + 1, updatedAt: new Date().toISOString() };
    return HttpResponse.json(types[index]);
  }),

  http.delete("/api/v1/asset-types/:id", ({ request, params }) => {
    if (!isAdmin(request)) return signedIn(request) ? forbidden() : unauthorized();
    const index = types.findIndex(type => type.id === params.id);
    if (index === -1) return HttpResponse.json({ detail: "Asset type not found" }, { status: 404 });
    if (assets.some(asset => asset.typeId === params.id)) {
      return HttpResponse.json({ detail: "This asset type is still in use by existing assets." }, { status: 409 });
    }
    types.splice(index, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get("/api/v1/assets", ({ request }) => {
    const params = new URL(request.url).searchParams;
    const query = (params.get("query") ?? "").trim().toLowerCase();
    const words = query.match(/[\p{L}\p{N}]+/gu) ?? [];
    const typeId = params.get("typeId") ?? "";
    const locationId = params.get("locationId") ?? "";
    const status = params.get("status") ?? "";
    const tagFilter = params.getAll("tags");
    const page = Math.max(1, Number(params.get("page")) || 1);
    const pageSize = Math.max(1, Math.min(200, Number(params.get("pageSize")) || 50));
    const matched = assets.filter((a) =>
      (isAdmin(request) || words.length === 0
        ? a.name.toLowerCase().includes(query)
        : words.every(word => a.name.toLowerCase().includes(word)
          || supportedWorkTasks(a.attributes[SUPPORTED_WORK]).some(task => task.toLowerCase().includes(word)))) &&
      (!typeId || a.typeId === typeId) &&
      (!locationId || a.locationId === locationId || locations.some(place => place.id === a.locationId && place.parentId === locationId)) &&
      (!status || a.status === status) &&
      tagFilter.every((t) => a.tags.includes(t)),
    ).sort((a, b) =>
      Number(b.name.toLowerCase() === query) - Number(a.name.toLowerCase() === query)
      || Number(b.name.toLowerCase().includes(query)) - Number(a.name.toLowerCase().includes(query))
      || a.name.localeCompare(b.name)
    );
    return HttpResponse.json({
      assets: matched.slice((page - 1) * pageSize, page * pageSize),
      meta: { total: matched.length, page, pageSize, totalPages: Math.ceil(matched.length / pageSize) },
    });
  }),

  http.get("/api/v1/assets/:id", ({ params }) => {
    const asset = assets.find((a) => a.id === params.id);
    if (!asset) return HttpResponse.json({ error: { code: "not_found", message: "Asset not found" } }, { status: 404 });
    const type = types.find((t) => t.id === asset.typeId);
    const location = locations.find(place => place.id === asset.locationId) ?? null;
    const department = locations.find(place => place.id === location?.parentId && place.kind === "department") ?? null;
    return HttpResponse.json({ ...asset, bookable: type?.bookable ?? true, location, department });
  }),

  http.post("/api/v1/assets", async ({ request }) => {
    if (!isAdmin(request)) return forbidden();
    const data = await request.json() as Record<string, unknown>;
    if (!isAssignedRoom(data.locationId)) return HttpResponse.json({ detail: "Select a room." }, { status: 422 });
    const now = new Date().toISOString();
    const created = { id: `asset-${Date.now()}`, name: String(data.name ?? "Untitled"), typeId: String(data.typeId ?? ""), locationId: (data.locationId as string | null) ?? null, status: (data.status as string) ?? "available", attributes: (data.attributes as Record<string, unknown>) ?? {}, tags: (data.tags as string[]) ?? [], bookable: true, createdAt: now, updatedAt: now };
    assets.push(created as typeof assets[number]);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch("/api/v1/assets/:id", async ({ request, params }) => {
    if (!isAdmin(request)) return forbidden();
    const index = assets.findIndex((a) => a.id === params.id);
    if (index === -1) return HttpResponse.json({ error: { code: "not_found", message: "Asset not found" } }, { status: 404 });
    const data = await request.json() as Record<string, unknown>;
    if ("locationId" in data && !isAssignedRoom(data.locationId)) {
      return HttpResponse.json({ detail: "Select a room." }, { status: 422 });
    }
    assets[index] = { ...assets[index], ...data, updatedAt: new Date().toISOString() } as typeof assets[number];
    return HttpResponse.json(assets[index]);
  }),

  http.patch("/api/v1/assets/:id/supported-work", async ({ request, params }) => {
    if (!isAdmin(request)) return signedIn(request) ? forbidden() : unauthorized();
    const asset = assets.find(item => item.id === params.id);
    if (!asset) return HttpResponse.json({ detail: "Asset not found" }, { status: 404 });
    const { tasks } = await request.json() as { tasks: string[] };
    asset.attributes = { ...asset.attributes, [SUPPORTED_WORK]: tasks };
    return HttpResponse.json(asset);
  }),

  http.delete("/api/v1/assets/:id", ({ request, params }) => {
    if (!isAdmin(request)) return forbidden();
    const index = assets.findIndex((a) => a.id === params.id);
    if (index === -1) return HttpResponse.json({ error: { code: "not_found", message: "Asset not found" } }, { status: 404 });
    assets.splice(index, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get("/api/v1/locations", () => HttpResponse.json(locations)),

  http.post("/api/v1/locations", async ({ request }) => {
    if (!isAdmin(request)) return signedIn(request) ? forbidden() : unauthorized();
    const data = await request.json() as LocationInput;
    if (data.kind !== "department" && !locations.some(place => place.id === data.parentId && place.kind === "department")) {
      return HttpResponse.json({ detail: "Select a department for this room." }, { status: 422 });
    }
    const created = { ...data, id: `loc-${Date.now()}` };
    locations.push(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch("/api/v1/locations/:id", async ({ request, params }) => {
    if (!isAdmin(request)) return signedIn(request) ? forbidden() : unauthorized();
    const place = locations.find(item => item.id === params.id);
    if (!place) return HttpResponse.json({ detail: "Location not found." }, { status: 404 });
    const data = { ...place, ...await request.json() as Partial<LocationInput> };
    if (isRoom(data.kind) && !locations.some(parent => parent.id === data.parentId && parent.id !== place.id && parent.kind === "department")) {
      return HttpResponse.json({ detail: "Select a department for this room." }, { status: 422 });
    }
    if ((isRoom(data.kind) && locations.some(room => room.parentId === place.id))
      || (data.kind === "department" && assets.some(asset => asset.locationId === place.id))) {
      return HttpResponse.json({ detail: "Move dependent rooms or assets before changing the location type." }, { status: 409 });
    }
    Object.assign(place, data);
    return HttpResponse.json(place);
  }),

  http.get("/api/v1/tags", () => HttpResponse.json(tags)),

  http.post("/api/v1/tags", async ({ request }) => {
    if (!isAdmin(request)) return forbidden();
    const data = await request.json() as { name: string };
    const created = { id: `tag-${Date.now()}`, name: data.name };
    tags.push(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.get("/api/v1/schema-import/schemas", ({ request }) => isAdmin(request)
    ? HttpResponse.json(schemas)
    : signedIn(request) ? forbidden() : unauthorized()),

  http.delete("/api/v1/schema-import/schemas/:id", ({ request, params }) => {
    if (!isAdmin(request)) return signedIn(request) ? forbidden() : unauthorized();
    const index = schemas.findIndex(schema => schema.id === params.id);
    if (index >= 0) schemas.splice(index, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get("/api/v1/schema-import/:key/preview", ({ request, params }) => {
    if (!isAdmin(request)) return forbidden();
    const schema = schemas.find((s) => s.id === params.key);
    if (!schema) return HttpResponse.json({ error: { code: "not_found", message: "Schema not found" } }, { status: 404 });
    return HttpResponse.json({
      schemaId: params.key,
      draft: { name: schema.title, attributes: [{ key: "magnification", label: "Magnification", type: "number", required: true }] },
      warnings: [],
    });
  }),

  http.post("/api/v1/schema-import/:key/import", ({ request, params }) => {
    if (!isAdmin(request)) return forbidden();
    const existing = types.find((t) => t.id === params.key);
    if (existing) return HttpResponse.json({ assetTypeId: existing.id });
    const schema = schemas.find((s) => s.id === params.key);
    const created = { id: String(params.key), name: schema?.title ?? String(params.key), version: 1, bookable: true, createdAt, updatedAt: createdAt, attributes: [{ key: "magnification", label: "Magnification", type: "number", required: true }] };
    types.push(created);
    return HttpResponse.json({ assetTypeId: created.id });
  }),

  http.post("/api/v1/bookings", async ({ request }) => {
    if (!signedIn(request)) return unauthorized();
    const data = await request.json() as { assetId: string; start: string; end: string; purpose?: string };
    const booking = { id: `bk-${Date.now()}`, assetId: data.assetId, assetName: assets.find((a) => a.id === data.assetId)?.name ?? data.assetId, userId: student.id, userName: student.name, start: data.start, end: data.end, status: "PENDING", purpose: data.purpose ?? "", createdAt: new Date().toISOString() };
    bookings.push(booking);
    return HttpResponse.json(booking, { status: 201 });
  }),

  http.get("/api/v1/bookings/mine", ({ request }) => signedIn(request)
    ? HttpResponse.json(bookings.filter((b) => b.userId === student.id))
    : unauthorized()),

  http.get("/api/v1/bookings", ({ request }) => {
    if (!isAdmin(request)) return signedIn(request) ? forbidden() : unauthorized();
    const status = new URL(request.url).searchParams.get("status");
    return HttpResponse.json(bookings.filter(booking => !status || booking.status === status).map(booking => {
      const asset = assets.find(item => item.id === booking.assetId);
      const requester = [student, admin].find(user => user.id === booking.userId);
      return {
        ...booking,
        requesterEmail: requester?.email ?? null,
        requesterRole: requester?.roles[0] ?? null,
        assetTypeName: types.find(type => type.id === asset?.typeId)?.name ?? null,
        locationName: locations.find(location => location.id === asset?.locationId)?.name ?? null,
      };
    }));
  }),

  http.post("/api/v1/bookings/:id/decision", async ({ request, params }) => {
    if (!isAdmin(request)) return forbidden();
    const data = await request.json() as { decision: string; proposedStart?: string; proposedEnd?: string };
    const index = bookings.findIndex((b) => b.id === params.id);
    if (index === -1) return HttpResponse.json({ error: { code: "not_found", message: "Booking not found" } }, { status: 404 });
    const statusMap: Record<string, string> = { APPROVE: "APPROVED", REJECT: "REJECTED", NEGOTIATE: "NEGOTIATING" };
    bookings[index] = {
      ...bookings[index],
      status: statusMap[data.decision] ?? bookings[index].status,
      ...(data.proposedStart ? { start: data.proposedStart } : {}),
      ...(data.proposedEnd ? { end: data.proposedEnd } : {}),
    };
    return HttpResponse.json(bookings[index]);
  }),

  http.post("/api/v1/bookings/:id/cancel", ({ request, params }) => {
    if (!signedIn(request)) return unauthorized();
    const index = bookings.findIndex((b) => b.id === params.id);
    if (index === -1) return HttpResponse.json({ error: { code: "not_found", message: "Booking not found" } }, { status: 404 });
    if (bookings[index].userId !== student.id) return forbidden();
    if (!["PENDING", "NEGOTIATING", "APPROVED"].includes(bookings[index].status)) {
      return HttpResponse.json({ error: { code: "conflict", message: "Booking is already closed" } }, { status: 409 });
    }
    bookings[index] = { ...bookings[index], status: "CANCELLED" };
    return HttpResponse.json(bookings[index]);
  }),

  http.get("/api/v1/reports/:kind", ({ request, params }) => {
    if (!isAdmin(request)) return forbidden();
    if (params.kind === "utilization") {
      return HttpResponse.json({ type: "utilization", rows: assets.map((a) => ({ asset: a.name, approvedBookings: bookings.filter((b) => b.assetId === a.id && b.status === "APPROVED").length })) });
    }
    if (params.kind === "maintenance") {
      return HttpResponse.json({ type: "maintenance", rows: assets.filter((a) => a.status === "maintenance").map((a) => ({ asset: a.name, status: a.status })) });
    }
    return HttpResponse.json({ type: "availability", rows: assets.map((a) => ({ asset: a.name, status: a.status })) });
  }),

  http.get("/api/v1/external", () => HttpResponse.json([
    { system: "gym", url: "https://gym.example.edu" },
    { system: "auditorium", url: "https://auditorium.example.edu" },
    { system: "library", url: "https://library.example.edu" },
  ])),

  http.all("/api/v1/*", () =>
    HttpResponse.json(
      { error: { code: "fixture_unavailable", message: "This workflow requires the live API." } },
      { status: 501 },
    ),
  ),
];
