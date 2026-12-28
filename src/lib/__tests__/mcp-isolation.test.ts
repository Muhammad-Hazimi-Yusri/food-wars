// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { detectIssues, repairIssue } from "@/lib/mcp/data-issues";
import { registerTools } from "@/lib/mcp/tools";
import { createServiceClient } from "@/lib/supabase/server";
import { SAMPLES } from "./helpers/mcp-samples";
import {
  id, idPlaces, mentionsNextDoor, nextDoors, swapEachId, TOKEN, twoKitchens,
  type Args, type Kitchens, type ListedTool, type Row, type Who,
} from "./helpers/two-kitchens";

/**
 * One household can never read or change another's data.
 *
 * The tools use a key that skips row-level security, so each query has to name its
 * household. Every tool the server lists is tried here, with every id it can take.
 */

let k: Kitchens;
let tools: ListedTool[];

beforeAll(async () => {
  k = await twoKitchens();
  await k.reset();
  tools = await k.listTools();
}, 60_000);
afterAll(() => k.close());

/** Ids and times made during a call differ from run to run. Everything else has to match. */
const settle = (text: string) =>
  text
    .replace(/(?!aaaaaaaa|bbbbbbbb|cccccccc)\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/g, "<new id>")
    .replace(/\d{4}-\d\d-\d\dT[\d:.]+(Z|[+-]\d\d:\d\d)/g, "<time>");
const settled = (rows: Record<string, Row[]>) =>
  Object.fromEntries(Object.entries(rows).map(([table, list]) => [table, list.map((r) => settle(JSON.stringify(r))).sort()]));

/** Issue ids are worked out from the rows, so look them up. */
async function ready(tool: string, args: Args): Promise<Args> {
  if (tool !== "repair_data_issue") return args;
  const { reply } = await k.call("find_data_issues");
  const issue = (reply.issues as { id: string; issue_type: string }[]).find((i) => i.issue_type === args.issueId);
  return { ...args, issueId: issue!.id };
}

const everyCall = Object.entries(SAMPLES).flatMap(([tool, calls]) =>
  calls.map((args, n) => ({ tool, args, title: calls.length > 1 ? `${tool} (${n + 1})` : tool }))
);

describe("the samples", () => {
  it("cover every tool the server lists", () => {
    expect(tools.map((t) => t.name).sort()).toEqual(Object.keys(SAMPLES).sort());
    expect(tools).toHaveLength(74);
  });

  it("use every place a tool takes an id", () => {
    const missing = tools.flatMap(({ name, inputSchema }) => {
      const used = SAMPLES[name].flatMap((args) => swapEachId(args, String).map((s) => s.at));
      return idPlaces(inputSchema).filter((place) => !used.includes(place)).map((place) => `${name}: ${place}`);
    });
    expect(missing).toEqual([]);
  });
});

/** Deleting these also clears the pointer from any row that has one, as the tables are set up to. */
const POINTED_AT = ["delete_product", "delete_recipe", "delete_location", "delete_quantity_unit", "remove_meal_plan_section"];

describe("a household's own calls work, and go the same whether or not anyone lives next door", () => {
  it.each(everyCall)("$title", async ({ tool, args }) => {
    const world = async (who: Who[]) => {
      await k.reset(who, who.includes("next") && !POINTED_AT.includes(tool));
      const call = await ready(tool, args);
      const before = settled(await k.everything("next"));
      const { said, refused } = await k.call(tool, call);
      return {
        said: settle(said),
        refused,
        toAi: k.sentToAi(),
        home: settled(await k.everything("home")),
        nextDoorChanged: JSON.stringify(settled(await k.everything("next"))) !== JSON.stringify(before),
      };
    };
    const [alone, neighboured] = [await world(["home"]), await world(["home", "next"])];
    expect(alone.refused, alone.said).toBe(false);
    expect(neighboured).toEqual(alone);
    expect(neighboured.nextDoorChanged).toBe(false);
    expect(mentionsNextDoor([neighboured.said, neighboured.toAi, neighboured.home])).toBe(false);
  });
});

const everySwap = everyCall.flatMap(({ tool, args, title }) =>
  swapEachId(args, nextDoors).map((swap, n) => ({
    tool,
    title: `${title}, ${swap.at}`,
    args: swap.args,
    madeUp: swapEachId(args, (homeId) => homeId.replace("aaaaaaaa", "cccccccc"))[n].args,
  }))
);

describe("an id from next door gets nothing, changes nothing, and looks the same as an id that doesn't exist", () => {
  it.each(everySwap)("$title", async ({ args, tool, madeUp }) => {
    await k.reset();
    const before = { home: await k.everything("home"), next: await k.everything("next") };
    const { said } = await k.call(tool, args);
    expect(await k.everything("next")).toEqual(before.next);
    expect(await k.everything("home")).toEqual(before.home);
    expect(said).not.toMatch(/nextdoor/i);
    const sameButMadeUp = await k.call(tool, madeUp);
    expect(settle(said).replaceAll("bbbbbbbb", "cccccccc")).toBe(settle(sameButMadeUp.said));
  });

  it("repair_data_issue, issueId", async () => {
    await k.reset();
    const theirs = (await k.call("find_data_issues", {}, TOKEN.next)).reply.issues as { id: string }[];
    expect(theirs.length).toBeGreaterThan(2);
    const before = await k.everything("next");
    for (const { id: issueId } of theirs) {
      for (const action of ["fix", "delete"]) {
        expect((await k.call("repair_data_issue", { issueId, action, confirm: true })).refused).toBe(true);
      }
    }
    expect(await k.everything("next")).toEqual(before);
  });
});

describe("rows that point into the other household", () => {
  it("next door's ingredient in your recipe can't be moved by you", async () => {
    await k.reset(["home", "next"], true);
    const before = await k.everything("next");
    expect((await k.call("reorder_recipe_ingredients", { recipeId: id(101), ingredientIds: [id(207, "next")] })).refused).toBe(true);
    expect(await k.everything("next")).toEqual(before);
  });

  // Your own journal is yours to write, so a row there can name any batch at all.
  it.each([
    ["consume", null],
    ["spoiled", null],
    ["product-opened", null],
    ["transfer-from", null],
    ["purchase", null],
    ["inventory-correction", '{"direction":"decrease"}'],
    ["inventory-correction", '{"direction":"increase"}'],
  ])("undoing your own %s can't reach a batch next door %s", async (type, note) => {
    for (const amount of [1, 1000]) {
      await k.reset();
      const before = await k.everything("next");
      await k.sql(
        "insert into stock_log (household_id, product_id, amount, transaction_type, note, stock_entry_id, correlation_id) values ($1, $2, $3, $4, $5, $6, $7)",
        [id(1), id(51), amount, type, note, id(61, "next"), id(89)]
      );
      await k.call("undo_journal_entry", { correlationId: id(89), transactionType: type, confirm: true });
      expect((await k.everything("next")).stock_entries).toEqual(before.stock_entries);
    }
  });

  it("a repair handed next door's issues doesn't touch them", async () => {
    await k.reset();
    const db = createServiceClient();
    const [before, theirs] = [await k.everything("next"), await detectIssues(db, id(1, "next"))];
    expect(theirs.map((i) => i.suggested_fix.kind)).toEqual(expect.arrayContaining(["delete", "set_field"]));
    for (const issue of theirs) {
      for (const action of ["fix", "delete"] as const) await repairIssue(db, id(1), theirs, issue.id, action, true);
    }
    expect(await k.everything("next")).toEqual(before);
  });
});

it("next door can do all of it to their own rows, so the ids above are good ones", async () => {
  await k.reset();
  const got = await k.call("get_recipe", { recipeId: id(101, "next") }, TOKEN.next);
  expect(got.said).toMatch(/NEXTDOOR Rice pudding/);
  expect((await k.call("delete_recipe", { recipeId: id(101, "next"), confirm: true }, TOKEN.next)).refused).toBe(false);
  expect((await k.everything("next")).recipes).toHaveLength(2);
});

it("no tool does anything when the session has no household", async () => {
  await k.reset();
  const handlers = new Map<string, (args: Args, extra: object) => Promise<unknown>>();
  registerTools({ registerTool: (name: string, _: unknown, run: never) => handlers.set(name, run) } as never);
  expect(handlers.size).toBe(74);
  const db = vi.fn();
  for (const [name, run] of handlers) {
    for (const extra of [{}, { authInfo: { token: "x", clientId: "x", scopes: [] } }, { authInfo: { token: "x", clientId: "x", scopes: [], extra: { householdId: "" } } }]) {
      await expect(run(SAMPLES[name][0], extra).then(db), name).rejects.toThrow(/Unauthorized/);
    }
  }
  expect(db).not.toHaveBeenCalled();
  expect(k.requests()).toEqual([]);
});
