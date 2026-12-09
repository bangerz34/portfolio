// Loopback-only transport fixture. Timings include real Next.js and browser work,
// but the simulated service latency is not a Supabase database measurement.
import http from "node:http";
import { randomUUID, randomBytes } from "node:crypto";
export const origin = "http://127.0.0.1:48731";
export const email = "editor@example.test";
export const password = randomBytes(24).toString("hex");
export const calls = [];
const uid = randomUUID();
const user = {
  id: uid,
  email,
  aud: "authenticated",
  role: "authenticated",
  app_metadata: { provider: "email" },
  user_metadata: {},
  identities: [],
  created_at: new Date().toISOString(),
};
const encode = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
const token = [
  encode({ alg: "HS256", typ: "JWT" }),
  encode({
    sub: uid,
    role: "authenticated",
    exp: Math.floor(Date.now() / 1000) + 3600,
  }),
  randomBytes(32).toString("base64url"),
].join(".");
let tables;
export function reset(studies, media) {
  const article =
    "<section><h2>Campaign results</h2>" +
    "<p>Local benchmark section with detailed results.</p>".repeat(180) +
    "</section>";
  tables = {
    case_studies: Array.from({ length: studies }, (_, i) => ({
      id: randomUUID(),
      slug: "project-" + i,
      title: "Project " + i,
      status: "published",
      category: "content",
      rank: i,
      description: "Local benchmark description",
      body: article,
      card: "",
      updated_at: new Date().toISOString(),
    })),
    media: Array.from({ length: media }, (_, i) => ({
      id: randomUUID(),
      filename: "Document " + i + ".pdf",
      mime: "application/pdf",
      object_path: "local/" + i,
      is_public: false,
      created_at: new Date().toISOString(),
    })),
    site_pages: ["home", "work", "contact", "header", "footer"].map((key) => ({
      key,
      title: key,
      description: key,
      body:
        article +
        (key === "home" || key === "work"
          ? "<!--portfolio:case-studies-->"
          : ""),
    })),
    site_settings: [
      { id: true, booking_url: "https://cal.com/example", resume_id: null },
    ],
    cms_drafts: [],
    cms_revisions: [],
    inquiries: [],
  };
}
export async function start() {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, origin),
      route = url.pathname.split("/").pop(),
      q = url.searchParams;
    calls.push(route);
    await new Promise((resolve) => setTimeout(resolve, 50));
    function send(data, status = 200) {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    }
    let buffer = "";
    try {
      for await (const chunk of req) buffer += chunk;
    } catch (error) {
      if (error.code === "ECONNRESET") return;
      throw error;
    }
    if (route === "token") {
      const input = JSON.parse(buffer);
      return input.email === email && input.password === password
        ? send({
            access_token: token,
            token_type: "bearer",
            refresh_token: "local-only",
            expires_in: 3600,
            user,
          })
        : send({}, 401);
    }
    if (req.headers.authorization !== "Bearer " + token) return send({}, 401);
    if (route === "user") return send(user);
    if (route === "logout") return send({});
    if (route === "is_admin") return send(true);
    const table = tables[route];
    if (!table) return send({}, 404);
    let rows = table.filter((row) =>
      [...q].every(([k, v]) =>
        v.startsWith("eq.")
          ? String(row[k]) === v.slice(3)
          : v.startsWith("in.(")
            ? v
                .slice(4, -1)
                .split(",")
                .map((x) => x.replaceAll('"', ""))
                .includes(String(row[k]))
            : v.startsWith("ilike.")
              ? String(row[k])
                  .toLowerCase()
                  .includes(v.slice(6).replaceAll("%", "").toLowerCase())
              : true,
      ),
    );
    if (req.method === "POST") {
      const data = JSON.parse(buffer);
      const existing = table.find(
        (r) => r.entry_key && r.entry_key === data.entry_key,
      );
      if (existing) Object.assign(existing, data);
      else table.push(data);
      return send(null, 201);
    }
    if (req.method === "PATCH") {
      const data = JSON.parse(buffer);
      rows.forEach((row) => Object.assign(row, data));
    }
    const offset = Number(q.get("offset") || 0),
      total = rows.length;
    rows = rows.slice(offset, offset + Number(q.get("limit") || total));
    res.setHeader(
      "content-range",
      rows.length
        ? offset + "-" + (offset + rows.length - 1) + "/" + total
        : "*/" + total,
    );
    const cols = q.get("select");
    if (cols && cols !== "*")
      rows = rows.map((r) =>
        Object.fromEntries(cols.split(",").map((k) => [k, r[k]])),
      );
    send(
      req.headers.accept?.includes("vnd.pgrst.object")
        ? (rows[0] ?? null)
        : rows,
    );
  });
  await new Promise((resolve, reject) =>
    server.once("error", reject).listen(48731, "127.0.0.1", resolve),
  );
  return server;
}
