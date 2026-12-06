import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ACCEPT_HEADER = [{ key: "Accept", value: "application/json" }];
const MAIN_AUTH = { key: "Authorization", value: "Bearer {{accessToken}}", type: "text" };
const GENERATOR_AUTH = { key: "Authorization", value: "Bearer {{generatorServiceToken}}", type: "text" };

const pretty = (value) => JSON.stringify(value, null, 2);
const test = (...lines) => [{ listen: "test", script: { type: "text/javascript", exec: lines } }];
const save = (variable, expression) => test(
  "if (pm.response.code >= 200 && pm.response.code < 300) {",
  "  const json = pm.response.json();",
  `  const value = ${expression};`,
  `  if (value) pm.collectionVariables.set("${variable}", value);`,
  "}",
);

function request(name, method, path, { service = "main", auth = "none", body, headers = [], description, events, formdata } = {}) {
  const base = service === "generator" ? "{{generatorBaseUrl}}" : "{{baseUrl}}";
  const header = [...ACCEPT_HEADER];
  if (auth === "main") header.push(MAIN_AUTH);
  if (auth === "generator") header.push(GENERATOR_AUTH);
  if (body !== undefined) header.push({ key: "Content-Type", value: "application/json" });
  for (const extra of headers) {
    const existing = header.findIndex(({ key }) => key.toLowerCase() === extra.key.toLowerCase());
    if (existing >= 0) header[existing] = extra;
    else header.push(extra);
  }
  const req = { method, header, url: `${base}${path}` };
  if (description) req.description = description;
  if (body !== undefined) req.body = { mode: "raw", raw: pretty(body), options: { raw: { language: "json" } } };
  if (formdata) req.body = { mode: "formdata", formdata };
  const item = { name, request: req, response: [] };
  if (events) item.event = events;
  return item;
}

const folder = (name, item, description) => ({ name, ...(description ? { description } : {}), item });

const schemaExample = {
  type: "object",
  title: "Laboratory Equipment",
  required: ["property_id", "name", "location", "supported_work"],
  properties: {
    property_id: { type: "string", description: "Unique equipment identifier" },
    name: { type: "string", description: "Display name" },
    location: { type: "string", description: "Assigned room" },
    supported_work: { type: "array", items: { type: "string" }, default: ["materials testing"] },
    manufacturer: { type: "string" },
    max_load_kg: { type: "number", minimum: 0 },
  },
};

const mainFolders = [
  folder("Health", [
    request("Service health", "GET", "/health"),
    request("API root", "GET", "/"),
    request("Versioned health", "GET", "/api/v1/health"),
  ]),
  folder("Authentication & Users", [
    request("Register student", "POST", "/api/v1/auth/register", { body: { email: "student@example.edu", password: "ChangeMe123!" } }),
    request("Login (JSON)", "POST", "/api/v1/auth/login", {
      body: { email: "{{loginEmail}}", password: "{{loginPassword}}" },
      events: test(
        "pm.test(\"Login succeeded\", () => pm.expect(pm.response.code).to.equal(200));",
        "if (pm.response.code === 200) pm.collectionVariables.set(\"accessToken\", pm.response.json().token);",
      ),
      description: "Logs in with email or an administrator username and stores the JWT in accessToken.",
    }),
    request("OAuth2 password token", "POST", "/api/v1/auth/token", {
      headers: [{ key: "Content-Type", value: "application/x-www-form-urlencoded" }],
      description: "OAuth2-compatible alternative to JSON login. Stores access_token in accessToken.",
      events: test("if (pm.response.code === 200) pm.collectionVariables.set(\"accessToken\", pm.response.json().access_token);"),
    }),
    request("Current user", "GET", "/api/v1/auth/me", { auth: "main" }),
    request("List users (admin)", "GET", "/api/v1/users", { auth: "main" }),
  ]),
  folder("Asset Types", [
    request("List asset types", "GET", "/api/v1/asset-types"),
    request("Create asset type (admin)", "POST", "/api/v1/asset-types", {
      auth: "main",
      body: { name: "Universal Testing Machines", bookable: true, attributes: [
        { key: "manufacturer", label: "Manufacturer", type: "string", required: true },
        { key: "max_load_kg", label: "Maximum load", type: "number", required: false, unit: "kg" },
        { key: "supported_work", label: "Supported work", type: "array", required: true },
      ] },
      events: save("assetTypeId", "json.id"),
    }),
    request("Get asset type", "GET", "/api/v1/asset-types/{{assetTypeId}}"),
    request("Update asset type (admin)", "PATCH", "/api/v1/asset-types/{{assetTypeId}}", { auth: "main", body: { name: "Universal Testing Machines - Updated", bookable: true } }),
    request("Delete asset type (admin)", "DELETE", "/api/v1/asset-types/{{assetTypeId}}", { auth: "main", description: "Succeeds only when no assets use this type." }),
  ]),
  folder("Assets", [
    request("Search assets", "GET", "/api/v1/assets?query=testing&typeId={{assetTypeId}}&locationId={{roomId}}&status=available&tags={{tagId}}&page=1&pageSize=50"),
    request("Create asset (admin)", "POST", "/api/v1/assets", {
      auth: "main",
      body: { name: "Instron 3367", typeId: "{{assetTypeId}}", locationId: "{{roomId}}", tags: ["{{tagId}}"], status: "available", attributes: { manufacturer: "Instron", max_load_kg: 30000, supported_work: ["tensile testing", "compression testing"] } },
      events: save("assetId", "json.id"),
    }),
    request("Get asset", "GET", "/api/v1/assets/{{assetId}}"),
    request("Update asset (admin)", "PATCH", "/api/v1/assets/{{assetId}}", { auth: "main", body: { status: "maintenance", attributes: { manufacturer: "Instron", max_load_kg: 30000, supported_work: ["tensile testing"] } } }),
    request("Update supported work (admin)", "PATCH", "/api/v1/assets/{{assetId}}/supported-work", { auth: "main", body: { tasks: ["tensile testing", "compression testing", "bend testing"] } }),
    request("Upload asset photo (admin)", "POST", "/api/v1/assets/{{assetId}}/photo", { auth: "main", formdata: [{ key: "file", type: "file", src: "/path/to/asset-photo.jpg" }], description: "Choose a jpg, jpeg, png, webp, or gif file (up to the configured upload limit)." }),
    request("Delete asset (admin)", "DELETE", "/api/v1/assets/{{assetId}}", { auth: "main" }),
  ]),
  folder("Locations & Tags", [
    request("List locations", "GET", "/api/v1/locations"),
    request("Create department (admin)", "POST", "/api/v1/locations", { auth: "main", body: { name: "Department of Mechanical Engineering", kind: "department", parentId: null }, events: save("departmentId", "json.id") }),
    request("Create room (admin)", "POST", "/api/v1/locations", { auth: "main", body: { name: "Materials Testing Lab", kind: "lab", parentId: "{{departmentId}}" }, events: save("roomId", "json.id") }),
    request("Update location (admin)", "PATCH", "/api/v1/locations/{{roomId}}", { auth: "main", body: { name: "Advanced Materials Lab", kind: "lab", parentId: "{{departmentId}}" } }),
    request("List tags", "GET", "/api/v1/tags"),
    request("Create tag (admin)", "POST", "/api/v1/tags", { auth: "main", body: { name: "materials-testing" }, events: save("tagId", "json.id") }),
  ]),
  folder("Bookings", [
    request("Request booking", "POST", "/api/v1/bookings", { auth: "main", body: { assetId: "{{assetId}}", start: "{{bookingStart}}", end: "{{bookingEnd}}", purpose: "Final-year tensile test" }, events: save("bookingId", "json.id") }),
    request("My bookings", "GET", "/api/v1/bookings/mine", { auth: "main" }),
    request("List bookings (admin)", "GET", "/api/v1/bookings?status=PENDING", { auth: "main" }),
    request("Cancel booking", "POST", "/api/v1/bookings/{{bookingId}}/cancel", { auth: "main" }),
    request("Approve booking (admin)", "POST", "/api/v1/bookings/{{bookingId}}/decision", { auth: "main", body: { decision: "APPROVE", proposedStart: null, proposedEnd: null } }),
    request("Negotiate booking (admin)", "POST", "/api/v1/bookings/{{bookingId}}/decision", { auth: "main", body: { decision: "NEGOTIATE", proposedStart: "{{bookingStart}}", proposedEnd: "{{bookingEnd}}" } }),
    request("Booking report (admin)", "GET", "/api/v1/reports/{{reportKind}}", { auth: "main", description: "reportKind: availability, maintenance, or utilization." }),
    request("Admin dashboard", "GET", "/api/v1/dashboard", { auth: "main" }),
  ]),
  folder("Schema Import (Main API)", [
    request("List approved schemas", "GET", "/api/v1/schema-import/schemas", { auth: "main" }),
    request("Preview schema import", "GET", "/api/v1/schema-import/{{schemaId}}/preview", { auth: "main" }),
    request("Import schema as asset type", "POST", "/api/v1/schema-import/{{schemaId}}/import", { auth: "main", body: { bookable: true }, events: save("assetTypeId", "json.assetTypeId") }),
    request("Delete approved schema", "DELETE", "/api/v1/schema-import/schemas/{{schemaId}}", { auth: "main" }),
  ]),
  folder("Schema Generation Proxy (Main API)", [
    request("Generate proposal", "POST", "/api/v1/schema-generation/generate", { auth: "main", body: { property_name: "Universal testing machine" }, events: save("proposalId", "json.proposal_id") }),
    request("List proposals", "GET", "/api/v1/schema-generation/proposals?status=PENDING", { auth: "main" }),
    request("Update proposal", "PUT", "/api/v1/schema-generation/proposals/{{proposalId}}", { auth: "main", body: { schema_definition: schemaExample } }),
    request("Revise proposal", "POST", "/api/v1/schema-generation/proposals/{{proposalId}}/revise", { auth: "main", body: { revision_instruction: "Add manufacturer and maximum load fields with validation." } }),
    request("Approve proposal", "POST", "/api/v1/schema-generation/proposals/{{proposalId}}/approve", { auth: "main" }),
    request("Reject proposal", "POST", "/api/v1/schema-generation/proposals/{{proposalId}}/reject", { auth: "main", body: { reason: "The generated fields do not match the equipment inventory." } }),
    request("List generated schemas", "GET", "/api/v1/schema-generation/schemas", { auth: "main" }),
    request("Import generated schema", "POST", "/api/v1/schema-generation/schemas/{{schemaId}}/import", { auth: "main", body: { bookable: true }, events: save("assetTypeId", "json.assetTypeId") }),
  ]),
  folder("External Facilities", [request("Facility links", "GET", "/api/v1/external")]),
];

const generatorFolders = [
  folder("Generator Service Info", [
    request("Generator root", "GET", "/", { service: "generator" }),
    request("Generator health", "GET", "/health", { service: "generator" }),
  ]),
  folder("Generator Proposals (Direct API)", [
    request("Generate proposal directly", "POST", "/api/v1/generate", { service: "generator", auth: "generator", body: { property_name: "Universal testing machine", api_key: null, model: null }, events: save("proposalId", "json.proposal_id") }),
    request("Generator route diagnostics", "GET", "/api/v1/generate/debug/routes", { service: "generator", auth: "generator" }),
    request("List proposals directly", "GET", "/api/v1/proposals?status=PENDING&property_name=testing&limit=20&offset=0", { service: "generator", auth: "generator" }),
    request("Get proposal directly", "GET", "/api/v1/proposals/{{proposalId}}", { service: "generator", auth: "generator" }),
    request("Update proposal directly", "PUT", "/api/v1/proposals/{{proposalId}}", { service: "generator", auth: "generator", body: { schema_definition: schemaExample } }),
    request("Revise proposal directly", "POST", "/api/v1/proposals/{{proposalId}}/revise", { service: "generator", auth: "generator", body: { revision_instruction: "Add a calibrated_at date field.", api_key: null, model: null } }),
    request("Reject proposal directly", "POST", "/api/v1/proposals/{{proposalId}}/reject", { service: "generator", auth: "generator", body: { reason: "Missing mandatory inventory fields." } }),
    request("Approve proposal directly", "POST", "/api/v1/approvals/proposals/{{proposalId}}/approve", { service: "generator", auth: "generator", body: { approved_by: null }, events: save("schemaId", "json.schema_id") }),
  ]),
  folder("Approved Schemas (Direct API)", [
    request("List approved schemas directly", "GET", "/api/v1/schemas?property_name=testing&limit=20&offset=0", { service: "generator", auth: "generator" }),
    request("Dashboard statistics", "GET", "/api/v1/schemas/dashboard/stats", { service: "generator", auth: "generator", description: "Declared after the dynamic schema_id route in the current service; if it returns 404, move this route above /{schema_id}." }),
    request("Get approved schema", "GET", "/api/v1/schemas/{{schemaId}}", { service: "generator", auth: "generator" }),
    request("Get schema versions", "GET", "/api/v1/schemas/{{schemaId}}/versions", { service: "generator", auth: "generator" }),
    request("Export JSON Schema", "GET", "/api/v1/schemas/{{schemaId}}/export", { service: "generator", auth: "generator" }),
    request("Delete approved schema", "DELETE", "/api/v1/schemas/{{schemaId}}", { service: "generator", auth: "generator" }),
  ]),
  folder("MCP Transport", [
    request("Initialize MCP session", "POST", "/mcp", {
      service: "generator", auth: "generator",
      headers: [{ key: "Accept", value: "application/json, text/event-stream" }, { key: "MCP-Protocol-Version", value: "2025-06-18" }],
      body: { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "Postman", version: "1.0.0" } } },
      description: "MCP Streamable HTTP initialization. Copy the Mcp-Session-Id response header into the mcpSessionId variable for subsequent MCP requests.",
      events: test("const session = pm.response.headers.get(\"Mcp-Session-Id\");", "if (session) pm.collectionVariables.set(\"mcpSessionId\", session);"),
    }),
  ]),
];

// OAuth2PasswordRequestForm must be URL-encoded; assign the form body after building the request.
const tokenRequest = mainFolders[1].item[2].request;
tokenRequest.body = { mode: "urlencoded", urlencoded: [
  { key: "username", value: "{{loginEmail}}", type: "text" },
  { key: "password", value: "{{loginPassword}}", type: "text" },
  { key: "grant_type", value: "password", type: "text" },
  { key: "scope", value: "", type: "text" },
] };

const collection = {
  info: {
    _postman_id: "7ff94920-2055-4de8-93f2-81830c20e199",
    name: "Navig8 EFac APIs",
    description: "Runnable examples for the main Navig8 EFac API and Property Schema Generator. Run Login first to populate accessToken. Direct generator endpoints require an internal service JWT signed with GENERATOR_SECRET_KEY; normal main-API JWTs are intentionally not accepted.",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
  },
  item: [folder("Main API", mainFolders), folder("Schema Generator Service", generatorFolders)],
  event: [{
    listen: "prerequest",
    script: {
      type: "text/javascript",
      exec: [
        "// Keep booking examples valid: tomorrow at the current time, for two hours.",
        "const start = new Date(Date.now() + 24 * 60 * 60 * 1000);",
        "const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);",
        "pm.collectionVariables.set(\"bookingStart\", start.toISOString());",
        "pm.collectionVariables.set(\"bookingEnd\", end.toISOString());",
      ],
    },
  }],
  variable: [
    { key: "baseUrl", value: "http://localhost:8000", type: "string" },
    { key: "generatorBaseUrl", value: "http://localhost:8001", type: "string" },
    { key: "loginEmail", value: "admin@example.edu", type: "string" },
    { key: "loginPassword", value: "ChangeMe123!", type: "string" },
    { key: "accessToken", value: "", type: "string" },
    { key: "generatorServiceToken", value: "", type: "string" },
    { key: "departmentId", value: "department-id", type: "string" },
    { key: "roomId", value: "room-id", type: "string" },
    { key: "tagId", value: "tag-id", type: "string" },
    { key: "assetTypeId", value: "asset-type-id", type: "string" },
    { key: "assetId", value: "asset-id", type: "string" },
    { key: "bookingId", value: "booking-id", type: "string" },
    { key: "bookingStart", value: "", type: "string" },
    { key: "bookingEnd", value: "", type: "string" },
    { key: "proposalId", value: "proposal-id", type: "string" },
    { key: "schemaId", value: "schema-id", type: "string" },
    { key: "reportKind", value: "utilization", type: "string" },
    { key: "mcpSessionId", value: "", type: "string" },
  ],
};

const here = dirname(fileURLToPath(import.meta.url));
const output = resolve(here, "../docs/api/Navig8-EFac.postman_collection.json");
writeFileSync(output, `${JSON.stringify(collection, null, 2)}\n`, "utf8");
console.log(output);
