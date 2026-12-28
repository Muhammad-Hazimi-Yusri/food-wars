// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { repairIssue, detectIssues } from "@/lib/mcp/data-issues";
import { createServiceClient } from "@/lib/supabase/server";
import { SAMPLES } from "./helpers/mcp-samples";
import { id, twoKitchens, type Args, type Kitchens, type ListedTool } from "./helpers/two-kitchens";

/** Permanent deletes, and undo, do nothing without `confirm: true`. */

const ASKS_FIRST: Record<string, { table: string; row: number; args: Args }> = {
  delete_recipe: { table: "recipes", row: 101, args: { recipeId: id(101) } },
  delete_product: { table: "products", row: 51, args: { productId: id(51) } },
  delete_location: { table: "locations", row: 11, args: { locationId: id(11) } },
  delete_shopping_location: { table: "shopping_locations", row: 21, args: { shoppingLocationId: id(21) } },
  delete_quantity_unit: { table: "quantity_units", row: 41, args: { quantityUnitId: id(41) } },
  delete_product_group: { table: "product_groups", row: 31, args: { productGroupId: id(31) } },
  remove_meal_plan_section: { table: "meal_plan_sections", row: 131, args: { sectionId: id(131) } },
  // Undoing a purchase takes the food back out.
  undo_journal_entry: { table: "stock_entries", row: 61, args: { correlationId: id(81), transactionType: "purchase" } },
  // The issue id is worked out from the row, so it's filled in below.
  repair_data_issue: { table: "stock_entries", row: 64, args: { action: "delete" } },
};

/**
 * These delete too, and don't ask. Each takes out one line, or lines already ticked
 * off, and can be put back by adding it again. They're listed so that a new tool
 * that deletes has to be put in one list or the other on purpose.
 */
const DOESNT_ASK = [
  "remove_from_shopping_list",
  "clear_done_shopping_list_items",
  "remove_recipe_ingredient",
  "remove_recipe_nesting",
  "unplan_meal",
  "remove_barcode",
  "remove_unit_conversion",
];
/** Food used up. It's in the journal, and undo puts it back: see mcp-undo.test.ts. */
const USES_FOOD = ["consume_stock", "correct_stock", "consume_recipe"];

let k: Kitchens;
let tools: ListedTool[];
let expired: string;

beforeAll(async () => {
  k = await twoKitchens();
  await k.reset();
  tools = await k.listTools();
  const { issues } = (await k.call("find_data_issues")).reply as { issues: { id: string; issue_type: string }[] };
  expired = issues.find((i) => i.issue_type === "expired_past_grace")!.id;
}, 60_000);
beforeEach(() => k.reset());
afterAll(() => k.close());

const argsFor = (tool: string) => (tool === "repair_data_issue" ? { issueId: expired, ...ASKS_FIRST[tool].args } : ASKS_FIRST[tool].args);
const isThere = async (tool: string) => {
  const { table, row } = ASKS_FIRST[tool];
  return (await k.sql(`select 1 from ${table} where id = $1`, [id(row)])).length === 1;
};

describe.each(Object.keys(ASKS_FIRST))("%s", (tool) => {
  it.each<[string, Args]>([
    ["no confirm", {}],
    ["false", { confirm: false }],
    ["null", { confirm: null }],
    ["the word true", { confirm: "true" }],
    ["1", { confirm: 1 }],
  ])("does nothing with %s", async (_, confirm) => {
    const before = await k.everything("home");
    expect((await k.call(tool, { ...argsFor(tool), ...confirm })).refused).toBe(true);
    expect(await k.everything("home")).toEqual(before);
    expect(await isThere(tool)).toBe(true);
    // Refused before it got near the database.
    expect(k.requests().filter((r) => !r.startsWith("GET household_ai_settings"))).toEqual([]);
  });

  it("goes ahead with confirm: true", async () => {
    expect((await k.call(tool, { ...argsFor(tool), confirm: true })).refused).toBe(false);
    expect(await isThere(tool)).toBe(false);
  });
});

it("every tool that deletes anything is accounted for", async () => {
  const deletes: string[] = [];
  for (const [tool, calls] of Object.entries(SAMPLES)) {
    for (const args of calls) {
      await k.reset();
      await k.call(tool, tool === "repair_data_issue" ? { ...args, issueId: expired } : args);
      if (k.requests().some((r) => r.startsWith("DELETE")) && !deletes.includes(tool)) deletes.push(tool);
    }
  }
  expect(deletes.sort()).toEqual([...Object.keys(ASKS_FIRST), ...DOESNT_ASK, ...USES_FOOD].sort());
}, 30_000);

it("the tools that ask say so to the assistant, and no others claim to", () => {
  const asks = tools.filter((t) => t.inputSchema.properties?.confirm?.const === true && t.inputSchema.required?.includes("confirm"));
  expect(asks.map((t) => t.name).sort()).toEqual(Object.keys(ASKS_FIRST).sort());
});

it("a repair checks for itself too, behind the tool", async () => {
  const db = createServiceClient();
  const issues = await detectIssues(db, id(1));
  const before = await k.everything("home");
  for (const issue of issues) {
    for (const action of ["fix", "delete"] as const) {
      expect(await repairIssue(db, id(1), issues, issue.id, action, false)).toMatchObject({ success: false });
    }
  }
  expect(await k.everything("home")).toEqual(before);
});
