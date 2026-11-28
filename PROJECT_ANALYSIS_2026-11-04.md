# Ishara — current project analysis

Reviewed: 4 November 2026, Asia/Dhaka. This review covers the current working tree, including the earlier theme and interaction changes. Application source and store data were not changed during this audit. This report is the only authored deliverable.

## Assessment

Keep the existing platform and visual identity. The project already has useful foundations: centralized theme tokens, guest COD checkout, server-side price verification, transactional stock updates, idempotency keys, protected admin APIs, product variants, order tracking, saved products and responsive layouts.

The next improvements should focus on purchasing correctness, selling actual available products, readable mobile layouts and reliable administration. Another broad palette replacement would have less impact than these changes.

Evidence labels below distinguish **reproduced** behavior, **source-confirmed** paths, and **design recommendations**. Database transaction scenarios were not executed against the store database.

## 1. Fix before relying on live sales

### A1 — Variantless orders fail model validation — critical, reproduced

`src/models/Order.ts:72` requires `items[].variantSku`. However, `src/app/api/orders/route.ts:180` writes an empty string for products without variants. Mongoose's required string validator rejects that value.

A locally constructed order with a valid non-variant item failed with `items.0.variantSku: Path variantSku is required.` No database connection or save was used. This establishes a model incompatibility; a real purchase was deliberately not submitted.

**Improve:** make variant SKU optional for non-variant snapshots, validate it conditionally when resolving actual product variants, and add a successful variantless transaction regression alongside the existing variant tests. Preserve rollback and authoritative pricing.

### A2 — Hard deletion can break inventory recovery — high, source-confirmed

`src/app/api/admin/products/[id]/route.ts:100` permanently deletes products. Cancellation/return processing in `src/app/api/admin/orders/[id]/route.ts:152` requires the referenced product to exist and throws `RESTOCK_FAILED` otherwise. Deleting a product referenced by an outstanding order can therefore prevent its later cancellation/return transaction from completing.

The order DELETE handler (`src/app/api/admin/orders/[id]/route.ts:192`) also removes an order without applying its stock-recovery workflow or checking lifecycle status.

**Improve:** use product archiving and order soft deletion; restrict destructive lifecycle operations; preserve historical records and define how cancelled, returned, damaged and resellable inventory should be handled. The destructive sequence was not executed during this audit.

### A3 — Checkout line prices can disagree with the verified subtotal — high, source-confirmed

Checkout uses server quote totals (`src/app/checkout/page.tsx:52`), but each product line still uses the cart's stored `item.price * item.quantity` (`:402`). A price changed after the item was saved can leave old line amounts beside the new, correct subtotal. There is already a general price-update notice at `:431`, which helps, but the arithmetic shown to the customer can still disagree.

**Improve:** render the quote's verified item prices/quantities when the quote is ready, show changed lines clearly and provide actionable stock/option errors. Keep the server total check and submit lock.

### A4 — Dashboard revenue is not collected COD revenue — high, source-confirmed

`src/app/api/admin/stats/route.ts:20` excludes only cancelled orders, then sums the total of every remaining order. Pending, confirmed, shipped and returned orders are consequently included. The UI should not present this as collected revenue. Also, `lowStockCount` comes from a list capped at ten (`:41`, `:68`), so it stops being a true count above ten.

**Improve:** separate placed-order value, delivered/paid COD, outstanding COD, cancellations and returns. Define discounts, delivery fees and refunds explicitly. Obtain actual counts separately from the limited preview lists, with a date range.

### A5 — Catalog and order search will miss older records — high as the store grows, source-confirmed

Shop downloads at most 100 products and filters them locally (`src/app/shop/page.tsx:59`, `:103`). The API caps results at 100 and has no pagination (`src/app/api/products/route.ts:43`). A product outside that initial set cannot appear even if its category/search would match.

Admin products use the same cap. Admin orders default to the latest 50 (`src/app/api/orders/route.ts:280`, `:292`) and apply text search to that downloaded subset.

**Improve:** implement server-side search/filter/sort with pagination, total match counts and stable ordering. Preserve the responsive filter experience already implemented. Define identical search and sorting rules in the client, API and category pages. Persist price filters in the URL as well if links should fully reproduce the current search.

## 2. Storefront and color improvements

### B1 — Give available products the main selling positions — high-impact design recommendation

The homepage explicitly prefers the four Studio concepts whenever they are present (`src/app/page.tsx:21–22`). Its two product sections reuse that selection (`:42`). The campaign links and editorial category links also favor these concepts. Their preview labels are honest and ordering is blocked, but a customer repeatedly encounters products they cannot buy.

**Improve:** lead with available bestsellers/new arrivals; place concepts in a smaller, clearly separate “Coming soon / Studio” section. Make the hero and category links reflect active, stocked collections. Suggested order: focused hero → compact service benefits → available products → real categories → brand/beauty story → concise FAQ.

### B2 — Reduce the mobile shop introduction — observed

At a 390 × 844 viewport, the first shop product grid began approximately **877px** below the page top. The introduction, editorial image, category chips and controls occupy the first screen before customers see merchandise.

**Improve:** use a compact shop heading on mobile, shorten introductory copy, reduce or hide its decorative image and put search/categories/products earlier. Preserve the richer imagery on the homepage. Do not remove product information to compensate for oversized decorative areas.

### B3 — Increase small text before changing the palette again — observed and source-confirmed

Service details were 7px on mobile; some product labels, option badges and footer text are 6–8px (`src/app/studio.css:233`, `:246–249`, `:265`). Desktop product titles were 12px and collection search text 11px. The problem is readability even where contrast is adequate.

**Improve:** establish a small typography scale, aiming roughly at 14–16px body/input content and 12–13px supporting labels, then test the resulting density. Give important touch controls generous hit areas, particularly product actions currently around 30–32px. Treat these sizes as design targets, not a claim that every smaller element violates a standard.

### B4 — Keep the base palette; correct its application — measured

Current default pairs from `src/app/theme.css`:

| Pair | Calculated contrast |
| --- | --- |
| Main text / ivory background | 14.42:1 |
| Muted text / ivory background | 5.48:1 |
| White text / primary burgundy | 7.98:1 |
| Burgundy / dark inverse background | 1.86:1 |

These are individual solid-color calculations, not a complete accessibility certification. Photo overlays, transparency and interaction states need separate checking.

The admin sidebar's small “Merchant Admin Portal” label uses `text-brand-ink` on `bg-inverse` (`src/app/admin/layout.tsx:158`), where the last pair is unsuitable for small text.

**Improve:** retain ivory page backgrounds, white cards, charcoal text and burgundy actions. Use `text-inverse-accent` or another readable inverse token on dark panels. Reserve secondary/gold for supporting editorial detail. Maintain a clear distinction between the primary purchase action, secondary actions, selected filters and status colors. Make disabled states distinguishable without relying only on opacity.

### B5 — Simplify the CSS cascade — source-confirmed

Theme values are centralized, but component presentation is spread over `studio.css`, `reference.css`, `palette.css` and `interactions.css`. Selectors such as `.campaign-hero` and `.studio-button` are redefined in multiple files and breakpoints. The final appearance depends heavily on import order.

**Improve:** retain `theme.css` as the single color source, consolidate each component's presentation into one owner and remove obsolete overrides. Prefer a small reusable Button/Input/Card system or scoped component styles. This is a maintainability refactor, not a reason to rebuild the store.

### B6 — Replace sample trust signals with real product information — recommendation based on current catalog

The inspected product page displayed “4.9 (76 reviews).” The repository stores rating/count fields and sample values, but contains no review collection/submission/moderation system. Verify whether these counts come from genuine imported reviews; otherwise remove them until genuine feedback is available.

Some photos are externally hosted sample URLs. The new fallback prevents a broken image box, but a logo placeholder does not help someone assess the product.

**Improve:** use SKU-specific product photos with consistent crops and useful detail images. Add a supported upload/media workflow, URL/host validation and meaningful unavailable-image states. Do not invent reviews, stock urgency or claims.

## 3. Admin, reliability and search visibility

### C1 — Admin tools need a complete operational workflow — source-confirmed

The existing product edit flow focuses on inventory/status; the PATCH schema does not support editing title, description, category or images. Orders/products lack full pagination. Campaigns use local component state and example metrics; they are correctly labelled a preview and are not connected to checkout.

**Improve:** support complete product editing, useful server-side order search, clear save/error feedback, persistent filters and lifecycle-safe actions. Either keep Campaigns out of the main operational flow or implement persisted campaigns and server-validated discounts before using them commercially. Do not prioritize decorative dashboard widgets.

### C2 — Tighten catalog validation and inventory invariants — source-confirmed

Product creation accepts `variants[].price` without a nonnegative constraint and `variants[].stock` without integer validation (`src/app/api/products/route.ts:27–28`). Image strings are not validated as supported URLs. Empty/duplicate variant SKUs are not explicitly rejected. Product PATCH allows total-stock updates independent of stored variant totals, and an empty variant array does not run its recomputation branch.

**Improve:** share a product schema across create/edit, require unique nonempty SKUs, nonnegative monetary amounts, integer stock and supported media. Preserve the invariant between variant stock and total stock in every update path, including changes concurrent with orders.

### C3 — Improve admin access lifecycle and production rate limiting — source-confirmed

Admin records have `manager` and `superadmin` roles, but protected handlers generally check only whether a JWT is valid. Tokens last seven days; verification does not consult current `isActive` state or session version. Thus changing a user's database role/active flag does not itself revoke an already-issued token.

The rate limiter is a process-local Map (`src/lib/security/rateLimit.ts`), so it is not a shared limit across multiple server instances. Forwarded IP trust depends on the hosting proxy configuration.

**Improve:** define permissions before onboarding additional staff, support session revocation and enforce a trustworthy shared/platform rate limit in multi-instance production. Existing unauthenticated endpoint checks correctly returned 401 during testing; this is lifecycle/scaling work, not a finding of anonymous admin access.

### C4 — Add proper product SEO and actual not-found responses — reproduced/source-confirmed

Product pages inherit the global page metadata; no per-product `generateMetadata` exists. The missing-product API returned **404**, but `/products/audit-missing-product-20261104` returned **HTTP 200**, with the client handling the error. This is a soft-not-found response.

**Improve:** use a server route layer for product metadata, canonical URLs and genuine `notFound()` handling. Keep interactive product selection in a client component. Add explicit indexability rules for private/transactional pages, and ensure structured data describes only real, eligible products. Root metadata currently mixes the fashion/beauty positioning with older accessories/gadgets copy.

### C5 — Make delivery information consistent with settings — source-confirmed

The quote engine reads store delivery settings, but the shipping policy hardcodes ৳70 / ৳130 and delivery times (`src/app/shipping-policy/page.tsx`). Updating admin fees can therefore leave the public policy contradictory. Package-inspection wording also differs between the product page and policy.

**Improve:** centralize approved delivery/exchange/contact content, derive fee displays from current settings and confirm operational claims with the actual courier process.

### C6 — Tracking configuration and conversion counts need alignment — source-confirmed

Admin Settings persists `metaPixelId`, but analytics loads the build-time `NEXT_PUBLIC_META_PIXEL_ID` (`src/lib/tracking/pixel.ts:10`), so changing the dashboard field does not configure the running tracker. Product ViewContent can run for its initial fallback product before live data is ready. Order confirmation calls Purchase whenever the order is successfully fetched, without a deduplication guard (`src/app/order-success/[orderId]/page.tsx:70`).

**Improve:** establish one tracking configuration source; track actual loaded products; deduplicate purchases by order/event ID; exclude admin activity and handle guest confirmation URLs carefully. Current behavior depends on whether a Pixel is configured; no advertising service was contacted for this audit.

### C7 — Improve errors and keyboard accessibility — source-confirmed/partly observed

Tracking turns non-OK/network responses into “not found” instead of distinguishing validation, rate limits and service failures. Several admin lists primarily log failures and can look empty/stale. The admin order-loading effect skips empty response arrays (`src/app/admin/orders/page.tsx:41`). Order/invoice modals lack the focus management, Escape behavior and dialog semantics already implemented for the cart/filter drawer.

**Improve:** reuse consistent error/retry/empty/saving states and an accessible modal component. Check persistent form labels; the inspected checkout had one input without an associated label or `aria-label`. Avoid clearing customer input after recoverable failures.

### C8 — Improve resilience and test coverage — source-confirmed

The entire homepage content, including its static campaign, awaits the catalog connection. Collection failures can therefore remove useful static content too. Categories/settings are fetched in shared context and again on some pages. Home/category definitions still mix database, mock and Studio sources.

**Improve:** isolate static presentation from data-dependent sections, consolidate catalog/settings access, retain honest error states and make preview data opt-in. Add regression coverage for variantless orders, catalog pagination, stale price display, delete/restock interactions, returned-order accounting and permission revocation. Test actual mobile journeys and modal keyboard behavior.

## 4. Recommended implementation order

1. **Commerce correctness:** A1, A2, A3 and A4; tests must demonstrate the failure cases and fixes.
2. **Customer usability:** B1, B2 and B3; prioritize real products, compact mobile discovery and readable typography.
3. **Color/component polish:** B4 and B5; retain the current brand, improve inverse contrast and unify reusable controls.
4. **Catalog/admin growth:** A5, C1, C2, C3 and C7; improve finding records, safe editing and operational feedback.
5. **SEO/content/measurement:** B6, C4, C5, C6 and C8; align real content, analytics and deployment behavior.

Acceptance criteria should be observable: a non-variant order succeeds in an isolated test DB; a failed order leaves stock unchanged; deleted/archived items do not break order recovery; dashboard revenue matches its stated definition; products beyond the first 100 can be found; verified line amounts add up to checkout totals; mobile users reach real products quickly; and keyboard users can operate every modal.

## Implementation update — first batch

The findings above describe the original audit. The following changes have now been implemented:

- Simple products can persist an order item without a variant SKU.
- Checkout renders individual item amounts and details from the verified quote when available.
- Product DELETE archives the product; order DELETE refuses destructive removal and directs staff to cancellation/return.
- Dashboard separates paid active order value, unpaid active value and returned order value. These are order-record amounts, not courier settlement or refund accounting. Total order count includes all statuses; low-stock count is independent of the ten-item preview.
- Dashboard failures show an error and retry rather than misleading zero statistics.
- Mobile shop hides decorative intro media and reduces spacing. At 390px, the product grid now starts around 633px instead of 877px, with no horizontal page overflow. Product names are 14px and save/order controls are 44px. Supporting labels and service text were enlarged; the dark admin sidebar uses its inverse accent token.

Verification: the updated isolated MongoDB transaction suite passed in a freshly generated disposable database, then removed that database. It exercises simple/variant orders, archived-product cancellation, repeated cancellation, refusal to delete history, financial status combinations and more than ten low-stock products. Business-rule and checkout tests, TypeScript, ESLint, theme checks and production build passed. Browser checks confirmed search and category filtering and inspected 390px mobile and 1280px desktop layouts; temporary viewport overrides were reset. No store inventory or real orders were modified. Remaining audit items, including pagination, homepage merchandising, SEO and analytics, are still outstanding.

## Implementation update — second batch, 2026-11-05

- Homepage selects available, non-preview products for the main rail. A separate, explicitly labelled preview section preserves concept designs without repeating main-rail products. Category tabs reflect the actual selected merchandise. Database selection fetches available products and previews separately so previews cannot crowd real merchandise out of the homepage limit.
- Public catalog now filters, searches, sorts and paginates on the server. Search includes product/category names, category slugs and descriptions, with literal regex escaping. Featured/rating sorts work; deterministic tie-breaking avoids duplicate items between unchanged pages. Requests validate page, limit, sort and price; out-of-range pages clamp to the last page. Demo responses follow the same filtering/pagination contract.
- Shop uses 12-item pages with total counts and Previous/Next controls when needed. Search, price, category, sort and page live in the URL. Changing filters resets the page. Debounced, abortable requests preserve the current grid while updating and prevent stale results from replacing newer results; pending grids cannot be interacted with. Category metadata is fetched separately, once per mount.
- Regression coverage includes 137 in-memory products and 125 disposable-database catalog products: search beyond 100, distinct page results, literal category search, combined price filters, rating/featured sorting, invalid requests and draft visibility. Homepage selection tests cover unavailable stock, variants and preview separation.

Validation: TypeScript, ESLint, theme checks, catalog regression tests, disposable MongoDB transaction/catalog tests, production build (37 routes) and read-only live integration checks passed. Browser review verified search, category, sorting, persisted price filters, empty states, available homepage merchandise and mobile filter controls; 390px homepage/shop had no horizontal overflow. The live store has ten products, so multi-page behavior was tested with disposable fixtures rather than adding store inventory. No real orders or store inventory were changed. Screenshots: `step-2-homepage.png`.

Still outstanding: admin list pagination, SEO/product HTTP status, analytics configuration/deduplication and the other operational refinements listed in the original audit.

## Implementation update — third batch, 2026-11-05

- Admin product and order lists now use server filtering, 25-item pages, total counts, Previous/Next, cancellation of obsolete requests and explicit error/retry states. Searches reset the page. Order search covers order number, customer name and phone; returned orders have a status tab. Empty responses replace old results. Inventory/status updates refresh the authoritative list. Product category options use store categories.
- Order list API validates pagination/status/search, escapes literal search input, counts before pagination, sorts deterministically and clamps excessive page numbers. An unavailable database yields 503 rather than a misleading empty success.
- Product detail is now a server wrapper with a client interaction component. A request-scoped shared lookup supplies the actual published product to metadata and UI. Product title, description, canonical, Open Graph and Twitter metadata are server-rendered. Missing products call `notFound()` and return HTTP 404. The route uses this installed Next.js version's documented `instant = false` option; metadata streaming is disabled in Next config so existence is resolved before response headers. Trade-off: request-time product lookup blocks initial product navigation until the database responds. No stale cross-request product cache was added.
- Order confirmation/tracking pages carry noindex/nofollow metadata.
- Analytics uses the saved admin Pixel ID, with the environment ID as fallback, and validates numeric IDs. Initialization/PageView has one code path. Product events use actual server product data, with a ref guard for duplicate effect runs. Purchase is emitted from successful checkout, with a stable order event ID and session/memory deduplication; revisiting confirmation no longer emits it. Explicit tracking calls and initial script rendering exclude admin, confirmation and tracking routes. This does not claim to unload a third-party library already loaded on an earlier public page.

Validation: production build passed; TypeScript, ESLint, theme guard and business/checkout/catalog/tracking tests passed. Mocked analytics tests verified initialization, queued product events, purchase deduplication and private-route exclusion without contacting Meta. Isolated MongoDB tests exercised 63 paged orders plus catalog fixtures, literal searches, empty responses, bounds and authenticated/anonymous visibility; the generated database was removed. Local HTTP/browser checks confirmed product title/canonical and true missing-product 404. Authenticated admin APIs were tested in the isolated database; no live admin browser login or real store mutation was performed. Screenshot: `step-3-product.png`. No Pixel ID was configured or external analytics event deliberately sent during validation.

Remaining original-audit work includes deeper admin permissions/session revocation, shared production rate limiting, product validation/editing refinements, policy/settings content consistency and broader accessibility cleanup.

## 5. Original audit verification and limits

- Theme guard passed across 51 UI files.
- TypeScript and ESLint passed.
- Existing business-rule and checkout-regression tests passed.
- Existing live integration checks passed for public catalog, read-only quotes, invalid input, unauthenticated admin rejection, invalid-login rejection, sitemap, robots and security headers.
- The extra local model-validation probe reproduced A1 without connecting/saving to a database.
- HTTP probing reproduced the product page/API 200-versus-404 mismatch.
- Browser review covered homepage, shop, a purchasable product and checkout; responsive inspection included 1280px desktop and 390px mobile. Temporary viewport changes were restored.
- Admin behavior was reviewed in source; no authenticated admin session was used. No real order, inventory edit, deletion or external message was submitted. The transaction/database test suite was not run against the store.
- These passing checks do not cover all business scenarios. In particular, existing DB tests exercise variant orders, which is why A1 can coexist with passing regression suites.
- Production build passed, including TypeScript compilation and generation of all 37 pages.
