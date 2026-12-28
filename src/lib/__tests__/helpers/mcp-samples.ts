import { day, id, type Args } from "./two-kitchens";

/**
 * At least one call that works for every tool, using every id it can take. The
 * isolation tests swap those ids for next door's, one at a time. mcp-isolation.test.ts
 * fails if a tool, or a place for an id, is missing here.
 *
 * The numbers are rows in the seed in two-kitchens.ts.
 */
const everyProductField = {
  description: "x", brand: "x", locationId: id(11), defaultConsumeLocationId: id(13), shoppingLocationId: id(21), productGroupId: id(31),
  quIdStock: id(41), quIdPurchase: id(42), parentProductId: id(52),
};
const week = { from: day(1), to: day(8) };

export const SAMPLES: Record<string, Args[]> = {
  // Inventory
  list_inventory: [{}, { expiringWithinDays: 7 }, { preamble: true }],
  search_products: [{ query: "milk" }, { query: "%" }, { query: "5000000000001" }],
  list_expiring: [{ days: 30 }],
  list_locations: [{}],
  list_units: [{}],

  // Stock
  add_stock: [{ items: [{ productId: id(51), amount: 2, price: 1, locationId: id(11), shoppingLocationId: id(21), bestBeforeDate: day(9), note: "new" }] }],
  consume_stock: [{ productId: id(51), amount: 3 }, { productId: id(51), amount: 1, spoiled: true }],
  open_stock: [{ productId: id(51), count: 2 }],
  transfer_stock: [{ entryId: id(63), destinationLocationId: id(13) }],
  correct_stock: [{ productId: id(51), newAmount: 1 }, { productId: id(51), newAmount: 50 }],

  // Pictures
  parse_receipt_image: [{ mode: "ocr", ocrText: "Whole milk 2.25 total" }, { mode: "vlm", imageBase64: "aGVsbG8=" }],
  scan_pantry_image: [{ imageBase64: "aGVsbG8=" }],

  // Clean-up. The ids of issues are worked out from the rows, so tests fill issueId in.
  find_data_issues: [{}],
  repair_data_issue: [{ issueId: "expired_past_grace", action: "delete", confirm: true }, { issueId: "duplicate_product_name", action: "fix", confirm: true }],

  // Shopping lists
  list_shopping_lists: [{}],
  get_shopping_list: [{ listId: id(91) }],
  add_to_shopping_list: [
    { listId: id(91), productId: id(52), amount: 1, unitId: id(41) },
    { listId: id(91), productId: id(51), amount: 1 },
    { listId: id(91), note: "Matches", amount: 1 },
  ],
  update_shopping_list_item: [{ itemId: id(92), amount: 9, note: "x", done: true }],
  remove_from_shopping_list: [{ itemId: id(92) }],
  clear_done_shopping_list_items: [{ listId: id(91) }],

  // Recipes
  list_recipes: [{}],
  get_recipe: [{ recipeId: id(101) }],
  consume_recipe: [{ recipeId: id(101), desiredServings: 2 }],
  create_recipe: [{ name: "Toast", productId: id(53) }],
  update_recipe: [{ recipeId: id(101), name: "x", productId: id(53) }],
  delete_recipe: [{ recipeId: id(101), confirm: true }],
  set_recipe_instructions: [{ recipeId: id(101), instructions: "x" }],
  add_recipe_ingredient: [{ recipeId: id(101), productId: id(53), amount: 1, quId: id(43) }],
  update_recipe_ingredient: [{ ingredientId: id(111), productId: id(53), amount: 2, quId: id(43) }],
  remove_recipe_ingredient: [{ ingredientId: id(111) }],
  reorder_recipe_ingredients: [{ recipeId: id(101), ingredientIds: [id(112), id(111)] }],
  add_recipe_nesting: [{ recipeId: id(103), includesRecipeId: id(101), servings: 1 }],
  update_recipe_nesting: [{ nestingId: id(121), servings: 5 }],
  remove_recipe_nesting: [{ nestingId: id(121) }],

  // Meal plan
  get_meal_plan: [{ weekStart: day(0), weekEnd: day(7) }],
  plan_meal: [
    { day: day(1), type: "recipe", recipeId: id(102), recipeServings: 1, sectionId: id(132) },
    { day: day(1), type: "product", productId: id(53), productAmount: 1, productQuId: id(43), sectionId: id(131) },
    { day: day(1), type: "note", note: "Leftovers" },
  ],
  update_planned_meal: [{ entryId: id(142), day: day(3), sectionId: id(132), productAmount: 2, productQuId: id(42) }],
  unplan_meal: [{ entryId: id(142) }],
  get_meal_plan_sections: [{}],
  add_meal_plan_section: [{ name: "Supper" }],
  update_meal_plan_section: [{ sectionId: id(131), name: "x" }],
  remove_meal_plan_section: [{ sectionId: id(131), confirm: true }],
  copy_meal_plan_week: [{ fromWeekStart: week.from, toWeekStart: week.to }],

  // Journal
  list_journal: [{}, { productId: id(51) }, { includeBookkeeping: true, includeUndone: true }],
  get_journal_entry: [{ id: id(71) }],
  list_journal_for_product: [{ productId: id(52) }],
  get_transaction_summary: [{ correlationId: id(83) }],
  undo_journal_entry: [
    { correlationId: id(81), transactionType: "purchase", confirm: true },
    { correlationId: id(82), transactionType: "spoiled", confirm: true },
    { correlationId: id(83), transactionType: "transfer-from", confirm: true },
  ],

  // Products
  create_product: [{ name: "Bread", ...everyProductField }],
  update_product: [{ productId: id(53), name: "x", ...everyProductField }],
  deactivate_product: [{ productId: id(51) }],
  delete_product: [{ productId: id(51), confirm: true }],
  get_product: [{ productId: id(51) }, { productId: id(52) }],
  list_products: [{}, { activeOnly: false, search: "m" }, { productGroupId: id(31), locationId: id(13) }],
  add_barcode: [{ productId: id(52), barcode: "5000000000002", quId: id(42), shoppingLocationId: id(22) }],
  remove_barcode: [{ barcodeId: id(151) }],
  add_unit_conversion: [{ fromQuId: id(43), toQuId: id(41), factor: 300, productId: id(53) }],
  remove_unit_conversion: [{ conversionId: id(152) }],

  // Places, shops, units, groups
  create_location: [{ name: "Shed" }],
  update_location: [{ locationId: id(11), name: "x" }],
  delete_location: [{ locationId: id(11), confirm: true }],
  create_shopping_location: [{ name: "Bakery" }],
  update_shopping_location: [{ shoppingLocationId: id(21), name: "x" }],
  delete_shopping_location: [{ shoppingLocationId: id(21), confirm: true }],
  create_quantity_unit: [{ name: "slice" }],
  update_quantity_unit: [{ quantityUnitId: id(41), name: "x" }],
  delete_quantity_unit: [{ quantityUnitId: id(41), confirm: true }],
  create_product_group: [{ name: "Snacks" }],
  update_product_group: [{ productGroupId: id(31), name: "x" }],
  delete_product_group: [{ productGroupId: id(31), confirm: true }],

  // Reports
  get_waste_report: [{}, { windowDays: 7 }],
  get_spending_report: [{}, { windowDays: 30 }],
  get_stock_value_summary: [{}],
  get_expiring_summary: [{ daysAhead: 14 }],
};
