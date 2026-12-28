// @vitest-environment node
import { createHash } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { exchangeCodeForToken, issueAuthorizationCode, registerClient } from "@/lib/mcp/oauth/store";
import { id, TOKEN, twoKitchens, type Kitchens } from "./helpers/two-kitchens";

/** A missing, wrong or expired token gets nothing, and a good one opens one kitchen only. */

let k: Kitchens;
beforeAll(async () => {
  k = await twoKitchens();
}, 60_000);
beforeEach(() => k.reset());
afterAll(() => k.close());

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");
const inMs = (ms: number) => new Date(Date.now() + ms).toISOString();

/** Turned away at the door, before any tool runs or any food is looked up. */
async function expectTurnedAway(headers: Record<string, string>) {
  const before = await k.everything("home");
  k.forgetRequests();
  for (const [method, params] of [
    ["tools/list", {}],
    ["tools/call", { name: "list_inventory", arguments: {} }],
    ["tools/call", { name: "delete_recipe", arguments: { recipeId: id(101), confirm: true } }],
  ] as const) {
    const { status, text, headers: got } = await k.rpc(method, params, headers);
    expect(status).toBe(401);
    expect(got.get("www-authenticate")).toMatch(/^Bearer /);
    expect(text).not.toMatch(/Milk|list_inventory/);
  }
  expect(k.requests().filter((r) => !/household_ai_settings|mcp_oauth_tokens/.test(r))).toEqual([]);
  expect(await k.everything("home")).toEqual(before);
}

async function kitchenOf(token: string) {
  const { reply } = await k.call("list_locations", {}, token);
  return (reply.locations as { id: string }[]).map((l) => l.id);
}
const homes = [11, 12, 13].map((n) => id(n));
const nexts = [11, 12, 13].map((n) => id(n, "next"));

describe("no token, or nonsense", () => {
  it.each<[string, Record<string, string>]>([
    ["no header", {}],
    ["an empty token", { authorization: "Bearer " }],
    ["a password instead", { authorization: `Basic ${Buffer.from(`x:${TOKEN.home}`).toString("base64")}` }],
    ["the token with no scheme", { authorization: TOKEN.home }],
    ["the word null", { authorization: "Bearer null" }],
    ["the site's public key", { authorization: "Bearer public-key" }],
  ])("%s", async (_, headers) => {
    await k.sql("update household_ai_settings set api_token = null where household_id = $1", [id(1, "next")]);
    await expectTurnedAway(headers);
  });

  it("a token in the address or the body doesn't count", async () => {
    const { status } = await k.rpc("tools/list", { access_token: TOKEN.home, token: TOKEN.home }, {});
    expect(status).toBe(401);
  });
});

describe("a household's own token (fw_)", () => {
  it("opens that household and no other", async () => {
    expect(await kitchenOf(TOKEN.home)).toEqual(homes);
    expect(await kitchenOf(TOKEN.next)).toEqual(nexts);
  });

  it.each([
    ["made up", "fw_made-up"],
    ["cut short", TOKEN.home.slice(0, -1)],
    ["with something added", `${TOKEN.home}x`],
    ["in capitals", TOKEN.home.toUpperCase()],
    ["a pattern", "fw_%"],
    ["another filter", `x","household_id":"${id(1)}`],
    ["the household's id", id(1)],
  ])("is refused when it's %s", (_, token) => expectTurnedAway(k.bearer(token)));

  it("stops working once it's replaced, and the new one works", async () => {
    await k.sql("update household_ai_settings set api_token = 'fw_new' where household_id = $1", [id(1)]);
    await expectTurnedAway(k.bearer(TOKEN.home));
    expect(await kitchenOf("fw_new")).toEqual(homes);
  });

  it("stops working once it's taken away", async () => {
    await k.sql("update household_ai_settings set api_token = null where household_id = $1", [id(1)]);
    await expectTurnedAway(k.bearer(TOKEN.home));
  });
});

describe("a signed-in app's token (fwo_)", () => {
  const token = "fwo_good";
  beforeEach(async () => {
    const app = await registerClient({ client_name: "Assistant", redirect_uris: ["https://app.example/back"], public: true });
    await k.sql("insert into mcp_oauth_tokens (token_hash, client_id, household_id, user_id, expires_at) values ($1, $2, $3, $4, $5)", [
      sha256(token), app.client_id, id(1), id(2), inMs(60_000),
    ]);
  });
  const change = (set: string, value: unknown) => k.sql(`update mcp_oauth_tokens set ${set} = $1`, [value]);

  it("opens the household it was given for, and notes when it was used", async () => {
    expect(await kitchenOf(token)).toEqual(homes);
    expect((await k.sql("select last_used_at from mcp_oauth_tokens"))[0].last_used_at).toBeInstanceOf(Date);
  });

  it("is refused once it has expired, by a year or a second", async () => {
    for (const ago of [365 * 86_400_000, 1000]) {
      await change("expires_at", inMs(-ago));
      await expectTurnedAway(k.bearer(token));
    }
    expect((await k.sql("select last_used_at from mcp_oauth_tokens"))[0].last_used_at).toBeNull();
  });

  it("is refused once it has been revoked", async () => {
    await change("revoked", true);
    await expectTurnedAway(k.bearer(token));
  });

  it("is refused once the household is gone", async () => {
    await k.sql("delete from product_nutrition");
    await k.sql("delete from households where id = $1", [id(1)]);
    await expectTurnedAway(k.bearer(token));
  });

  it.each([
    ["made up", "fwo_made-up"],
    ["only the start", "fwo_"],
    ["what the database keeps, should that leak", `fwo_${sha256(token)}`],
    ["the same, without the start", sha256(token)],
  ])("is refused when it's %s", (_, wrong) => expectTurnedAway(k.bearer(wrong)));
});

describe("when the server can't check", () => {
  beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));
  it.each([["fw_", TOKEN.home], ["fwo_", "fwo_good"]])("a %s token is refused while the database is down", async (_, token) => {
    k.line.down = true;
    expect((await k.rpc("tools/list", {}, k.bearer(token))).status).toBe(401);
  });
  it.each([["fw_", TOKEN.home], ["fwo_", "fwo_good"]])("a %s token is refused when the server has no key of its own", async (_, token) => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    expect((await k.rpc("tools/list", {}, k.bearer(token))).status).toBe(401);
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "local-test-only");
  });
});

describe("getting a token", () => {
  const verifier = "v".repeat(43);
  const code_challenge = createHash("sha256").update(verifier).digest("base64url");
  const redirectUri = "https://app.example/back";
  let clientId: string;
  beforeEach(async () => {
    clientId = (await registerClient({ client_name: "Assistant", redirect_uris: [redirectUri], public: true })).client_id;
  });
  const swap = (code: string, codeVerifier = verifier) => exchangeCodeForToken({ code, clientId, redirectUri, codeVerifier });

  it("works with the code from the consent page, once, for that household only", async () => {
    const code = await issueAuthorizationCode({ clientId, redirectUri, codeChallenge: code_challenge, codeChallengeMethod: "S256", householdId: id(1), userId: id(2) });
    expect(await swap(code, "w".repeat(43))).toEqual({ ok: false, error: "invalid_grant" });
    const got = await swap(code);
    expect(got.ok && (await kitchenOf(got.token))).toEqual(homes);
    expect(await swap(code)).toEqual({ ok: false, error: "invalid_grant" });
  });

  /**
   * The code decides which household the token opens, so whoever can write one can
   * open any kitchen. The public key is in every visitor's browser.
   */
  describe("can't be done with a forged code", () => {
    let strangers: Record<string, SupabaseClient>;
    beforeEach(async () => {
      const connect = () => createClient("http://database.test", "public-key", { auth: { persistSession: false, autoRefreshToken: false, storageKey: crypto.randomUUID() } });
      const [signedOut, neighbour] = [connect(), connect()];
      vi.spyOn(console, "error").mockImplementation(() => {});
      const { access_token, refresh_token } = await k.lite.signUp({ email: `${crypto.randomUUID()}@example.com` });
      await neighbour.auth.setSession({ access_token, refresh_token });
      strangers = { signedOut, neighbour };
    });

    it.each(["signedOut", "neighbour"])("%s", async (who) => {
      const forged = {
        code: `forged-${who}`, client_id: clientId, redirect_uri: redirectUri, code_challenge,
        household_id: id(1), user_id: id(2), expires_at: inMs(60_000),
      };
      expect((await strangers[who].from("mcp_oauth_codes").insert(forged)).error).toBeTruthy();
      expect(await swap(forged.code)).toEqual({ ok: false, error: "invalid_grant" });
    });

    it.each(["signedOut", "neighbour"])("%s can't look at codes, apps or tokens, or change them", async (who) => {
      const code = await issueAuthorizationCode({ clientId, redirectUri, codeChallenge: code_challenge, codeChallengeMethod: "S256", householdId: id(1), userId: id(2) });
      const got = await swap(code);
      for (const table of ["mcp_oauth_codes", "mcp_oauth_clients", "mcp_oauth_tokens"]) {
        const db = strangers[who];
        expect((await db.from(table).select("*")).data ?? [], table).toEqual([]);
        await db.from(table).update({ client_id: clientId }).eq("client_id", clientId);
        await db.from(table).delete().eq("client_id", clientId);
        expect(await k.sql(`select 1 from ${table}`), table).toHaveLength(1);
      }
      expect(got.ok && (await kitchenOf(got.token))).toEqual(homes);
    });
  });

  it("every table has row-level security on", async () => {
    expect(await k.sql("select tablename from pg_tables where schemaname = 'public' and not rowsecurity")).toEqual([]);
  });
});
