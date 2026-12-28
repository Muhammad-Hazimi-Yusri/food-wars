// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { id, twoKitchens, type Args, type Kitchens, type Row } from "./helpers/two-kitchens";

/** undo_journal_entry puts the stock back as it was, for every type it says it can. */

let k: Kitchens;
beforeAll(async () => {
  k = await twoKitchens();
}, 60_000);
beforeEach(() => k.reset());
afterAll(() => k.close());

/**
 * All the food in, batch by batch. A batch that was used up comes back as a new row,
 * so `id` and the time it was made can differ. `stock_id` is what names a batch.
 */
async function stock() {
  const { stock_entries } = await k.everything("home");
  return stock_entries
    .map((entry) => Object.fromEntries(Object.entries(entry).filter(([key]) => !["id", "created_at", "updated_at"].includes(key))))
    .sort((a, b) => String(a.stock_id).localeCompare(String(b.stock_id)));
}
const logged = async (correlationId: unknown) => (await k.everything("home")).stock_log.filter((r) => r.correlation_id === correlationId);
const undo = (correlationId: unknown, transactionType: string) => k.call("undo_journal_entry", { correlationId, transactionType, confirm: true });

const MILK = id(51); // two batches: 2 packs, then 4
const RICE = id(52); // one opened batch of 900 g, in the freezer

/** Something done to the stock, the type to undo it as, and how it leaves the food. */
const CHANGES: { title: string; type: string; tool: string; args: Args; rows: number; now: (food: Row[]) => unknown; expected: unknown }[] = [
  { title: "part of a batch used", type: "consume", tool: "consume_stock", args: { productId: MILK, amount: 1 }, rows: 1, now: amounts(MILK), expected: [1, 4] },
  { title: "one batch used up and another begun", type: "consume", tool: "consume_stock", args: { productId: MILK, amount: 3 }, rows: 2, now: amounts(MILK), expected: [3] },
  { title: "an opened batch used up", type: "consume", tool: "consume_stock", args: { productId: RICE, amount: 900 }, rows: 1, now: amounts(RICE), expected: [] },
  { title: "a recipe cooked", type: "consume", tool: "consume_recipe", args: { recipeId: id(101), desiredServings: 2 }, rows: 3, now: (f) => [amounts(MILK)(f), amounts(RICE)(f)], expected: [[3], [700]] },
  { title: "food thrown away", type: "spoiled", tool: "consume_stock", args: { productId: MILK, amount: 5, spoiled: true }, rows: 2, now: amounts(MILK), expected: [1] },
  // Milk moves to the fridge and gets a shorter date when it's opened.
  { title: "two batches opened", type: "product-opened", tool: "open_stock", args: { productId: MILK, count: 2 }, rows: 2, now: (f) => of(MILK, f).map((r) => [r.open, r.location_id]), expected: [[true, id(11)], [true, id(11)]] },
  // Rice gets a new date when it thaws.
  { title: "a batch taken out of the freezer", type: "transfer-from", tool: "transfer_stock", args: { entryId: id(63), destinationLocationId: id(13) }, rows: 2, now: (f) => of(RICE, f).map((r) => r.location_id), expected: [id(13)] },
  { title: "a count corrected down", type: "inventory-correction", tool: "correct_stock", args: { productId: MILK, newAmount: 1 }, rows: 2, now: amounts(MILK), expected: [1] },
  { title: "a count corrected to none", type: "inventory-correction", tool: "correct_stock", args: { productId: MILK, newAmount: 0 }, rows: 2, now: amounts(MILK), expected: [] },
  { title: "a count corrected up", type: "inventory-correction", tool: "correct_stock", args: { productId: MILK, newAmount: 10 }, rows: 1, now: amounts(MILK), expected: [2, 8] },
  {
    title: "a shop put away", type: "purchase", tool: "add_stock", rows: 2, now: (f) => [amounts(MILK)(f), amounts(RICE)(f)], expected: [[1, 2, 4], [500, 900]],
    args: { items: [{ productId: MILK, amount: 1, price: 2, locationId: id(11) }, { productId: RICE, amount: 500 }] },
  },
];
function of(productId: string, food: Row[]) {
  return food.filter((r) => r.product_id === productId);
}
function amounts(productId: string) {
  return (food: Row[]) => of(productId, food).map((r) => Number(r.amount)).sort((a, b) => a - b);
}

describe.each(CHANGES)("$type: $title", ({ type, tool, args, rows, now, expected }) => {
  it("goes back exactly as it was, once", async () => {
    const before = await stock();
    const did = await k.call(tool, args);
    expect(did.refused, did.said).toBe(false);
    const { correlationId } = did.reply;
    const after = await stock();
    expect(now(after)).toEqual(expected);
    expect(await logged(correlationId)).toHaveLength(rows);

    expect((await undo(correlationId, type)).reply).toMatchObject({ success: true });
    expect(await stock()).toEqual(before);
    expect((await logged(correlationId)).map((r) => r.undone)).toEqual(Array(rows).fill(true));

    // Asking again doesn't put it back twice.
    expect((await undo(correlationId, type)).refused).toBe(true);
    expect(await stock()).toEqual(before);
  });

  it("is left alone when it's undone as some other type, and can still be undone properly", async () => {
    const before = await stock();
    const { correlationId } = (await k.call(tool, args)).reply;
    const after = await stock();
    for (const other of TYPES.filter((t) => t !== type)) {
      const { refused, said } = await undo(correlationId, other);
      expect(refused, `undone as ${other}`).toBe(true);
      expect(said).toContain(`logged as '${type}'`);
      expect(await stock(), `undone as ${other}`).toEqual(after);
    }
    expect((await logged(correlationId)).map((r) => r.undone)).toEqual(Array(rows).fill(false));
    expect((await undo(correlationId, type)).refused).toBe(false);
    expect(await stock()).toEqual(before);
  });
});

const TYPES = ["consume", "spoiled", "product-opened", "transfer-from", "inventory-correction", "purchase"];

it("the tool offers exactly the types tested here", async () => {
  const tool = (await k.listTools()).find((t) => t.name === "undo_journal_entry")!;
  expect((tool.inputSchema.properties!.transactionType as { enum?: string[] }).enum).toEqual(TYPES);
  expect([...new Set(CHANGES.map((c) => c.type))].sort()).toEqual([...TYPES].sort());
  for (const type of TYPES) expect(tool.description).toContain(type);
});

it("old food thrown out by a repair can be put back too", async () => {
  const before = await stock();
  const { issues } = (await k.call("find_data_issues")).reply as { issues: { id: string; issue_type: string }[] };
  const issue = issues.find((i) => i.issue_type === "expired_past_grace")!;
  const { correlationId } = (await k.call("repair_data_issue", { issueId: issue.id, action: "delete", confirm: true })).reply;
  expect(await stock()).toHaveLength(before.length - 1);
  expect((await undo(correlationId, "inventory-correction")).refused).toBe(false);
  expect(await stock()).toEqual(before);
});

it("undoing one change leaves the others, newer or older, as they are", async () => {
  const first = (await k.call("consume_stock", { productId: RICE, amount: 100 })).reply.correlationId;
  const second = (await k.call("consume_stock", { productId: RICE, amount: 250 })).reply.correlationId;
  await undo(first, "consume");
  expect(amounts(RICE)(await stock())).toEqual([650]);
  await undo(second, "consume");
  expect(amounts(RICE)(await stock())).toEqual([900]);
});
