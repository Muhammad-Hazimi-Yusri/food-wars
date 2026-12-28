import { vi } from "vitest";
import { createSupabaseLite } from "../../../../e2e/local-db/supabase-lite.mjs";

/**
 * Two households in a real Postgres, and the MCP server in front of them.
 *
 * Postgres (PGlite) runs in this process with the project's own migrations, so a
 * query that forgets its household filter really does get the neighbours' rows.
 * Tools are called the way Claude calls them: an HTTP request to /api/mcp with a
 * bearer token. Nothing under src/lib/mcp is mocked.
 *
 * `home` is the household making the calls. `next` is the one next door, which has
 * the same things with different numbers and NEXTDOOR in every name.
 */

export type Who = "home" | "next";
export type Args = Record<string, unknown>;
export type Row = Record<string, unknown>;

const PREFIX = { home: "aaaaaaaa", next: "bbbbbbbb", nobody: "cccccccc" };
export const TOKEN = { home: "fw_home-token", next: "fw_nextdoor-token" };
const AI_HOST = { home: "http://ai.home.test", next: "http://ai.nextdoor.test" };

/** Row `n` of a household. The same `n` is the same thing in both. */
export const id = (n: number, who: Who | "nobody" = "home") => `${PREFIX[who]}-0000-4000-8000-${String(n).padStart(12, "0")}`;
/** A date, `n` days from today, as the server's clock has it. */
export const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

/** The same call, with one id at a time swapped for whatever `swap` says. */
export function swapEachId(args: Args, swap: (homeId: string) => string): { at: string; args: Args }[] {
  const found: { at: string; args: Args }[] = [];
  const walk = (value: unknown, path: (string | number)[]) => {
    if (typeof value === "string" && value.startsWith(PREFIX.home)) {
      const copy = structuredClone(args);
      const last = path.at(-1)!;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const holder = path.slice(0, -1).reduce<any>((o, key) => o[key], copy);
      holder[last] = swap(value);
      found.push({ at: path.join("."), args: copy });
    } else if (value && typeof value === "object") {
      for (const [key, inner] of Object.entries(value)) walk(inner, [...path, key]);
    }
  };
  walk(args, []);
  return found;
}
export const nextDoors = (homeId: string) => homeId.replace(PREFIX.home, PREFIX.next);
export const mentionsNextDoor = (value: unknown) => /nextdoor|bbbbbbbb/i.test(JSON.stringify(value));

/** Everything one household owns. Amounts and prices differ so that a total can give a leak away too. */
function seed(who: Who): string {
  const i = (n: number) => `'${id(n, who)}'`;
  const name = (text: string) => `'${who === "next" ? "NEXTDOOR " : ""}${text}'`;
  const x = who === "next" ? 100 : 1;
  const at = (minutes: number) => `now() - interval '${minutes} minutes'`;
  return `
    insert into households (id, name, owner_id) values (${i(1)}, ${name("Kitchen")}, ${i(2)});
    insert into locations (id, household_id, name, is_freezer, sort_order) values
      (${i(11)}, ${i(1)}, ${name("Fridge")}, false, 0), (${i(12)}, ${i(1)}, ${name("Freezer")}, true, 1), (${i(13)}, ${i(1)}, ${name("Larder")}, false, 2);
    insert into shopping_locations (id, household_id, name, sort_order) values (${i(21)}, ${i(1)}, ${name("Corner shop")}, 0), (${i(22)}, ${i(1)}, ${name("Market")}, 1);
    insert into product_groups (id, household_id, name, sort_order) values (${i(31)}, ${i(1)}, ${name("Dairy")}, 0), (${i(32)}, ${i(1)}, ${name("Dry goods")}, 1);
    insert into quantity_units (id, household_id, name, name_plural, sort_order) values
      (${i(41)}, ${i(1)}, ${name("g")}, ${name("g")}, 0), (${i(42)}, ${i(1)}, ${name("pack")}, ${name("packs")}, 1), (${i(43)}, ${i(1)}, ${name("jar")}, ${name("jars")}, 2);
    insert into products (id, household_id, name, location_id, default_consume_location_id, shopping_location_id, move_on_open, product_group_id,
        qu_id_stock, qu_id_purchase, due_type, default_due_days_after_open, default_due_days_after_thawing) values
      (${i(51)}, ${i(1)}, ${name("Milk")}, ${i(13)}, ${i(11)}, ${i(21)}, true, ${i(31)}, ${i(42)}, ${i(42)}, 2, 3, 0),
      (${i(52)}, ${i(1)}, ${name("Rice")}, ${i(13)}, null, ${i(22)}, false, ${i(32)}, ${i(41)}, ${i(42)}, 1, 0, 2),
      (${i(53)}, ${i(1)}, ${name("Jam")}, ${i(13)}, null, null, false, null, ${i(43)}, ${i(43)}, 1, 0, 0),
      (${i(54)}, ${i(1)}, ${name("jam")}, null, null, null, false, null, null, null, 1, 0, 0),
      (${i(55)}, ${i(1)}, ${name("Ham")}, ${i(11)}, null, null, false, null, ${i(42)}, ${i(42)}, 2, 0, 0);
    insert into stock_entries (id, household_id, product_id, amount, best_before_date, purchased_date, price, location_id, shopping_location_id, open, opened_date, stock_id, note, created_at) values
      (${i(61)}, ${i(1)}, ${i(51)}, ${2 * x}, '${day(5)}', '${day(-3)}', ${1.5 * x}, ${i(13)}, ${i(21)}, false, null, ${i(161)}, ${name("top shelf")}, ${at(50)}),
      (${i(62)}, ${i(1)}, ${i(51)}, ${4 * x}, '${day(20)}', '${day(-1)}', ${1.75 * x}, ${i(13)}, ${i(22)}, false, null, ${i(162)}, null, ${at(40)}),
      (${i(63)}, ${i(1)}, ${i(52)}, ${900 * x}, '${day(90)}', '${day(-9)}', ${0.01 * x}, ${i(12)}, ${i(22)}, true, '${day(-2)}', ${i(163)}, ${name("half used")}, ${at(30)}),
      (${i(64)}, ${i(1)}, ${i(55)}, ${1 * x}, '${day(-60)}', '${day(-70)}', ${3 * x}, ${i(11)}, ${i(21)}, false, null, ${i(164)}, null, ${at(20)}),
      (${i(65)}, ${i(1)}, ${i(55)}, 0, null, '${day(-70)}', null, ${i(11)}, null, false, null, ${i(165)}, null, ${at(10)});
    insert into stock_log (id, household_id, product_id, amount, transaction_type, price, location_id, shopping_location_id, spoiled, stock_id, stock_entry_id, correlation_id, purchased_date, best_before_date, note, created_at) values
      (${i(71)}, ${i(1)}, ${i(51)}, ${2 * x}, 'purchase', ${1.5 * x}, null, ${i(21)}, false, ${i(161)}, ${i(61)}, ${i(81)}, '${day(-3)}', null, null, ${at(50)}),
      (${i(72)}, ${i(1)}, ${i(52)}, ${100 * x}, 'spoiled', ${0.01 * x}, ${i(12)}, ${i(22)}, true, ${i(163)}, ${i(63)}, ${i(82)}, '${day(-9)}', '${day(90)}', ${name("weevils")}, ${at(40)}),
      (${i(73)}, ${i(1)}, ${i(52)}, ${900 * x}, 'transfer-from', null, ${i(13)}, null, false, ${i(163)}, ${i(63)}, ${i(83)}, null, '${day(30)}', null, ${at(30)}),
      (${i(74)}, ${i(1)}, ${i(52)}, ${900 * x}, 'transfer-to', null, ${i(12)}, null, false, ${i(163)}, ${i(63)}, ${i(83)}, null, '${day(90)}', null, ${at(29)});
    insert into shopping_lists (id, household_id, name) values (${i(91)}, ${i(1)}, ${name("This week")});
    insert into shopping_list_items (id, household_id, shopping_list_id, product_id, note, amount, qu_id, done, sort_order) values
      (${i(92)}, ${i(1)}, ${i(91)}, ${i(51)}, null, ${3 * x}, ${i(42)}, false, 0), (${i(93)}, ${i(1)}, ${i(91)}, null, ${name("Candles")}, ${1 * x}, null, true, 1);
    insert into recipes (id, household_id, name, instructions, base_servings, desired_servings, product_id) values
      (${i(101)}, ${i(1)}, ${name("Rice pudding")}, ${name("Stir.")}, 2, 2, null), (${i(102)}, ${i(1)}, ${name("Jam sauce")}, null, 1, 1, ${i(53)}), (${i(103)}, ${i(1)}, ${name("Sunday lunch")}, null, 4, 4, null);
    insert into recipe_ingredients (id, household_id, recipe_id, product_id, amount, qu_id, note, sort_order) values
      (${i(111)}, ${i(1)}, ${i(101)}, ${i(51)}, ${3 * x}, ${i(42)}, ${name("whole")}, 0), (${i(112)}, ${i(1)}, ${i(101)}, ${i(52)}, ${200 * x}, ${i(41)}, null, 1);
    insert into recipe_nestings (id, household_id, recipe_id, includes_recipe_id, servings) values (${i(121)}, ${i(1)}, ${i(101)}, ${i(102)}, 1);
    insert into meal_plan_sections (id, household_id, name, time, sort_order) values (${i(131)}, ${i(1)}, ${name("Lunch")}, '12:00', 0), (${i(132)}, ${i(1)}, ${name("Dinner")}, '18:00', 1);
    insert into meal_plan (id, household_id, day, type, recipe_id, recipe_servings, product_id, product_amount, product_qu_id, note, section_id, sort_order) values
      (${i(141)}, ${i(1)}, '${day(1)}', 'recipe', ${i(101)}, 2, null, null, null, null, ${i(132)}, 0),
      (${i(142)}, ${i(1)}, '${day(1)}', 'product', null, null, ${i(53)}, ${1 * x}, ${i(43)}, null, ${i(131)}, 0),
      (${i(143)}, ${i(1)}, '${day(2)}', 'note', null, null, null, null, null, ${name("Eating out")}, null, 0);
    insert into product_barcodes (id, household_id, product_id, barcode, qu_id, amount, shopping_location_id, last_price) values (${i(151)}, ${i(1)}, ${i(51)}, '5000000000001', ${i(42)}, ${1 * x}, ${i(21)}, ${1.5 * x});
    insert into quantity_unit_conversions (id, household_id, from_qu_id, to_qu_id, factor, product_id) values (${i(152)}, ${i(1)}, ${i(42)}, ${i(41)}, ${500 * x}, ${i(52)});
    insert into product_nutrition (id, household_id, product_id, energy_kcal) values (${i(153)}, ${i(1)}, ${i(51)}, ${64 * x});
    insert into household_ai_settings (id, household_id, api_token, ollama_url, text_model, vision_model) values (${i(154)}, ${i(1)}, '${TOKEN[who]}', '${AI_HOST[who]}', 'text', 'vision');
    ${who === "next" ? `
      insert into shopping_locations (id, household_id, name) values (${i(23)}, ${i(1)}, 'Stall');
      ${["locations", "shopping_locations", "product_groups", "quantity_units", "meal_plan_sections"].map((t) => `update ${t} set sort_order = sort_order + 100 where household_id = ${i(1)};`).join("\n")}` : ""}
  `;
}

/**
 * Next door's rows that point at this household's things. The browser's access rules
 * only look at a row's own household, so anyone who learned an id could write these.
 */
function planted(): string {
  const [home, next] = [(n: number) => `'${id(n)}'`, (n: number) => `'${id(n, "next")}'`];
  return `
    insert into stock_entries (id, household_id, product_id, amount, location_id, price, best_before_date) values (${next(201)}, ${next(1)}, ${home(51)}, 1000, ${home(11)}, 700, '${day(1)}');
    insert into stock_log (id, household_id, product_id, amount, transaction_type, spoiled, price, correlation_id) values
      (${next(202)}, ${next(1)}, ${home(51)}, 5, 'purchase', false, 700, ${home(81)}), (${next(203)}, ${next(1)}, ${home(52)}, 5, 'spoiled', true, 700, ${home(82)}),
      (${next(204)}, ${next(1)}, ${home(52)}, 5, 'transfer-from', false, null, ${home(83)});
    insert into shopping_list_items (id, household_id, shopping_list_id, product_id, note, sort_order, done) values
      (${next(205)}, ${next(1)}, ${home(91)}, ${home(52)}, 'NEXTDOOR', 500, false), (${next(206)}, ${next(1)}, ${home(91)}, null, 'NEXTDOOR', 501, true);
    insert into recipe_ingredients (id, household_id, recipe_id, product_id, amount, note, sort_order) values (${next(207)}, ${next(1)}, ${home(101)}, ${home(53)}, 1, 'NEXTDOOR', 500);
    insert into recipe_nestings (id, household_id, recipe_id, includes_recipe_id) values (${next(208)}, ${next(1)}, ${home(101)}, ${home(103)});
    insert into meal_plan (id, household_id, day, type, note, section_id, sort_order) values
      (${next(209)}, ${next(1)}, '${day(1)}', 'note', 'NEXTDOOR', ${home(131)}, 500), (${next(210)}, ${next(1)}, '${day(1)}', 'note', 'NEXTDOOR', ${home(132)}, 500);
    insert into product_barcodes (id, household_id, product_id, barcode, note) values (${next(211)}, ${next(1)}, ${home(52)}, '5000000000001', 'NEXTDOOR');
    insert into quantity_unit_conversions (id, household_id, from_qu_id, to_qu_id, factor, product_id) values (${next(212)}, ${next(1)}, ${home(43)}, ${home(41)}, 7, ${home(52)});
    insert into product_nutrition (id, household_id, product_id, energy_kcal) values (${next(213)}, ${next(1)}, ${home(52)}, 777);
  `;
}

export async function twoKitchens() {
  const lite = await createSupabaseLite();
  const sql = async <T = Row>(text: string, values: unknown[] = []) => (await lite.db.query<T>(text, values)).rows;

  /** Requests the server made, as "DELETE products", oldest first. */
  let requests: string[] = [];
  /** What the server sent to an AI model, and where. */
  let sentToAi: string[] = [];
  const line = { down: false };

  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://database.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "public-key");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "local-test-only");
  // The only network there is. Anything else, a hosted project above all, is an error.
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.origin === "http://database.test") {
      if (line.down) throw new TypeError("fetch failed");
      requests.push(`${request.method} ${url.pathname.replace("/rest/v1/", "")}`);
      return lite.handle(request);
    }
    if (Object.values(AI_HOST).includes(url.origin)) {
      sentToAi.push(`${url.origin} ${await request.text()}`);
      const reply = JSON.stringify({ items: [{ product_name: "Milk", product_id: null, amount: 1, store_name: "Stall" }] });
      return Response.json({ response: reply, message: { content: reply } });
    }
    throw new Error(`A test tried to reach ${url.origin}`);
  });
  const route = await import("@/app/api/[transport]/route");

  const tables = (
    await sql<{ name: string }>("select table_name as name from information_schema.columns where table_schema = 'public' and column_name = 'household_id' order by 1")
  ).map((t) => t.name);

  /** Start again from the seed, perhaps with next door's rows pointing at home's. */
  async function reset(who: Who[] = ["home", "next"], pointedAt = false) {
    await lite.db.exec(`delete from product_nutrition; delete from households; delete from mcp_oauth_clients; ${who.map(seed).join("\n")} ${pointedAt ? planted() : ""}`);
    requests = [];
    sentToAi = [];
    line.down = false;
  }

  /** Every row a household has, by table. */
  async function everything(who: Who): Promise<Record<string, Row[]>> {
    const parts = tables.map((t) => `select '${t}' as name, coalesce(json_agg(t order by t::text), '[]') as rows from "${t}" t where t.household_id = $1`);
    const rows = await sql<{ name: string; rows: Row[] }>(parts.join(" union all "), [id(1, who)]);
    return Object.fromEntries(rows.map((r) => [r.name, r.rows]));
  }

  /** One JSON-RPC message over HTTP. */
  async function rpc(method: string, params: Args, headers: Record<string, string>) {
    const response = await route.POST(
      new Request("http://food.test/api/mcp", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...headers },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      })
    );
    const text = await response.text();
    const data = text.split("\n").find((l) => l.startsWith("data:"))?.slice(5) ?? text;
    let body: Row = {};
    try {
      body = JSON.parse(data);
    } catch {}
    return { status: response.status, headers: response.headers, text, body };
  }

  const bearer = (token: string) => ({ authorization: `Bearer ${token}` });

  /** Call a tool. `refused` covers every way a tool says no. */
  async function call(tool: string, args: Args = {}, token = TOKEN.home) {
    const { status, body, text } = await rpc("tools/call", { name: tool, arguments: args }, bearer(token));
    const result = body.result as { content?: { text: string }[]; isError?: boolean } | undefined;
    const said = result?.content?.[0]?.text ?? text;
    let reply: Row = {};
    try {
      reply = JSON.parse(said);
    } catch {}
    const refused = status !== 200 || !result || result.isError === true || reply.success === false || ((reply.failed as unknown[]) ?? []).length > 0;
    return { status, said, reply, refused };
  }

  return {
    lite,
    sql,
    reset,
    everything,
    rpc,
    call,
    bearer,
    line,
    listTools: async () => ((await rpc("tools/list", {}, bearer(TOKEN.home))).body.result as { tools: ListedTool[] }).tools,
    requests: () => requests,
    forgetRequests: () => void (requests = []),
    sentToAi: () => sentToAi,
    close: async () => {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
      await lite.close();
    },
  };
}
export type Kitchens = Awaited<ReturnType<typeof twoKitchens>>;

type Schema = { type?: string; format?: string; const?: unknown; properties?: Record<string, Schema>; items?: Schema; anyOf?: Schema[]; required?: string[] };
export type ListedTool = { name: string; description: string; inputSchema: Schema };

/** Where a tool takes an id, like "productId" or "items.0.locationId". */
export function idPlaces(schema: Schema, path: string[] = []): string[] {
  const here = schema.format === "uuid" ? [path.join(".")] : [];
  return [
    ...here,
    ...(schema.anyOf ?? []).flatMap((s) => idPlaces(s, path)),
    ...(schema.items ? idPlaces(schema.items, [...path, "0"]) : []),
    ...Object.entries(schema.properties ?? {}).flatMap(([key, s]) => idPlaces(s, [...path, key])),
  ];
}
