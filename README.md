# Food Wars | 食戟

A free, open-source kitchen inventory and meal planning app — fighting food waste one meal at a time.

**[Live Demo →](https://food-wars.muhammadhazimiyusri.uk)** *(coming soon)*

> **Note:** The hosted version is currently in single-user early access.
> Use guest mode to explore, or [self-host](#self-hosting) for your own full-access instance.

> *Inspired by the creative cooking spirit of Shokugeki no Soma*

---

[![License](https://img.shields.io/badge/license-MIT-green.svg)]()
[![Version](https://img.shields.io/badge/version-0.24.0-blue.svg)]()
[![Status](https://img.shields.io/badge/status-In%20Development-yellow.svg)]()

<details>
<summary><strong>Table of Contents</strong></summary>

- [Current Features](#current-features)
- [Why Food Wars?](#why-food-wars)
- [Roadmap](#roadmap)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [Run Locally](#run-locally)
- [Self-Hosting](#self-hosting)
- [Contributing](#contributing)
- [License](#license)

</details>

## Current Features

Current version is v0.24.0

### For Users
- **Stock Overview** — View all inventory with expiry status badges
- **Responsive Views** — Mobile/desktop tables with Grocy-style quick actions (Consume, Open)
- **Add Products** — 5-tab form (basic, stock defaults, locations, QU conversions, barcodes)
- **Product Pictures** — Upload from camera or gallery (mobile-optimized)
- **Add Stock** — Quick-add entries with searchable product selector, location, expiry, price; scanning an unknown barcode creates the product and returns directly to the stock modal pre-filled
- **Stock Details** — View and edit individual batches per product
- **Status Warnings** — Clickable expired/overdue/due soon/below minimum alert banners
- **Stock Filters** — Search by name, filter by location, product group, status
- **Master Data** — Manage locations, product groups, quantity units, stores (CRUD + drag reorder)
- **Products List** — Sortable/filterable product table with column options; click any product name or image to open the Product Detail modal (History and Analytics work even for zero-stock products)
- **Stock Actions** — Consume, Open, Transfer, and Inventory Correction with FIFO logic
- **Quick Actions** — One-tap Consume/Open buttons using product defaults
- **Undo Toasts** — Every destructive action is reversible with an 8-second undo window, including Purchase transactions in the Stock Journal
- **Stock Journal** — Full transaction history with filters, pagination, and summary view
- **Shopping Lists** — Create lists, add product-linked or freeform items, group by aisle/store, drag-and-drop reorder
- **Purchase from List** — Check off items to auto-add to stock with unit conversion and product defaults
- **Auto-Generate Lists** — One-click buttons for below-min-stock, expired, and overdue products
- **Auto-Add to List** — Consuming below min stock auto-adds to designated shopping list
- **Freezer Intelligence** — Auto-adjusts due dates on freeze/thaw, warns for freeze-sensitive products
- **Authentication** — Google Sign-in with household isolation + guest mode with demo data
- **Brand Tracking** — Auto-detect brand from OFF, store-brand detection for UK supermarkets
- **Nutrition Facts** — EU Big 8 per-100g nutrition label, auto-populated from Open Food Facts
- **Nutri-Score Badge** — Color-coded A–E grade display from OFF data
- **Enhanced OFF Integration** — Expanded fields: brands, nutriments, nutrition grades, categories, ingredients, stores
- **OFF Image Persistence** — Product images downloaded from OFF to Supabase storage for reliable display
- **Refetch from OFF** — Re-fetch product data (image, brand, nutrition) from Open Food Facts on demand
- **AI Smart Input (Ollama)** — Connect your self-hosted Ollama instance for AI-powered stock entry
- **AI Chat Assistant** — Floating chat widget with natural language stock entry, recipe-aware cooking suggestions (uses actual recipe database for fulfillment, due scores, ingredient lookup, and "add missing to shopping list" actions), expiry advice, and AI recipe generation (describe a recipe in natural language, review an inline draft card with editable name/servings/ingredients, save directly to the recipe database from chat)
- **AI Settings Page** — Configure Ollama URL, test connection, select text and vision models per household
- **Guest Contact Hint** — Settings page shows contact info for guests to request Ollama server access
- **Privacy Warning** — Prominent notice that AI requests are proxied through the server; self-host for full privacy
- **Receipt Scanning** — Photograph a receipt, extract items via OCR (Tesseract.js) or Vision AI (Ollama VLM), review in editable table, and bulk-import to stock
- **Dual OCR/VLM Mode** — Choose between traditional OCR + text AI parsing or direct vision model image analysis, with automatic two-pass fallback for thinking models
- **Receipt Item Editing** — Add, edit, and delete individual receipt items with inline controls; auto-fill product defaults on match
- **Unmatched Product Wizard** — Step through unmatched receipt items, scan barcodes, create new products, and auto-match back
- **Pantry Scanning** — Photograph pantry shelves or fridge contents, Vision AI identifies products and estimates quantities, review and bulk-import to stock
- **Edit Stock Entry Pricing** — Per-unit or total price toggle with unit selector and conversion factor display when editing stock entries
- **Fractional Quick Consume** — Quick consume supports decimal amounts (e.g. 0.5 kg) for sub-unit consumption; percentage-based quick consume always calculates against the original purchase amount (not current remaining stock), so the same absolute amount is removed every time; results rounded to 2 decimal places
- **Export for AI** — One-click button copies a token-efficient inventory summary (compact JSON sorted by expiry) to clipboard, ready to paste into any LLM chat for recipe recommendations
- **Stock used vs. purchased display** — ProductDetailModal "Total stock" row shows `current/original` format (e.g. `270/300 g`) when stock has been partially consumed, giving instant visibility into usage
- **Purchase Unit Price in History** — Product History tab shows price per purchase unit by default (e.g. "£1.10/pack"), with a pill toggle to switch to per stock unit view; when the per-unit price is below £0.10 (e.g. £0.0063/g for a 300g sauce bottle), the stock-unit view automatically scales to per-100 units (e.g. "per 100g", displaying £0.63/100g) following UK supermarket convention; only shown when a QU conversion is defined; price history chart moved below the purchase log table and made collapsible

### For Contributors
- **Documentation** — README, BRANDING.md, CONTRIBUTING.md, CHANGELOG.md
- **Database Schema** — Grocy-compatible with 40+ product fields, full RLS, nutrition table, AI settings
- **Design System** — Shokugeki color palette, Japanese diner aesthetic
- **Testing** — Vitest unit tests + Playwright E2E
- **CI/CD** — GitHub Actions, Vercel deployment
- **Tooling:** `pnpm version:bump`, pre-commit hooks

### Technical Highlights
- **Stack:** Next.js 14, TypeScript, Tailwind CSS, Supabase
- **Auth:** Google OAuth + guest mode (Supabase anonymous auth)
- **AI:** Self-hosted Ollama integration with floating chat assistant (optional, proxied via API routes)
- **Icons:** Lucide
- **Theming:** Japanese mom & pop diner aesthetic (食堂)

---

## Why Food Wars?

> **Acknowledgment:** This project adapts [Grocy's](https://grocy.info) database schema and feature set. Grocy is the gold standard for self-hosted household management — Food Wars is my learning project to understand its architecture while building something accessible for less technical users.

### Background

Grocy is excellent but requires technical setup:
- Self-hosted PHP/SQLite server
- Docker knowledge for easy deployment  
- [grocy-desktop](https://github.com/grocy/grocy-desktop) exists but still needs a webserver for mobile sync

Food Wars targets a different audience: people who want Grocy-like features without managing infrastructure.

### Comparison

| | Grocy | Mealie | Tandoor | **Food Wars** |
|--|-------|--------|---------|---------------|
| **Focus** | Full household ERP | Recipe management | Recipe management | Pantry + waste reduction |
| **Hosting** | Self-host (PHP/SQLite) | Self-host (Python) | Self-host (Django) | Hosted or self-host |
| **Setup** | Docker required | Docker required | Docker required | Sign in (hosted) or Vercel + Supabase (self-host) |
| **Maturity** | Battle-tested since 2017 | Established | Established | Early development |
| **Barcode scanning** | ✅ | ❌ | ❌ | ✅ v0.8 (camera + OFF lookup) |
| **Nutrition facts** | ❌ | ✅ (recipe-level) | ✅ (recipe-level) | ✅ v0.9 (per-product, OFF auto-fill, Nutri-Score) |
| **AI input** | ❌ | ❌ | ❌ | ✅ v0.10 (Ollama NLP stock entry, receipt/pantry scan) + v0.11 (recipe-aware chat) |
| **Offline support** | ✅ Full | ✅ Full | ✅ Full | ❌ Online only |
| **Multi-user** | ✅ | ✅ | ✅ | 🔜 Planned |
| **Chores/Tasks** | ✅ | ❌ | ❌ | ❌ Not planned |
| **Mobile app** | PWA requiring webserver | Via webserver | Via webserver | Responsive web (PWA) via Vercel hosting |

### Our Niche

- **For less technical users** — No homelab, Docker, or server management required
- **Mobile-first** — Responsive design as primary target (you're in the kitchen, not at a desk)
- **Hosted option** — Just sign in at [food-wars.muhammadhazimiyusri.uk](https://food-wars.muhammadhazimiyusri.uk)
- **Self-host option** — Fork and deploy to Vercel + Supabase free tiers (see [Self-Hosting](#self-hosting))
- **Learning in public** — Built with Claude AI to learn from Grocy's architecture

### Privacy Notice

**Hosted version:** Your data is stored in the developer's Supabase database. While secured with Row Level Security (you can only access your own household's data), if you prefer full data ownership, please use the self-hosting option. Access to the hosted version is currently restricted to a single account — other visitors can use guest mode (shared demo data) or self-host for full access.

**Self-hosted:** Your data stays in your own Supabase project. See [Self-Hosting](#self-hosting) for setup instructions.

**AI features (Ollama):** If you connect an Ollama instance on the hosted version, your Ollama URL is stored in our database and AI requests are proxied through our server. For full privacy, self-host Food Wars.

---

## Roadmap

> See [CHANGELOG.md](CHANGELOG.md) for detailed version history.
> Feature set adapted from [Grocy](https://grocy.info) — ported for zero-config cloud deployment.

### Completed

<details>
<summary><strong>v0.2 - Project Foundation ✓</strong></summary>

**Goal:** Scaffolding and basic auth

- [x] Next.js 14 App Router with TypeScript
- [x] Tailwind CSS 4 with custom theme
- [x] Shokugeki color palette & Japanese fonts
- [x] shadcn/ui component library
- [x] Noren header component
- [x] Guest mode with localStorage
- [x] Supabase setup with Google OAuth
- [x] Testing (Vitest + Playwright)
- [x] GitHub Actions CI pipeline
- [x] Custom domain deployment
</details>

<details>
<summary><strong>v0.3 - Basic Inventory ✓</strong></summary>

**Goal:** Simple CRUD to validate the stack

- [x] Database: `households`, `inventory_items` tables
- [x] Row Level Security policies
- [x] Auto-create household on signup
- [x] Welcome modal with sign-in/guest options
- [x] UserMenu dropdown with Google avatar
- [x] Add/edit/delete items (name, quantity, unit, category, expiry)
- [x] WoodCard component with expiry badges
- [x] Responsive grid layout
- [x] Dual storage: Supabase (auth) + localStorage (guest)
</details>

<details>
<summary><strong>v0.4 - Schema & Stock Views ✓</strong></summary>

**Goal:** Complete Grocy-compatible database schema + stock UI

**Database schema:** (`supabase/migrations/001_core_schema.sql`)
- [x] `households` — multi-tenant container
- [x] `locations` — storage locations with `is_freezer` flag
- [x] `shopping_locations` — stores
- [x] `product_groups` — categories
- [x] `quantity_units` — units with plural names
- [x] `quantity_unit_conversions` — global and product-specific
- [x] `products` — complete Grocy fields (40+ columns)
- [x] `product_barcodes` — multiple barcodes per product
- [x] `stock_entries` — individual batches with Grocycode support
- [x] `stock_log` — transaction history (UI in v0.6)
- [x] Auto-seed default data on user signup

**Stock UI:**
- [x] `ProductForm` with 5-tab layout + picture upload
- [x] `AddStockEntryModal` for quick stock entry
- [x] `MobileStockList` — card layout for mobile
- [x] `DesktopStockTable` — table with expandable batches
- [x] `ProductDetailModal` — view/delete stock entries
- [x] `InventoryStats` + `InventoryWarnings` components
- [x] Stock aggregation by product
- [x] Supabase Storage for product pictures

**Breaking changes:**
- Database schema restructured (clean slate from v0.3)
- Guest mode temporarily disabled
</details>

<details>
<summary><strong>v0.5 - Guest Mode & Filtering ✓</strong></summary>

**Goal:** Demo-friendly guest mode + filtering UI + master data CRUD

**Guest mode (Supabase anonymous auth):**
- [x] Shared guest household (single anon account for all guests)
- [x] Auto sign-in as guest when "Try as Guest" clicked
- [x] Banner: "Guest mode — data shared and may reset anytime"
- [x] Admin endpoint `/api/admin/reset-guest` to wipe and re-seed
- [x] Seed data with varied test scenarios (edge cases for expiry, locations, etc.)

**Stock overview filters:**
- [x] Search input (filter by product name)
- [x] Location dropdown filter
- [x] Product group dropdown filter
- [x] Status dropdown filter (All, Due soon, Overdue, Expired, Below min stock, In stock)
- [x] Clear all filters button
- [x] Mobile: collapsible filter panel with toggle button

**Clickable warning banners (Grocy-style):**
- [x] Red: "X products are expired" (due_type=2, past date)
- [x] Gray: "X products are overdue" (due_type=1, past date)  
- [x] Amber: "X products are due within the next 5 days"
- [x] Teal: "X products are below defined min. stock amount"

**Summary stats:**
- [x] Total products count
- [x] Total stock entries count
- [x] Total stock value (sum of price × amount)

**Edit stock entries:**
- [x] Edit button in ProductDetailModal
- [x] Edit amount, location, expiry, price, note, opened status

**Master data management:** (`/master-data/*`)
- [x] Locations page — CRUD (name, description, is_freezer, sort_order)
- [x] Quantity units page — CRUD (name, name_plural, description, sort_order)
- [x] Product groups page — CRUD (name, description, sort_order)
- [x] Shopping locations page — CRUD (name, description, sort_order)
- [x] Soft delete support (`active` flag toggle)
- [x] Drag-and-drop reordering (sort_order)

**Products page:** (`/master-data/products`)
- [x] Products list with filters (search, product group, status)
- [x] Show: image, name, location, min stock, QU stock, QU purchase, product group, default store
- [x] Table options: show/hide columns, group by
- [x] Sortable columns (click header to sort asc/desc)
- [x] Edit/Delete/Toggle active actions
- [x] Mobile-responsive card layout
- [x] Add product page (full Grocy fields):
  - [x] Basic: name, description, active, picture, parent product
  - [x] Locations: default location, default consume location, move on open, default store
  - [x] Stock: min stock amount, accumulate sub products, treat opened as out of stock
  - [x] Due dates: due type (best before/expiration), default due days, after opened, after freezing, after thawing, should not be frozen
  - [x] Units: QU stock, QU purchase, tare weight handling
  - [x] Misc: energy (kcal), quick consume/open amounts, stock entry label, auto reprint label
- [x] Edit product page
- [x] Product-specific quantity unit conversions page

**Testing:**
- [x] Unit tests for `inventory-utils.ts`
- [x] Unit tests for stock aggregation logic
- [x] Unit tests for expiry status calculations
- [x] E2E tests for guest mode flow

**Code quality:**
- [x] Code coverage reporting (vitest --coverage)
- [x] Unused code detection (knip)
- [x] Dependency graph visualization (madge)
- [x] Consolidated constants (GUEST_HOUSEHOLD_ID)
- [x] Delete product pictures when deleting products
</details>

<details>
<summary><strong>v0.6 - Stock Actions & Journal ✓</strong></summary>
**Goal:** Consume vs Open distinction + transaction logging

> Schema ready: `stock_log` table with `stock_transaction_type` enum already in place

**Consume action:**
- [x] Partial consume (reduce quantity)
- [x] Mark as spoiled option (waste tracking)
- [x] Consume rule: opened first → due soonest → FIFO
- [x] Consume from specific location
- [x] Quick consume button (uses `quick_consume_amount`)
- [x] Log to `stock_log` with `transaction_type = 'consume'`

**Open action:**
- [x] Mark stock entry as opened
- [x] Set `opened_date`
- [x] Recalculate due date using `default_due_days_after_open`
- [x] New due date never extends original
- [x] Quick open button (uses `quick_open_amount`)
- [x] Optional: auto-move to `default_consume_location_id` if `move_on_open` is true
- [x] Log to `stock_log` with `transaction_type = 'product-opened'`

**Transfer action:**
- [x] Move stock between locations
- [x] Freezer detection: apply `default_due_days_after_freezing`
- [x] Thaw detection: apply `default_due_days_after_thawing`
- [x] Warn if `should_not_be_frozen` product moved to freezer
- [x] Log to `stock_log` with `transaction_type = 'transfer-from'` and `'transfer-to'`

**Inventory correction:**
- [x] Adjust stock amount directly
- [x] Log to `stock_log` with `transaction_type = 'inventory-correction'`

**Journal UI:**
- [x] Stock journal page with filters (product, type, date range)
- [x] Undo recent transactions (sets `undone = true`, `undone_timestamp`)
- [x] Pagination for journal entries (page size selector, prev/next, page X of Y)
- [x] Journal summary view (aggregated by product/type)
- [x] Uses `correlation_id` to group related transactions
</details>

<details>
<summary><strong>v0.7 - Shopping Lists ✓</strong></summary>

**Goal:** Manual and auto-generated shopping lists

**Core features:**
- [x] Multiple shopping lists (create, edit, delete)
- [x] Add product-linked items (inherit name, unit)
- [x] Add freeform items (just text + amount)
- [x] Checkbox to mark done
- [x] Group by product group (aisle optimization)
- [x] Group by store (`shopping_location_id`)
- [x] Drag-and-drop reordering
- [x] Progress bar (% items done)

**Inventory integration:**
- [x] "Add to stock" from shopping list item (purchase workflow)
- [x] Pre-fills stock entry with product defaults, amount, unit
- [x] Auto-remove from list when added to stock
- [x] Amount increments if product already on list (deduplication)
- [x] Auto-add to designated list when stock consumed below min

**Auto-generation:**
- [x] "Add all below min stock" button
- [x] "Add all expired" button
- [x] "Add all overdue" button
- [x] Auto-target list setting (`is_auto_target` flag)
- [x] Calculates missing amount: `min_stock - current_stock`
</details>

<details>
<summary><strong>v0.8 - Barcodes & Smart Input ✓</strong></summary>

**Goal:** Fast, error-free product entry via barcode scanning and smart defaults

**Barcode scanning (v0.8.0):**
- [x] `BarcodeScanner` reusable component with live camera feed (react-zxing)
- [x] Supports 1D (Code128, EAN-8, EAN-13, UPC-A) and 2D (QR, DataMatrix)
- [x] Barcode CRUD on product conversions page (add/edit/delete via `product_barcodes` table)
- [x] Camera scan or manual text entry for barcodes
- [x] Barcode icon on product picker fields across the app
- [x] Scan auto-fills: product, amount, unit, store from barcode metadata

**Open Food Facts integration (v0.8.1):**
- [x] Lookup unknown barcode via OFF API (`world.openfoodfacts.org`)
- [x] Auto-fill: product name, image, barcode
- [x] Opens product form pre-populated for user to complete
- [x] `/products/new?barcode=XXX` route for pre-filled product creation

**Scan-to-add-stock workflow (v0.8.2):**
- [x] Scan button on stock overview page
- [x] Known barcode: open AddStockEntryModal pre-filled with product + barcode defaults
- [x] Unknown barcode: OFF lookup, quick-create product, then add stock
- [x] Return-to-stock after product creation: scan unknown barcode → create product → auto-redirect back to stock overview with AddStockEntryModal pre-filled

**Shopping list scan workflow (v0.8.3):**
- [x] Floating scan button on shopping list detail page
- [x] Scan product on list: purchase and add to stock
- [x] Scan product not on list: add to list then purchase
- [x] Scan unknown barcode: OFF lookup, create product, add to list
- [x] Continuous scanning mode (scanner stays open between scans)

**Input productivity (v0.8.4):**
- [x] Date field shorthands (e.g., `0517` → `2025-05-17`, `+1m` → next month, `x` → never expires)
- [x] Recently used products list in product selectors
- [x] Manual barcode entry fallback for camera-less devices
- [x] Haptic feedback on successful scan
</details>

<details>
<summary><strong>v0.9 - Enhanced OFF & Product Data ✓</strong></summary>

**Goal:** Maximise Open Food Facts data, add brand tracking, nutrition facts, and store-brand detection

**Enhanced OFF integration (v0.9.0):**
- [x] Fix broken product image fetching from OFF (added `images.openfoodfacts.org` to Next.js `remotePatterns`)
- [x] Persist OFF images to Supabase storage (download on product save)
- [x] Expand OFF fields fetched: `brands`, `nutriments`, `nutrition_grades`, `categories`, `ingredients_text`, `stores`
- [x] Add `?fields=` parameter to OFF API for efficient requests
- [x] Auto-populate brand from OFF response

**Brand & store-brand detection (v0.9.1):**
- [x] Add `brand` and `is_store_brand` fields to products schema (migration 010)
- [x] Store-brand mapping config for 15+ UK supermarket brands
- [x] Auto-detect store brands (Aldi, Tesco, Sainsbury's, M&S, etc.) from OFF data
- [x] Suggest matching shopping location via toast action
- [x] Brand input field and store-brand toggle on product form

**Nutrition facts (v0.9.2):**
- [x] `product_nutrition` table with EU Big 8 per-100g values (migration 011)
- [x] Auto-populate nutrition from OFF `nutriments` on product creation
- [x] `NutritionLabel` component — EU-style nutrition facts table
- [x] `NutriScoreBadge` component — color-coded A–E grade pill
- [x] Nutrition display on product detail modal
- [x] Manual nutrition entry form (new "Nutrition" tab on product form)
- [x] Nutri-Score badge on product detail modal header

**Bug fixes & refetch (v0.9.3):**
- [x] Fix OFF product images not persisting after save (server-side download)
- [x] Fix empty nutrition data from OFF reported as valid (all-null guard)
- [x] Fix below-min-stock filter hiding products with zero stock entries
- [x] "Refetch from OFF" button on product detail modal (image, brand, nutrition)
</details>

<details>
<summary><strong>v0.10 - AI Smart Input (Ollama) — In Progress</strong></summary>

**Goal:** AI-powered input — Ollama connection, natural language stock entry, receipt scanning

**Ollama connection & settings (v0.10.0):** ✓
- [x] `household_ai_settings` table with per-household Ollama URL, text model, vision model (migration 012)
- [x] Full RLS policies (dual-mode: auth + guest) matching existing table patterns
- [x] Settings page (`/settings`) with AI configuration form
- [x] "Test Connection" button — hits Ollama's `/api/tags`, returns available models
- [x] Text model and vision model selection from available models
- [x] Privacy warning: "Your Ollama URL is stored in our database and AI requests are proxied through our server. For full privacy, self-host Food Wars."
- [x] Graceful degradation: AI features hidden/disabled when no Ollama configured
- [x] "Settings" link with Bot icon added to UserMenu dropdown
- [x] API routes: `GET/PUT /api/ai/settings`, `POST /api/ai/test-connection`, `GET /api/ai/models`
- [x] `ai-utils.ts`: `getAiSettings()`, `callOllama()`, `isAiConfigured()`, `fetchOllamaModels()`
- [x] `HouseholdAiSettings` TypeScript type in `database.ts`

**AI Chat Assistant & Natural Language Stock Entry (v0.10.1):** ✓
- [x] Floating AI chat widget (`AiChatWidget`) — FAB button (bottom-right), opens 400x500 desktop / fullscreen mobile panel
- [x] General-purpose AI assistant — cooking suggestions, expiry advice, inventory questions, and stock entry
- [x] Natural language stock entry — user types e.g. "2 cans of tomatoes, aldi, £1" and AI parses into structured items
- [x] Tagged response format — AI responds in plain text, wraps stock entries in `<stock_entry>` XML tags for mixed text/structured output
- [x] Resilient JSON parser (`ai-parse-items.ts`) — 4 extraction strategies: direct `.items`, raw array, any array value, markdown code fences
- [x] Fuzzy matching (`fuzzy-match.ts`) — bigram Dice coefficient to match AI output to existing products, units, stores, locations
- [x] Inline editable stock entry cards (`StockEntryCard`) — product select, amount, unit, date, store, price, location with matched/unmatched badges
- [x] Purchase-to-stock unit conversion in AI save flow — product-specific conversions first, then global fallback
- [x] Stock-aware AI context — system prompt includes current stock inventory (amounts, units, expiry dates) for accurate cooking and expiry answers
- [x] Conversation history — last 10 messages sent as context for multi-turn dialogue
- [x] Suggestion chips on welcome screen: "2 cans of tomatoes, aldi, £1", "What's expiring soon?", "What can I cook?"
- [x] Clear chat button (trash icon) in header
- [x] Typing indicator with bouncing dots
- [x] FAB auto-slides above sonner undo toasts via MutationObserver tracking
- [x] Guest contact hint on Settings page — email, LinkedIn, GitHub links for Ollama server access
- [x] API routes: `POST /api/ai/parse-stock` (JSON mode), `POST /api/ai/chat` (natural language mode)
- [x] Self-managing visibility — FAB only shown when AI is configured (checks `/api/ai/settings` on mount)

**Receipt scanning (v0.10.2):** ✓
- [x] Camera capture or photo upload of receipt image
- [x] Tesseract.js runs OCR in-browser (WASM, no server needed)
- [x] Extracted text sent to Ollama text model via `/api/ai/parse-receipt`
- [x] Dual mode: OCR + text AI or Vision AI (Ollama VLM) for direct image analysis
- [x] Table of parsed items with checkboxes, each row editable (product, amount, unit, date, store, price, location)
- [x] Auto-match to existing products, "Import selected" bulk-creates stock entries with purchase-to-stock conversion
- [x] Natural language refinement of parsed items (e.g. "remove the total row")
- [x] Unmatched product wizard: scan barcode → create product → auto-match back to receipt

**Bug fixes & UX polish (v0.10.3):** ✓
- [x] User-Agent header on all Ollama calls (fixes 403 behind Cloudflare Tunnel)

**Receipt improvements, image fix & stock editing (v0.10.4):** ✓
- [x] Receipt scanning: side-by-side image view, manual add/edit/delete, auto-fill product defaults, wizard fix
- [x] Barcode scanning: trim whitespace/control chars, `maybeSingle()` lookup
- [x] Image timeout fix: bypass Next.js SSR proxy for external OFF images (was blocking pages 2+ min)
- [x] Edit stock entry: per-unit/total price toggle with unit selector and conversion support
- [x] Fractional quick consume: `quick_consume_amount` accepts decimals (min 0.01, step 0.5)
- [x] Quick open label clarified: "entries" instead of misleading unit name
- [x] Receipt price input shows unit suffix (e.g. "/ bottle")

**Pantry scanning (v0.10.5):** ✓
- [x] Photograph pantry shelves or fridge contents for visual product identification via Ollama VLM
- [x] `POST /api/ai/scan-pantry` — VLM-only endpoint with pantry-specific prompt, two-pass fallback
- [x] `PantryScanDialog` — 3-step dialog (capture → processing → review) with side-by-side image + review table
- [x] Pantry scan button (ScanEye icon) in AI chat widget header
- [x] Reuses `ReceiptReviewTable` (with new `emptyMessage` prop), `bulkCreateStockEntries()`, fuzzy matching
- [x] VLM prompt tuned for visual product recognition, quantity estimation, and uncertainty notes
</details>

<details>
<summary><strong>v0.11 - Recipes ✓</strong></summary>

**Goal:** Recipe database with inventory integration

**v0.11.0 — Schema + empty page:** ✓
- [x] `recipes` table with RLS (migration 013)
- [x] `recipe_ingredients` table with RLS
- [x] `recipe_nestings` table with RLS (CHECK: no self-nesting)
- [x] `Recipe`, `RecipeIngredient`, `RecipeNesting`, joined types in `database.ts`
- [x] Empty `/recipes` page (server component)
- [x] Recipes nav link (ChefHat icon) in UserMenu

**v0.11.1 — Recipe CRUD:** ✓
- [x] Create/edit recipe form (name, description, servings, picture)
- [x] Recipe list with search/filter and card grid
- [x] Delete with undo toast (sonner)
- [x] Recipe images via `recipe-pictures` Supabase Storage bucket
- [x] `/recipes/new`, `/recipes/[id]`, `/recipes/[id]/edit` pages

**v0.11.2 — Recipe ingredients:** ✓
- [x] Add/edit/remove ingredients, drag-reorder (@dnd-kit)
- [x] Ingredient groups (collapsible sections by `ingredient_group`)
- [x] Product picker with search, quantity unit selector
- [x] `variable_amount` support ("to taste", "a pinch")

**v0.11.3 — Serving size scaling:** ✓
- [x] `desired_servings` input with stepper and quick-set buttons
- [x] Live-scaled ingredient amounts: `amount * (desired / base)`

**v0.11.4 — Stock fulfillment:** ✓
- [x] "Can I make this?" badge per recipe and per ingredient
- [x] Per-ingredient: needed vs. in-stock vs. missing amounts
- [x] "Add missing to shopping list" button
- [x] "Consume recipe" action — deducts all ingredients from stock with undo

**v0.11.5 — Nesting + produces product:** ✓
- [x] Recipe as ingredient (recipe_nestings table)
- [x] "Produces product" — recipe outputs a product on consume
- [x] Due score: calculated from expiring ingredients, sortable

**v0.11.6 — Markdown instructions + due score card badge:** ✓
- [x] `instructions TEXT` column on `recipes` table (migration 014)
- [x] `RecipeForm` — Instructions textarea with Edit/Preview tabs, live markdown preview
- [x] `/recipes/[id]` detail page — instructions rendered as markdown (`prose prose-sm`)
- [x] "Expiring!" (red) / "Due soon" (amber) badge overlaid on recipe card images (due score ≥ 50 / ≥ 5)

**v0.11.7 — AI chat recipes awareness:** ✓
- [x] Recipe library context injected into AI system prompt — fulfillment status, urgency score, ingredient list with missing markers
- [x] `<recipe_ref>` tag — inline `RecipeRefCard` (fulfillment badge + "View →" link)
- [x] `<recipe_action>` tag — "Add missing to shopping list" action button in chat
- [x] "Suggest a recipe for expiring items" chip on chat welcome screen

**v0.11.8 — AI recipe generation:** ✓
- [x] `<recipe_draft>` tag — AI emits structured JSON recipe; parsed server-side with product/unit fuzzy matching
- [x] `RecipeDraftCard` — inline review card: editable name, servings stepper, ingredient list, save flow
- [x] "Create a recipe from my stock" chip on chat welcome screen
</details>

<details>
<summary><strong>v0.12 - Meal Planning ✓</strong></summary>

**Goal:** Calendar-based meal organization

**v0.12.0 — Schema + Nav + Empty Page:** ✓
- [x] `meal_plan_sections` table with RLS (migration 015)
- [x] `meal_plan` table with RLS (migration 015)
- [x] `MealPlanSection`, `MealPlanEntry`, `MealPlanEntryWithRelations` TypeScript types in `database.ts`
- [x] Default sections seeded: Breakfast (08:00), Lunch (12:00), Dinner (18:00) for new users + guest + existing households
- [x] Empty `/meal-plan` page (server component, CalendarDays icon empty state)
- [x] "Meal Plan" nav link (CalendarDays icon) in UserMenu between Recipes and Journal

**v0.12.1 — Day View + Entry CRUD:** ✓ (mobile primary)
- [x] `MealPlanClient` — day view with section cards, date navigation (prev/next chevrons)
- [x] `AddMealEntryDialog` — add recipe/product/note to a day+section with type toggle + pickers + steppers
- [x] `MealPlanEntryCard` — shows name, type icon, servings; delete with 8-sec undo toast
- [x] `meal-plan-actions.ts` — addMealPlanEntry, removeMealPlanEntry, undoRemoveMealPlanEntry, updateMealPlanEntry
- [x] `/meal-plan?date=YYYY-MM-DD` query param routing (defaults to today)

**v0.12.2 — Week View + Fulfillment Badges:** ✓ (desktop primary)
- [x] `MealPlanWeekView` — 7-column CSS Grid (Mon–Sun × sections) with section label column
- [x] Week navigation: prev/next week chevrons + "Today" link (`?week=YYYY-MM-DD`)
- [x] Responsive: day-tab strip on mobile (Mon–Sun), week grid on desktop (`≥md`)
- [x] Recipe fulfillment badges computed server-side (green CheckCircle / red XCircle per recipe card)
- [x] `MealPlanEntryCard` `compact` mode for week grid cells (icon + name + badge, 1 line)

**v0.12.3 — Drag-and-Drop:** ✓
- [x] Drag meal cards between day×section slots (cross-slot move) — week grid + mobile sections
- [x] Reorder within same slot (DnD sort) — optimistic update + revert on failure
- [x] Touch-friendly (TouchSensor 250ms delay, PointerSensor 8px distance)
- [x] `DragOverlay` shows floating card while dragging; empty cells highlighted as drop zones

**v0.12.4 — Copy Day / Week + Sections Management:** ✓
- [x] "Copy day to..." and "Copy week →" batch actions
- [x] `MealPlanSectionsManager` — CRUD for sections (add/rename/delete/reorder)

**v0.12.5 — Shopping List Generation:** ✓
- [x] "Generate shopping list for week" — aggregates recipe ingredients, subtracts stock, adds missing to auto-target list
- [x] `aggregateWeekIngredients` pure utility in `meal-plan-utils.ts`

**v0.12.6 — "What's for Dinner?" + Nutrition:** ✓
- [x] "What's for dinner?" card on stock overview home page
- [x] Daily calorie estimate in day view header
</details>

<details>
<summary><strong>v0.13 - Product Analytics ✓</strong></summary>

**Goal:** Rich insights per product

**Product detail modal (v0.13.0):**
- [x] Stock amount (total + per location)
- [x] Stock value (amount × last price)
- [x] Amount opened
- [x] Default location display

**Purchase history (v0.13.1):**
- [x] Last purchased date
- [x] Last price paid
- [x] Average price (all time)
- [x] Price history chart (by store, over time)

**History tab polish (v0.13.8):**
- [x] Price/unit column shows purchase QU price by default (e.g. £1.10/pack) — converted client-side from stored stock-unit price via `quantity_unit_conversions`
- [x] Toggle between per-purchase-unit and per-stock-unit views (pill segmented control; only shown when a conversion factor is defined)
- [x] Stat pills (Last price, Avg price) reflect the active price view
- [x] Price history chart repositioned below the purchase log table and wrapped in a collapsible `<details>` section
- [x] Chart Y-axis and tooltip update to match the toggle (purchase or stock unit)

**Inline price editing (v0.13.11):**
- [x] Click any price cell in the History tab purchase log to edit it inline (dashed underline on hover)
- [x] Saves to `stock_log` and syncs the linked `stock_entry` price; stat pills update immediately
- [x] Pre-v0.13.1 retroactive rows (sourced from `stock_entries`, no `stock_log` row) are read-only

**Consumption analytics (v0.13.2):**
- [x] Last used/consumed date
- [x] Average shelf life (calculated from history)
- [x] Spoil rate (% marked spoiled vs normal consume)

**Quick links from modal (v0.13.0):**
- [x] View stock entries (filtered)
- [x] View stock journal
- [x] Purchase this product
- [x] Edit product

**Reports pages:**
- [x] Waste report (spoiled items over time, by product group)
- [x] Spending report (by product group, by store, over time)
- [x] Stock value report (total inventory value)
- [x] Expiring soon report (printable)

**Bug fixes & data integrity (v0.13.9):**
- [x] Deleted stock entries no longer leave ghost records in the History tab price chart
- [x] Purchase transactions in the Stock Journal are now undoable (removes the stock entry + marks the log row undone)
- [x] Product Detail modal accessible from Master Data > Products List (click product name or image); zero-stock products fully supported

**Bug fixes & UX polish (v0.13.10):**
- [x] dnd-kit hydration mismatch warning resolved — stable `id` props added to all three `DndContext` instances in the Meal Plan page (`MealPlanWeekView`, `MealPlanClient`, `MealPlanSectionsManager`)
- [x] Missing React `key` prop warning resolved — `sections.map()` in `MealPlanWeekView` now uses `<React.Fragment key={section.id}>` instead of a keyless shorthand fragment
- [x] Recipe meal entries in the week grid and mobile day view are now clickable links to `/recipes/{id}`

**Test fix (v0.13.11):**
- [x] Stale `undoTransaction` test updated — probe value changed from `'purchase'` (now handled) to `'transfer-to'` (genuinely unhandled), restoring green CI

**Bug fix (v0.13.12):**
- [x] Recipe instructions markdown numbered lists now render correctly — `@tailwindcss/typography` installed and registered via `@plugin` in `globals.css`; Tailwind preflight was stripping `list-style` with no counter-rule since the plugin was missing

**Default location display (v0.13.14):**
- [x] Product detail modal hero now shows the product's default storage location
</details>

<details>
<summary><strong>v0.14 - Cook Now</strong></summary>

**Goal:** Cooking framework inspired by Ethan Chlebowski — seasoning system → protein → form factor

**Schema & scaffolding (v0.14.0):**
- [x] `cooking_role` column on products table (protein, vegetable, starch, seasoning_system, sauce, produce, form_factor_base, other)
- [x] Cook Now nav entry and empty page
- [x] Guest seed data tagged with cooking roles

**Batch tagger (v0.14.1):**
- [x] `/cook-now/setup` page — tag products with stock using 6 cooking roles
- [x] Auto-suggest from product group keywords
- [x] Mobile-first card layout with 44px+ tap targets; compact table on desktop
- [x] Progress bar, filter toggle, optimistic saves

**Dashboard (v0.14.2):**
- [x] `/cook-now` dashboard — products grouped by cooking role in collapsible buckets
- [x] Compact product cards with expiry badges sorted by urgency
- [x] Drag-and-drop meal idea staging area (desktop sidebar / mobile bottom bar)
- [x] Staged items grouped by role with clear & remove actions

**Quick combos (v0.14.3):**
- [x] Algorithmic combo suggestions on home page "What's for Dinner?" card (inspired by Ethan Chlebowski's seasoning system → protein → form factor framework)
- [x] Up to 3 combos prioritized by expiry, displayed as compact pill groups
- [x] `generateQuickCombos()` pure utility with unit tests
- [x] "Open Cook Now →" link from home page card
</details>

---

### Future Ideas

> Post-v1.0 features, no timeline commitment.

**Advanced product features:**
- [ ] Parent/child products (product hierarchies)
- [ ] `no_own_stock` — parent products as summary views
- [ ] `cumulate_min_stock_amount_of_sub_products`
- [ ] Tare weight handling (for containers)
- [ ] Custom fields (userfields) per entity

**Household sharing:**
- [ ] Invite links for household members
- [ ] Role-based permissions
- [ ] Activity feed

**Integrations:**
- [ ] Grocery delivery APIs (Tesco, Instacart)
- [ ] Label printer support (Grocycode printing)
- [ ] Calendar sync (Google Calendar, Apple Calendar)

**AI features:**
- [ ] Smart expiry predictions based on history
- [ ] Recipe suggestions from current stock
- [ ] Chalkboard component for AI suggestions
- [ ] User-provided API keys (OpenAI, Anthropic, etc.)
- [ ] On-device mobile inference option
- [ ] Tool calling framework with Zod schema validation
- [ ] Unified AI provider abstraction (cloud / self-hosted / on-device)

**Other:**
- [ ] Multi-language support (i18n)
- [ ] Voice input for hands-free use
- [ ] Nutrition tracking & reports
- [ ] Budget tracking & alerts
- [ ] Import/export data (JSON, CSV)
- [ ] Grocy migration tool

---

### Design Philosophy

> Inspired by [Grocy](https://grocy.info) — ported for modern cloud deployment.

1. **Cloud-first** — No Docker, no server management. Sign in and go.
2. **Progressive complexity** — Start simple, enable features as needed.
3. **Waste reduction focus** — Expiry tracking is core, not an afterthought.
4. **Cozy aesthetic** — Software you enjoy using, not just tolerate.

Already happy with Grocy/Mealie/Tandoor? Stick with them — they're battle-tested and feature-complete. Food Wars is for those who want something simpler to deploy.

## Tech Stack

- [Next.js 14](https://nextjs.org) — React framework (App Router)
- [TypeScript](https://typescriptlang.org) — Type safety
- [Tailwind CSS](https://tailwindcss.com) — Utility-first CSS
- [shadcn/ui](https://ui.shadcn.com) — Accessible components
- [Supabase](https://supabase.com) — Auth & PostgreSQL database
- [react-zxing](https://github.com/nicoleahmed/react-zxing) — Barcode scanning (camera)
- [Ollama](https://ollama.com) — Self-hosted AI (optional, user-provided)
- [Lucide](https://lucide.dev) — Icons
- [Vercel](https://vercel.com) — Hosting

---

## Project Structure
```
food-wars/
├── .github/
│   └── workflows/
│       └── ci.yml                 # GitHub Actions CI pipeline
├── .husky/
│   └── pre-commit                 # Pre-commit hooks (lint, version check)
├── e2e/
│   ├── home.spec.ts               # Home page E2E test
│   ├── guest-mode.spec.ts         # Guest mode flow E2E tests
│   └── product-crud.spec.ts       # Product CRUD E2E tests
├── public/                        # Static assets
├── scripts/
│   └── bump-version.mjs           # Interactive version updater
├── src/
│   ├── app/
│   │   ├── admin/
│   │   │   └── page.tsx           # Admin page (reset guest data)
│   │   ├── api/
│   │   │   ├── admin/
│   │   │   │   └── reset-guest/
│   │   │   │       └── route.ts   # POST endpoint to reset guest data
│   │   │   ├── ai/
│   │   │   │   ├── chat/
│   │   │   │   │   └── route.ts   # POST general AI chat (natural language + stock entry)
│   │   │   │   ├── models/
│   │   │   │   │   └── route.ts   # GET available Ollama models
│   │   │   │   ├── parse-receipt/
│   │   │   │   │   └── route.ts   # POST receipt scanning (OCR/VLM/refine modes)
│   │   │   │   ├── parse-stock/
│   │   │   │   │   └── route.ts   # POST parse natural language into stock items (JSON mode)
│   │   │   │   ├── scan-pantry/
│   │   │   │   │   └── route.ts   # POST pantry scanning (VLM visual product identification)
│   │   │   │   ├── settings/
│   │   │   │   │   └── route.ts   # GET/PUT household AI settings
│   │   │   │   └── test-connection/
│   │   │   │       └── route.ts   # POST test Ollama connectivity
│   │   │   └── test-supabase/
│   │   │       └── route.ts       # Supabase connection test endpoint
│   │   ├── auth/
│   │   │   ├── callback/
│   │   │   │   └── route.ts       # OAuth callback handler
│   │   │   └── error/
│   │   │       └── page.tsx       # Auth error page
│   │   ├── journal/
│   │   │   └── page.tsx           # Stock journal page
│   │   ├── settings/
│   │   │   └── page.tsx           # AI settings page (Ollama config)
│   │   ├── master-data/
│   │   │   ├── layout.tsx         # Master data layout with tab nav
│   │   │   ├── page.tsx           # Redirects to /products
│   │   │   ├── locations/
│   │   │   │   └── page.tsx       # Locations CRUD
│   │   │   ├── products/
│   │   │   │   └── page.tsx       # Products list with filters & table options
│   │   │   ├── product-groups/
│   │   │   │   └── page.tsx       # Product groups CRUD
│   │   │   ├── quantity-units/
│   │   │   │   └── page.tsx       # Quantity units CRUD
│   │   │   └── shopping-locations/
│   │   │       └── page.tsx       # Stores CRUD
│   │   ├── products/
│   │   │   ├── new/
│   │   │   │   └── page.tsx       # Add new product page
│   │   │   └── [id]/
│   │   │       ├── edit/
│   │   │       │   └── page.tsx   # Edit product page
│   │   │       └── conversions/
│   │   │           └── page.tsx   # QU conversions page
│   │   ├── recipes/
│   │   │   ├── page.tsx           # Recipe list (card grid + search)
│   │   │   ├── new/
│   │   │   │   └── page.tsx       # Create new recipe
│   │   │   └── [id]/
│   │   │       ├── page.tsx       # Recipe detail view
│   │   │       └── edit/
│   │   │           └── page.tsx   # Edit recipe
│   │   ├── cook-now/
│   │   │   ├── page.tsx           # Cook Now dashboard (role buckets + staging)
│   │   │   └── setup/
│   │   │       └── page.tsx       # Batch tagger for cooking roles
│   │   ├── meal-plan/
│   │   │   └── page.tsx           # Meal plan weekly view
│   │   ├── reports/
│   │   │   ├── layout.tsx         # Reports layout with tab nav
│   │   │   ├── page.tsx           # Reports overview
│   │   │   ├── expiring/          # Expiring products report
│   │   │   ├── spending/          # Spending analytics report
│   │   │   ├── stock-value/       # Stock value report
│   │   │   └── waste/             # Waste tracking report
│   │   ├── shopping-lists/
│   │   │   ├── page.tsx           # Shopping lists overview
│   │   │   └── [id]/
│   │   │       └── page.tsx       # Shopping list detail
│   │   ├── test/
│   │   │   └── page.tsx           # Color palette test page
│   │   ├── globals.css            # Tailwind + theme CSS variables
│   │   ├── layout.tsx             # Root layout with fonts, Toaster + AiChatWidget
│   │   └── page.tsx               # Home/Stock overview page
│   ├── components/
│   │   ├── ai/                    # AI chat assistant components
│   │   │   ├── AiChatWidget.tsx   # Floating FAB + chat panel (global)
│   │   │   ├── ChatMessage.tsx    # User/assistant message bubbles
│   │   │   ├── PantryScanDialog.tsx # Pantry/fridge photo scanning dialog
│   │   │   ├── ReceiptCaptureDialog.tsx # Receipt scanning dialog (capture → process → review → wizard)
│   │   │   ├── ReceiptReviewTable.tsx # Editable review table for AI-parsed items
│   │   │   ├── RecipeDraftCard.tsx # AI-generated recipe review card (editable name/servings, ingredient badges, save flow)
│   │   │   ├── RecipeRefCard.tsx  # Mini recipe card (fulfillment badge + link) rendered in chat messages
│   │   │   └── StockEntryCard.tsx # Inline editable stock entry cards
│   │   ├── barcode/               # Barcode scanning components
│   │   │   ├── BarcodeScanner.tsx  # Camera scanner (react-zxing)
│   │   │   ├── BarcodesSection.tsx # Barcode CRUD for products
│   │   │   ├── ScannerDialog.tsx   # Reusable scan dialog with manual fallback
│   │   │   ├── ScanToStockFlow.tsx # Scan-to-add-stock orchestration
│   │   │   └── ScanToShoppingFlow.tsx # Scan-to-purchase on shopping lists
│   │   ├── settings/              # Settings components
│   │   │   └── AiSettingsClient.tsx # Ollama config form (URL, models, test)
│   │   ├── diner/                 # Themed components
│   │   │   ├── GuestBanner.tsx    # Guest mode warning banner
│   │   │   ├── Noren.tsx          # Header with lantern decorations
│   │   │   ├── UserMenu.tsx       # Auth dropdown menu
│   │   │   └── WelcomeModal.tsx   # First-visit onboarding modal
│   │   ├── inventory/             # Stock management components
│   │   │   ├── AddStockEntryModal.tsx
│   │   │   ├── ConsumeModal.tsx   # Product-level consume dialog
│   │   │   ├── CorrectionModal.tsx # Inventory correction dialog
│   │   │   ├── DesktopStockTable.tsx
│   │   │   ├── EditStockEntryModal.tsx
│   │   │   ├── InventoryStats.tsx
│   │   │   ├── MobileStockList.tsx
│   │   │   ├── NutriScoreBadge.tsx # Color-coded A–E grade pill
│   │   │   ├── NutritionLabel.tsx  # EU-style nutrition facts table
│   │   │   ├── ProductConversionsClient.tsx
│   │   │   ├── ProductDetailModal.tsx
│   │   │   ├── ProductForm.tsx
│   │   │   ├── StockFilters.tsx
│   │   │   ├── StockOverviewClient.tsx
│   │   │   └── TransferModal.tsx  # Transfer between locations dialog
│   │   ├── journal/               # Stock journal components
│   │   │   ├── DesktopJournalTable.tsx
│   │   │   ├── JournalClient.tsx  # Journal page client wrapper
│   │   │   ├── JournalFilters.tsx # Product, type, date range filters
│   │   │   ├── JournalPagination.tsx
│   │   │   ├── JournalSummary.tsx # Aggregated summary view
│   │   │   ├── MobileJournalList.tsx
│   │   │   └── journal-constants.ts # Shared labels, colors, formatters
│   │   ├── master-data/           # Master data components
│   │   │   ├── MasterDataForm.tsx # Reusable add/edit modal
│   │   │   ├── MasterDataList.tsx # Reusable list with CRUD
│   │   │   └── ProductsListClient.tsx # Products table with filters/sorting
│   │   ├── recipes/               # Recipe components
│   │   │   ├── RecipeDetailClient.tsx # Client wrapper (desiredServings state, orchestrates scaler + fulfillment + list + nesting)
│   │   │   ├── RecipeFulfillment.tsx  # Fulfillment badge, progress bar, cook + add-to-list actions
│   │   │   ├── RecipeForm.tsx     # Create/edit recipe (name, description, servings, picture)
│   │   │   ├── RecipeIngredientsClient.tsx # Ingredient list (DnD reorder, groups, add/edit/delete)
│   │   │   ├── RecipeNestingClient.tsx # Sub-recipe list (add/edit/remove with servings multiplier)
│   │   │   ├── RecipesListClient.tsx # Recipe card grid with search + A-Z/due-score sort + undo delete
│   │   │   ├── ProducesProduct.tsx # Product picker linking recipe output to a stock product
│   │   │   └── ServingScaler.tsx  # Serving size stepper with quick-set multipliers
│   │   ├── cook-now/              # Cook Now components
│   │   │   ├── DashboardClient.tsx  # Dashboard with drag-and-drop staging
│   │   │   ├── ProductCard.tsx      # Draggable product card with expiry badge
│   │   │   ├── RoleBucket.tsx       # Collapsible role bucket accordion
│   │   │   ├── SetupClient.tsx      # Batch tagger UI
│   │   │   └── StagingArea.tsx      # Desktop sidebar + mobile bottom bar
│   │   ├── meal-plan/             # Meal plan components
│   │   │   ├── AddMealEntryDialog.tsx
│   │   │   ├── MealPlanClient.tsx
│   │   │   ├── MealPlanEntryCard.tsx
│   │   │   ├── MealPlanSectionsManager.tsx
│   │   │   ├── MealPlanWeekView.tsx
│   │   │   └── TodaysDinnerCard.tsx # "What's for Dinner?" card (dinner recipes + quick combos)
│   │   ├── shopping/              # Shopping list components
│   │   │   ├── ShoppingListsClient.tsx    # Lists overview (CRUD)
│   │   │   └── ShoppingListDetailClient.tsx # List detail (items, grouping, purchase)
│   │   └── ui/                    # shadcn/ui components
│   │       ├── button.tsx
│   │       ├── dialog.tsx
│   │       ├── dropdown-menu.tsx
│   │       ├── image-upload.tsx
│   │       ├── input.tsx
│   │       ├── label.tsx
│   │       ├── popover.tsx
│   │       ├── select.tsx
│   │       ├── sonner.tsx         # Toast notifications (undo toasts)
│   │       └── tabs.tsx
│   ├── hooks/
│   │   ├── useGuestStorage.ts     # localStorage hook (legacy)
│   │   └── useRecentProducts.ts   # Recently used products (localStorage)
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts          # Browser Supabase client
│   │   │   ├── inventory.ts       # Stock CRUD operations
│   │   │   ├── middleware.ts      # Auth middleware helpers
│   │   │   ├── get-household.ts   # Household ID resolver (auth + guest)
│   │   │   ├── server.ts          # Server-side Supabase client
│   │   │   └── storage.ts         # File upload utilities (product + recipe pictures)
│   │   ├── __tests__/
│   │   │   ├── barcode-actions.test.ts    # Barcode CRUD tests
│   │   │   ├── cook-now-utils.test.ts     # Quick combo generation tests
│   │   │   ├── date-shorthands.test.ts    # Date shorthand tests
│   │   │   ├── inventory-utils.test.ts    # Inventory utils unit tests
│   │   │   ├── meal-plan-utils.test.ts    # Meal plan utility tests
│   │   │   ├── nutrition-mapping.test.ts  # OFF→nutrition mapping tests
│   │   │   ├── openfoodfacts.test.ts      # OFF API client tests
│   │   │   ├── shopping-list-actions.test.ts  # Shopping list action tests
│   │   │   ├── shopping-list-utils.test.ts    # Gap calculation tests
│   │   │   ├── stock-actions.test.ts      # Stock action tests
│   │   │   └── store-brand-map.test.ts    # Store-brand detection tests
│   │   ├── ai-parse-items.ts       # Resilient JSON parser for AI stock entry responses
│   │   ├── ai-utils.ts            # Ollama helpers (getAiSettings, callOllama, isAiConfigured)
│   │   ├── analytics-actions.ts   # Report analytics server actions
│   │   ├── barcode-actions.ts     # Barcode CRUD + local lookup
│   │   ├── constants.ts           # Shared constants (GUEST_HOUSEHOLD_ID, cooking roles)
│   │   ├── cook-now-actions.ts    # Cook Now server actions (updateCookingRole)
│   │   ├── cook-now-utils.ts      # Quick combo generation (generateQuickCombos)
│   │   ├── date-shorthands.ts     # Date input shorthand parser
│   │   ├── format-utils.ts        # Number formatting (formatAmount)
│   │   ├── fuzzy-match.ts         # Bigram Dice coefficient for fuzzy string matching
│   │   ├── inventory-export.ts    # CSV/PDF export for inventory
│   │   ├── inventory-utils.ts     # Stock aggregation, expiry & FIFO helpers
│   │   ├── meal-plan-actions.ts   # Meal plan server actions
│   │   ├── meal-plan-utils.ts     # Meal plan utilities
│   │   ├── openfoodfacts.ts       # Open Food Facts API client
│   │   ├── product-actions.ts     # Product server actions (OFF refetch, image download)
│   │   ├── recipe-actions.ts      # Recipe CRUD + undo + addRecipeMissingToDefaultList (AI chat action)
│   │   ├── recipe-utils.ts        # Pure recipe utilities (scaleAmount, formatScaledAmount)
│   │   ├── shopping-list-actions.ts # Shopping list server actions
│   │   ├── shopping-list-utils.ts   # Auto-generation gap calculators
│   │   ├── stock-actions.ts       # Stock actions (consume, open, transfer, correct, undo)
│   │   ├── stock-entry-utils.ts   # Shared bulk import (bulkCreateStockEntries) & unit conversion
│   │   ├── store-brand-map.ts     # UK store-brand detection config
│   │   ├── unit-conversions.ts    # Unit conversion helpers
│   │   └── utils.ts               # cn() and general utilities
│   └── types/
│       ├── ai.ts                  # AI response types (RecipeRef, RecipeAction, RecipeDraft, RecipeDraftIngredient)
│       └── database.ts            # Manual TypeScript types (Product, Stock, Recipe, etc.)
├── supabase/
│   ├── migrations/
│   │   ├── 001_core_schema.sql    # Main tables + RLS policies
│   │   ├── 002_storage.sql        # Product pictures bucket
│   │   ├── 003_guest_mode.sql     # Guest household + RLS updates
│   │   ├── 004_guest_seed_data.sql    # Demo data for guest
│   │   ├── 005_seed_guest_function.sql # Re-seed function for admin
│   │   ├── 006_fix_anon_trigger.sql   # Skip anon users in trigger
│   │   ├── 007_drop_qu_factor.sql     # Remove deprecated qu_factor column
│   │   ├── 008_shopping_lists.sql     # Shopping lists + items tables
│   │   ├── 009_barcode_index.sql     # Compound index for barcode lookups
│   │   ├── 010_brand_fields.sql     # Add brand + is_store_brand to products
│   │   ├── 011_product_nutrition.sql # Nutrition facts table with RLS
│   │   ├── 012_household_ai_settings.sql # AI settings table with RLS
│   │   ├── 013_recipes.sql        # recipes, recipe_ingredients, recipe_nestings tables + RLS
│   │   ├── 014_recipe_instructions.sql # Recipe instructions column
│   │   ├── 015_meal_plan.sql      # Meal plan sections + entries tables + RLS
│   │   ├── 016_unit_improvements.sql  # Quantity unit enhancements
│   │   ├── 017_analytics_index.sql    # Analytics query indexes
│   │   └── 018_cooking_role.sql   # cooking_role column on products
│   └── scripts/
│       └── cleanup_orphan_households.sql  # Manual cleanup script
├── BRANDING.md                    # Design system & color palette
├── CHANGELOG.md                   # Version history
├── CONTRIBUTING.md                # Development guidelines
├── README.md                      # This file
├── components.json                # shadcn/ui config
├── next.config.ts                 # Next.js configuration
├── playwright.config.ts           # E2E test config
├── vitest.config.js               # Unit test config
└── vitest.setup.ts                # Test setup
```

## Database Schema

Food Wars uses a Grocy-compatible database schema designed for comprehensive kitchen inventory management. All tables include Row Level Security (RLS) for multi-tenant data isolation.

### Tables Overview

| Table | Description | Status |
|-------|-------------|--------|
| `households` | Multi-tenant container | ✅ v0.4 |
| `locations` | Storage locations (Fridge, Freezer, Pantry) | ✅ v0.4 |
| `shopping_locations` | Stores (Tesco, Costco, Local Shop) | ✅ v0.4 |
| `product_groups` | Categories (Dairy, Produce, Meat) | ✅ v0.4 |
| `quantity_units` | Units (pc, kg, g, L, mL, pack) | ✅ v0.4 |
| `quantity_unit_conversions` | Unit conversions (1 pack = 6 pieces) | ✅ v0.4 |
| `products` | Product definitions (40+ fields) | ✅ v0.4 |
| `product_barcodes` | Multiple barcodes per product | ✅ v0.4 (UI in v0.8) |
| `stock_entries` | Individual batches in stock | ✅ v0.4 |
| `stock_log` | Transaction history for undo | ✅ v0.4 (UI in v0.6) |
| `recipes` | Recipe definitions | ✅ v0.11 |
| `recipe_ingredients` | Recipe ingredients | ✅ v0.11 |
| `meal_plan_sections` | Configurable meal sections (Breakfast, Lunch, Dinner) | ✅ v0.12 |
| `meal_plan` | Meal planning calendar entries | ✅ v0.12 |
| `shopping_lists` | Shopping list management | ✅ v0.7 |
| `shopping_list_items` | Items within shopping lists | ✅ v0.7 |
| `product_nutrition` | Nutrition facts per 100g | ✅ v0.9.2 |
| `household_ai_settings` | Per-household Ollama URL, text/vision models | ✅ v0.10.0 |

### Products Table (complete Grocy fields)

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `name` | string | required | Product name |
| `description` | text | null | Optional notes |
| `active` | boolean | true | Soft delete flag |
| `picture_file_name` | string | null | Product image filename |
| `location_id` | FK | null | Default storage location |
| `default_consume_location_id` | FK | null | Consume from here first |
| `shopping_location_id` | FK | null | Default store |
| `move_on_open` | boolean | false | Auto-move to consume location when opened |
| `product_group_id` | FK | null | Category |
| `qu_id_stock` | FK | null | Stock unit (immutable after first entry) |
| `qu_id_purchase` | FK | null | Purchase unit |
| `min_stock_amount` | decimal | 0 | Low stock threshold |
| `quick_consume_amount` | decimal | 1 | One-click consume quantity |
| `quick_open_amount` | decimal | 1 | One-click open quantity |
| `treat_opened_as_out_of_stock` | boolean | false | Opened items count as missing for min stock |
| `due_type` | int | 1 | 1=best before (ok after), 2=expiration (discard) |
| `default_due_days` | int | 0 | Pre-fill expiry days (-1 = never expires) |
| `default_due_days_after_open` | int | 0 | New expiry when opened |
| `default_due_days_after_freezing` | int | 0 | New expiry when frozen |
| `default_due_days_after_thawing` | int | 0 | New expiry when thawed |
| `should_not_be_frozen` | boolean | false | Warn if moved to freezer |
| `brand` | string | null | Brand name (auto-filled from OFF) |
| `is_store_brand` | boolean | false | Whether this is a supermarket own-brand product |
| `calories` | int | null | kcal per stock unit (legacy — see `product_nutrition`) |
| `enable_tare_weight_handling` | boolean | false | For weighing containers |
| `tare_weight` | decimal | 0 | Weight of empty container |
| `parent_product_id` | FK | null | Parent product for hierarchies |
| `no_own_stock` | boolean | false | Parent product as summary only |
| `cumulate_min_stock_amount_of_sub_products` | boolean | false | Sum child min stock amounts |
| `not_check_stock_fulfillment_for_recipes` | boolean | false | Skip recipe availability check |
| `default_stock_label_type` | int | 0 | Label printing: 0=per purchase, 1=per entry, 2=none |
| `auto_reprint_stock_label` | boolean | false | Auto-print label on purchase |
| `hide_on_stock_overview` | boolean | false | Hide from main inventory list |

### Stock Entries Table

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `product_id` | FK | required | Parent product |
| `amount` | decimal | 0 | Quantity remaining |
| `best_before_date` | date | null | Due date for this batch |
| `purchased_date` | date | today | When added to stock |
| `price` | decimal | null | Unit price paid |
| `location_id` | FK | null | Current storage location |
| `shopping_location_id` | FK | null | Where purchased |
| `open` | boolean | false | Has been opened |
| `opened_date` | date | null | When opened |
| `stock_id` | uuid | auto | Unique ID for Grocycode |
| `note` | text | null | Per-entry notes |

### Stock Log Table (transaction history)

| Field | Type | Description |
|-------|------|-------------|
| `product_id` | FK | Product affected |
| `amount` | decimal | Quantity changed |
| `transaction_type` | enum | purchase, consume, spoiled, inventory-correction, product-opened, transfer-from, transfer-to, stock-edit-old, stock-edit-new |
| `stock_id` | uuid | References stock entry |
| `undone` | boolean | Was this transaction undone? |
| `undone_timestamp` | timestamp | When undone |
| `spoiled` | boolean | Was item spoiled? |
| `correlation_id` | uuid | Groups related transactions |
| `transaction_id` | uuid | Unique per transaction |

### Product Barcodes Table

| Field | Type | Description |
|-------|------|-------------|
| `product_id` | FK | Linked product |
| `barcode` | string | Barcode value (EAN, UPC, etc.) |
| `qu_id` | FK | Pre-fill quantity unit on scan |
| `amount` | decimal | Pre-fill amount on scan |
| `shopping_location_id` | FK | Pre-fill store on scan |
| `last_price` | decimal | Auto-tracked from purchases |
| `note` | text | Per-barcode notes |

### Product Nutrition Table (per 100g, EU Big 8)

| Field | Type | Description |
|-------|------|-------------|
| `product_id` | FK | Linked product (unique — one row per product) |
| `energy_kj` | decimal | Energy in kilojoules |
| `energy_kcal` | decimal | Energy in kilocalories |
| `fat` | decimal | Total fat (g) |
| `saturated_fat` | decimal | Saturated fat (g) |
| `carbohydrates` | decimal | Total carbohydrates (g) |
| `sugars` | decimal | Sugars (g) |
| `fibre` | decimal | Dietary fibre (g) |
| `protein` | decimal | Protein (g) |
| `salt` | decimal | Salt (g) |
| `nutrition_grade` | text | Nutri-Score grade (a–e) from OFF |
| `data_source` | text | `off` (Open Food Facts), `manual`, or `cv` |

## Run Locally

### Prerequisites

- [Node.js](https://nodejs.org) v18 or higher
- [pnpm](https://pnpm.io) (recommended) or npm
- [Supabase](https://supabase.com) account (free tier)

### Setup

```bash
# 1. Clone the repository
git clone https://github.com/Muhammad-Hazimi-Yusri/food-wars.git
cd food-wars

# 2. Install dependencies
pnpm install

# 3. Set up environment
cp .env.example .env.local
# Add your Supabase credentials

# 4. Run migrations
pnpm db:migrate

# 5. Start dev server
pnpm dev
```

### Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

Get these from [Supabase Dashboard](https://supabase.com) → Project Settings → API.

### Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start dev server |
| `pnpm build` | Build for production |
| `pnpm start` | Run production build |
| `pnpm lint` | Run ESLint |
| `pnpm test` | Run unit tests (watch mode) |
| `pnpm test:run` | Run unit tests once |
| `pnpm test:run --coverage` | Run tests with coverage report |
| `pnpm test:e2e` | Run Playwright E2E tests |
| `pnpm version:bump` | Interactive version updater |
| `npx knip` | Find unused files, exports, dependencies |
| `npx madge --image graph.png --extensions ts,tsx --ts-config tsconfig.json src/` | Generate dependency graph |

---

## MCP Server (Claude integration)

Food-wars exposes its inventory as an MCP (Model Context Protocol) server at
`/api/mcp`, so Claude can act on the app directly — list stock, consume items,
parse receipt or pantry photos, find data-quality issues, drive shopping
lists and recipes. All mutations write to `stock_log` with a `correlation_id`,
so Claude-driven changes appear in the Journal and the 8-second undo button
works the same as for in-app actions.

### Generate an API token

Settings → AI → **Generate API Token**. The token is shown once — copy it.

### Claude Code

```bash
claude mcp add food-wars --transport http https://your-host/api/mcp \
  --header "Authorization: Bearer fw_..."
```

Then in any session: `/mcp` should list `food-wars` with its tools.

### Claude Desktop

Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "food-wars": {
      "url": "https://your-host/api/mcp",
      "headers": { "Authorization": "Bearer fw_..." }
    }
  }
}
```

Drag a receipt photo into the chat and ask "add these to my pantry" — Claude
calls `parse_receipt_image` then `add_stock`.

### claude.ai (web) and Claude iOS app — OAuth

claude.ai's web Custom Connector dialog and the iOS Claude app don't accept a
static bearer header — they only support OAuth. Food-wars ships its own
OAuth 2.1 authorization server for exactly this case.

In Claude: **Settings → Connectors → Add Custom Connector → URL =
`https://your-host/api/mcp`**, leave OAuth fields blank. Claude will:

1. Discover the authorization server via `/.well-known/oauth-protected-resource`
2. Dynamically register itself as a client (RFC 7591)
3. Open `/oauth/authorize` in a browser → you sign in with Google → tap **Allow**
4. Receive a long-lived access token and start calling tools

Only Google-signed-in (non-guest) users can authorize. Tokens default to a
one-year lifetime and can be revoked from the database.

### Tool surface

`list_inventory`, `search_products`, `list_expiring`, `list_locations`,
`list_units`, `add_stock`, `consume_stock`, `open_stock`, `transfer_stock`,
`correct_stock`, `parse_receipt_image`, `scan_pantry_image`,
`find_data_issues`, `repair_data_issue`, `list_shopping_lists`,
`get_shopping_list`, `add_to_shopping_list`, `list_recipes`, `get_recipe`,
`consume_recipe`.

`repair_data_issue` requires `confirm: true` and only deactivates products
(not hard-delete). Stock deletes write to the Journal for undo.

### Smoke test

```bash
curl -X POST https://your-host/api/mcp \
  -H "Authorization: Bearer fw_..." \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize",
       "params":{"protocolVersion":"2025-03-26","capabilities":{},
                 "clientInfo":{"name":"curl","version":"1"}}}'
```

---

## Testing

### Unit Tests
```bash
pnpm test:run              # Run once
pnpm test                  # Watch mode
pnpm test:run --coverage   # With coverage
```

The MCP server's tests (`src/lib/__tests__/mcp-*.test.ts`) run the project's own
migrations on a real Postgres inside the test process ([PGlite](https://pglite.dev)),
so they need no Docker and never touch a hosted project. They call `/api/mcp` with
a token, as Claude does, and check that:

- every tool, given any id from another household, returns nothing and changes nothing
- missing, wrong, expired and revoked tokens are refused
- the tools that ask for `confirm: true` do nothing without it
- undo puts the stock back exactly, for each type it supports

A new tool needs a sample call in `helpers/mcp-samples.ts`, or the tests fail.

### E2E Tests

E2E tests require local Supabase:
```bash
# Start local Supabase (requires Docker)
supabase start

# Run E2E tests
pnpm test:e2e

# Run with UI
pnpm test:e2e --ui
```

To stop Supabase when done:
```bash
supabase stop
```

## Self-Hosting

This is FOSS (MIT license). If you prefer full control:

1. **Fork the repo** — Click "Fork" on GitHub
2. **Create Supabase project** — [supabase.com](https://supabase.com) (free tier)
3. **Run migrations** — Copy SQL from `supabase/migrations/`
4. **Enable Google OAuth** — Supabase Dashboard → Authentication → Providers
5. **Deploy to Vercel** — Connect your fork, add env vars
6. **Customize** — It's your code now, modify as you wish

---

## Contributing

Contributions welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Version Bumping

When making feature changes, bump the version:

```bash
pnpm version:bump
# Enter: patch, minor, major, or specific version (e.g., 0.2.0)
```

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---

## Credits

- Design inspired by [Shokugeki no Soma](https://en.wikipedia.org/wiki/Food_Wars!:_Shokugeki_no_Soma)
- Architecture informed by [Grocy](https://grocy.info/) (MIT)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- Tests run on [PGlite](https://github.com/electric-sql/pglite) by ElectricSQL (Apache 2.0)

---

<div align="center">

**食戟 — The secret ingredient is always love... and not letting food expire.**

</div>
