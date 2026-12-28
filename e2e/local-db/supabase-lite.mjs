// A stand-in for Supabase, for tests: a real Postgres (PGlite, in this process)
// behind the parts of Supabase's web API this app uses. It runs the project's own
// migrations, and row-level security is on, exactly as written there.
//
// It answers `(Request) => Response`, so a test can hand it to supabase-js as
// `fetch`, and can lose a reply or drop the connection on purpose.
//
// Stubbed, because only Supabase has them:
//   auth.users, auth.uid(), auth.jwt(), auth.role()    sign-in here trusts anyone
//   storage.buckets, storage.objects, storage.foldername()   tables only, no files
//   roles anon, authenticated, service_role
// Not covered: true simultaneous writes. PGlite has one connection, so requests
// run one after another, though in any order two devices could send them.
import { createHmac, randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const here = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS = join(here, "../../supabase/migrations");

const STUBS = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; create schema storage; create schema extensions;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, is_anonymous boolean not null default false,
    raw_user_meta_data jsonb default '{}', raw_app_meta_data jsonb default '{}', created_at timestamptz default now());
  insert into auth.users (id) values ('00000000-0000-0000-0000-000000000000');
  create function auth.jwt() returns jsonb language sql stable as
    $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
  create function auth.role() returns text language sql stable as $$ select auth.jwt() ->> 'role' $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
  create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name, '/') $$;
  alter table storage.objects enable row level security;
  grant usage on schema public, auth, storage, extensions to anon, authenticated, service_role;
  grant execute on all functions in schema auth, storage to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

const id = (name) => `"${String(name).replace(/"/g, '""')}"`;
const lit = (value) => (value === null ? "null" : `'${String(value).replace(/'/g, "''")}'`);

class ApiError extends Error {
  constructor(status, body) {
    super(body.message);
    this.status = status;
    this.body = body;
  }
}
const unsupported = (what) =>
  new ApiError(501, { code: "LITE", message: `supabase-lite doesn't know ${what}` });

/** Split on a separator, but not inside brackets or quotes. */
function split(text, by = ",") {
  const parts = [];
  let depth = 0;
  let quoted = false;
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"' && text[i - 1] !== "\\") quoted = !quoted;
    else if (quoted) continue;
    else if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === by && depth === 0) {
      parts.push(text.slice(from, i));
      from = i + 1;
    }
  }
  parts.push(text.slice(from));
  return parts.map((p) => p.trim()).filter(Boolean);
}
const unquote = (v) => (/^".*"$/s.test(v) ? v.slice(1, -1).replace(/\\(.)/g, "$1") : v);

const OPERATORS = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=", like: "like", ilike: "ilike" };

/** `eq.5`, `not.is.null`, `in.(a,b)` as SQL. */
function condition(column, text) {
  const negate = text.startsWith("not.");
  const rest = negate ? text.slice(4) : text;
  const dot = rest.indexOf(".");
  const op = rest.slice(0, dot);
  const value = rest.slice(dot + 1);
  let sql;
  if (op === "in") {
    const list = split(value.slice(1, -1)).map((v) => lit(unquote(v)));
    sql = list.length ? `${column} in (${list.join(",")})` : "false";
  } else if (op === "is") {
    if (!/^(null|true|false|unknown)$/i.test(value)) throw unsupported(`is.${value}`);
    sql = `${column} is ${value}`;
  } else if (OPERATORS[op]) {
    sql = `${column} ${OPERATORS[op]} ${lit(op.endsWith("like") ? value.replace(/\*/g, "%") : value)}`;
  } else throw unsupported(`the filter ${text}`);
  return negate ? `not (${sql})` : sql;
}

/** `or=(a.eq.1,and(b.gt.2,c.is.null))` as SQL. */
function logic(alias, joiner, text) {
  const parts = split(text.replace(/^\(|\)$/g, "")).map((part) => {
    const nested = part.match(/^(and|or)(\(.*\))$/s);
    if (nested) return logic(alias, nested[1], nested[2]);
    const dot = part.indexOf(".");
    return condition(`${alias}.${id(part.slice(0, dot))}`, unquote(part.slice(dot + 1)));
  });
  return `(${parts.join(` ${joiner} `)})`;
}

/** `*,product:products!inner(*,x(*))` as a tree. */
function parseSelect(text) {
  return split(text || "*").map((item) => {
    const embed = item.match(/^(?:([\w]+):)?([\w]+)((?:![\w]+)*)\((.*)\)$/s);
    if (!embed) {
      const [, alias, column] = item.match(/^(?:([\w]+):)?([\w]+|\*)$/) ?? [];
      if (!column) throw unsupported(`the column ${item}`);
      return { column, alias: alias ?? column };
    }
    const [, alias, table, hints, inside] = embed;
    const names = hints.split("!").filter(Boolean);
    return {
      table,
      alias: alias ?? table,
      inner: names.includes("inner"),
      hint: names.find((n) => n !== "inner" && n !== "left"),
      select: parseSelect(inside),
    };
  });
}

export async function createSupabaseLite({ migrations = MIGRATIONS } = {}) {
  const db = new PGlite();
  await db.exec(STUBS);
  for (const file of readdirSync(migrations).filter((f) => f.endsWith(".sql")).sort()) {
    try {
      await db.exec(readFileSync(join(migrations, file), "utf8"));
    } catch (error) {
      throw new Error(`${file}: ${error.message}`);
    }
  }
  await db.exec(
    "grant all on all tables in schema public to anon, authenticated, service_role; grant execute on all functions in schema public to anon, authenticated, service_role;"
  );

  const { rows: links } = await db.query(`
    select c.conname as name, c.conrelid::regclass::text as "from", c.confrelid::regclass::text as "to",
           a.attname as "fromCol", b.attname as "toCol"
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    join pg_attribute b on b.attrelid = c.confrelid and b.attnum = c.confkey[1]
    where c.contype = 'f' and connamespace = 'public'::regnamespace`);

  /** How a table reaches another: up a foreign key (one row) or back down it (many). */
  function relation(from, { table, hint }) {
    const up = links.filter(
      (l) => l.from === from && ((l.to === table && (!hint || l.name === hint || l.fromCol === hint)) || l.fromCol === table)
    );
    const down = links.filter((l) => l.to === from && l.from === table && (!hint || l.name === hint || l.fromCol === hint));
    const found = [...up.map((l) => ({ ...l, many: false })), ...down.map((l) => ({ ...l, many: true }))];
    if (found.length !== 1) {
      throw new ApiError(300, {
        code: found.length ? "PGRST201" : "PGRST200",
        message: `${found.length || "No"} relationships between '${from}' and '${table}'${hint ? ` with hint '${hint}'` : ""}`,
      });
    }
    return found[0];
  }

  let aliases = 0;
  /** Column list plus the filters that `!inner` adds, for one level of a select. */
  function columns(table, alias, select, params, path) {
    const wheres = [];
    const list = select.map((item) => {
      if (item.column) {
        return item.column === "*" ? `${alias}.*` : `${alias}.${id(item.column)} as ${id(item.alias)}`;
      }
      const link = relation(table, item);
      const target = link.many ? link.from : link.to;
      const a = `t${++aliases}`;
      const on = link.many
        ? `${a}.${id(link.fromCol)} = ${alias}.${id(link.toCol)}`
        : `${a}.${id(link.toCol)} = ${alias}.${id(link.fromCol)}`;
      const inside = build(target, a, item.select, params, [...path, item.alias], [on]);
      if (item.inner) wheres.push(`exists (${inside})`);
      const y = `y${aliases}`;
      return link.many
        ? `coalesce((select json_agg(${y}) from (${inside}) ${y}), '[]'::json) as ${id(item.alias)}`
        : `(select row_to_json(${y}) from (${inside}) ${y}) as ${id(item.alias)}`;
    });
    return { list: list.join(", "), wheres };
  }

  function filters(alias, params, path) {
    const prefix = path.length ? `${path.join(".")}.` : "";
    const wheres = [];
    for (const [key, value] of params) {
      if (!key.startsWith(prefix)) continue;
      const name = key.slice(prefix.length);
      if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(name)) continue;
      if (name === "or" || name === "and") wheres.push(logic(alias, name, value));
      else if (/^\w+$/.test(name)) wheres.push(condition(`${alias}.${id(name)}`, value));
      else if (prefix === "" && /^[\w.]+$/.test(name)) continue; // Belongs to an embedded table.
      else throw unsupported(`the parameter ${key}`);
    }
    return wheres;
  }

  function build(table, alias, select, params, path = [], on = [], source = `public.${id(table)}`) {
    const { list, wheres } = columns(table, alias, select, params, path);
    const all = [...on, ...wheres, ...filters(alias, params, path)];
    const prefix = path.length ? `${path.join(".")}.` : "";
    const order = params.get(`${prefix}order`);
    const sort = order
      ? ` order by ${split(order)
          .map((o) => {
            const [column, ...rest] = o.split(".");
            if (!/^\w+$/.test(column)) throw unsupported(`ordering by ${o}`);
            return `${alias}.${id(column)}${rest.includes("desc") ? " desc" : " asc"}${
              rest.includes("nullsfirst") ? " nulls first" : rest.includes("nullslast") ? " nulls last" : ""
            }`;
          })
          .join(", ")}`
      : "";
    const limit = params.get(`${prefix}limit`);
    const offset = params.get(`${prefix}offset`);
    return `select ${list || "null"} from ${source} ${alias}${all.length ? ` where ${all.join(" and ")}` : ""}${sort}${
      limit ? ` limit ${Number(limit)}` : ""
    }${offset ? ` offset ${Number(offset)}` : ""}`;
  }

  async function rest(request, url, claims) {
    const params = url.searchParams;
    const name = decodeURIComponent(url.pathname.replace("/rest/v1/", ""));
    const prefer = request.headers.get("prefer") ?? "";
    const wantsOne = (request.headers.get("accept") ?? "").includes("vnd.pgrst.object");
    const wantsRows = prefer.includes("return=representation");
    const method = request.method;
    const body = ["POST", "PATCH", "PUT"].includes(method) ? await request.json().catch(() => null) : null;

    let sql;
    let values = [];
    if (name.startsWith("rpc/")) {
      const args = Object.entries(body ?? {});
      values = args.map(([, v]) => v);
      sql = `with r as (select * from public.${id(name.slice(4))}(${args.map(([k], i) => `${id(k)} => $${i + 1}`).join(", ")}))`;
    } else {
      if (!/^\w+$/.test(name)) throw unsupported(`the path ${url.pathname}`);
      const select = parseSelect(params.get("select") ?? "*");
      const table = `public.${id(name)}`;
      if (method === "GET" || method === "HEAD") {
        sql = `with r as (${build(name, "t", select, params)})`;
      } else {
        const where = filters("t", params, []);
        const clause = where.length ? ` where ${where.join(" and ")}` : "";
        let write;
        if (method === "POST") {
          const rows = Array.isArray(body) ? body : [body];
          const keys = params.get("columns")
            ? split(params.get("columns")).map(unquote)
            : [...new Set(rows.flatMap((r) => Object.keys(r)))];
          const list = keys.map(id).join(", ");
          values = [JSON.stringify(rows)];
          write = keys.length
            ? `insert into ${table} as t (${list}) select ${list} from json_populate_recordset(null::${table}, $1::json)`
            : `insert into ${table} as t default values`;
          if (prefer.includes("resolution=")) {
            const target = split(params.get("on_conflict") ?? "id").map(id).join(", ");
            write += prefer.includes("resolution=ignore-duplicates")
              ? ` on conflict (${target}) do nothing`
              : ` on conflict (${target}) do update set ${keys.map((k) => `${id(k)} = excluded.${id(k)}`).join(", ")}`;
          }
        } else if (method === "PATCH") {
          const keys = Object.keys(body);
          values = [JSON.stringify(body)];
          write = `update ${table} as t set ${keys
            .map((k) => `${id(k)} = (select ${id(k)} from json_populate_record(null::${table}, $1::json))`)
            .join(", ")}${clause}`;
        } else if (method === "DELETE") {
          write = `delete from ${table} as t${clause}`;
        } else throw unsupported(method);
        // With no rows wanted, don't ask for any: RLS checks SELECT on RETURNING.
        sql = wantsRows
          ? `with w as (${write} returning t.*), r as (${build(name, "w1", select, new URLSearchParams(), [], [], "w")})`
          : write;
      }
    }

    const role = claims?.role ?? "anon";
    const reads = method === "GET" || method === "HEAD" || wantsRows || name.startsWith("rpc/");
    return db.transaction(async (tx) => {
      await tx.exec(`set local role ${id(role)}`);
      await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims ?? { role })]);
      if (!reads) {
        await tx.query(sql, values);
        return new Response(null, { status: method === "POST" ? 201 : 204 });
      }
      const headers = { "content-type": "application/json" };
      if (prefer.includes("count=")) {
        const bare = new URLSearchParams([...params].filter(([k]) => !["limit", "offset", "order"].includes(k)));
        const { rows } = await tx.query(`select count(*)::int as n from (${build(name, "t", parseSelect(params.get("select") ?? "*"), bare)}) c`);
        headers["content-range"] = `0-${Math.max(0, rows[0].n - 1)}/${rows[0].n}`;
      }
      const answer = await tx.query(`${sql} select coalesce(json_agg(r), '[]')::text as body from r`, values);
      const text = answer.rows[0].body;
      const status = method === "POST" && !name.startsWith("rpc/") ? 201 : 200;
      if (method === "HEAD") return new Response(null, { status, headers });
      if (!wantsOne) return new Response(text, { status, headers });
      const rows = JSON.parse(text);
      if (rows.length !== 1) {
        throw new ApiError(406, {
          code: "PGRST116",
          message: "Cannot coerce the result to a single JSON object",
          details: `The result contains ${rows.length} rows`,
        });
      }
      return new Response(JSON.stringify(rows[0]), { status, headers });
    });
  }

  // ── Sign-in ──────────────────────────────────────────────────────────────

  const b64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const describe = (u) => ({
    id: u.id,
    aud: "authenticated",
    role: "authenticated",
    email: u.email ?? "",
    is_anonymous: u.is_anonymous,
    app_metadata: {},
    user_metadata: u.raw_user_meta_data ?? {},
    identities: [],
    created_at: u.created_at,
  });
  function session(user) {
    const expires_at = Math.floor(Date.now() / 1000) + 3600;
    const claims = {
      sub: user.id, role: "authenticated", aud: "authenticated", email: user.email ?? "",
      is_anonymous: user.is_anonymous, session_id: randomUUID(), iat: expires_at - 3600, exp: expires_at,
    };
    const head = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(claims)}`;
    const access_token = `${head}.${createHmac("sha256", "local-test-only").update(head).digest("base64url")}`;
    return { access_token, token_type: "bearer", expires_in: 3600, expires_at, refresh_token: user.id, user: describe(user) };
  }
  const findUser = async (userId) => (await db.query("select * from auth.users where id::text = $1", [String(userId)])).rows[0];
  /** @param {{ email?: string | null }} [who] Leave the address out for a guest. */
  async function signUp({ email = null } = {}) {
    const { rows } = await db.query("insert into auth.users (email, is_anonymous) values ($1, $2) returning *", [email, !email]);
    return session(rows[0]);
  }

  const readClaims = (request) => {
    const token = (request.headers.get("authorization") ?? "").replace(/^Bearer /i, "");
    if (token === "local-test-only") return { role: "service_role" };
    try {
      return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
    } catch {
      return null; // The publishable key on its own: nobody is signed in.
    }
  };
  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

  async function auth(request, url, claims) {
    const path = url.pathname.replace("/auth/v1/", "");
    if (path === "signup") return json(await signUp({ email: (await request.json().catch(() => ({}))).email || null }));
    if (path === "token") {
      const { refresh_token } = await request.json();
      const user = await findUser(refresh_token);
      return user ? json(session(user)) : json({ code: "refresh_token_not_found", message: "Invalid Refresh Token" }, 400);
    }
    if (path === "user") {
      const user = claims?.sub && (await findUser(claims.sub));
      return user ? json(describe(user)) : json({ code: "bad_jwt", message: "invalid claim" }, 403);
    }
    if (path === "logout") return new Response(null, { status: 204 });
    throw unsupported(`auth/${path}`);
  }

  /** @param {Request} request @returns {Promise<Response>} */
  async function handle(request) {
    const url = new URL(request.url);
    const claims = readClaims(request);
    try {
      if (url.pathname.startsWith("/auth/v1/")) return await auth(request, url, claims);
      if (url.pathname.startsWith("/rest/v1/")) return await rest(request, url, claims);
      return json({ message: "Not found" }, 404);
    } catch (error) {
      if (error instanceof ApiError) return json(error.body, error.status);
      const status = { "42501": 403, "23505": 409, "23503": 409 }[error.code] ?? 400;
      return json({ code: error.code ?? "XX000", message: error.message, details: error.detail ?? null, hint: null }, status);
    }
  }

  return { db, handle, signUp, close: () => db.close() };
}
