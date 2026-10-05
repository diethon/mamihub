# Frontend AGENTS.md

These rules apply to the React application in addition to the root AGENTS.md.

## Typography & Color Rules

Read and follow these rules before creating or editing frontend UI. This section is the project's typography and color source of truth. It takes precedence over conflicting fonts, palettes, or tokens in Stitch exports, design references, templates, and design skills. Do not substitute a different font or palette without an explicit user design requirement.

### Font families

- Brand / Display: `"Baloo Bhaijaan 2", sans-serif`.
- UI / Body: `"Be Vietnam Pro", sans-serif`.
- Fallback: `sans-serif`.
- Use no more than these two font families. Do not introduce another font unless explicitly requested for a special design requirement.

### Baloo Bhaijaan 2 usage

Use only for brand content or intentional visual emphasis:

- Hero headings.
- Large landing-page headings.
- Banners.
- Campaign titles.
- Empty-state headings.
- Logo text when needed.
- Important section titles.

Do not use for long content, forms, tables, product descriptions, small buttons, admin dashboards, inputs, or labels.

Default brand/display heading styling:

```css
font-family: "Baloo Bhaijaan 2", sans-serif;
font-weight: 600;
```

Do not apply this font to all HTML headings globally. The H1/H2 display scale below applies to brand and prominent landing-page headings; ordinary UI headings, forms, and admin/dashboard headings use Be Vietnam Pro. Heading semantics must follow the document structure, independently of the visual font treatment.

### Be Vietnam Pro usage

Use as the default font for the entire UI, including:

- Navbar.
- Buttons.
- Inputs and labels.
- Search and filters.
- Product cards, product names, prices, and descriptions.
- Cart and checkout.
- Seller dashboard and admin dashboard.
- Tables.
- Modals.
- Toasts.
- Validation messages.
- Ordinary UI headings and body content.

```css
font-family: "Be Vietnam Pro", sans-serif;
```

Load both font families with the weights actually used. Preserve Vietnamese diacritics and readable line heights. Reuse shared font tokens rather than repeating font-family declarations throughout components.

### Font size rules

#### Headings

| Style | Desktop | Tablet | Mobile | Font | Weight | Line-height |
| --- | --- | --- | --- | --- | --- | --- |
| Hero | 44–48px | 36–40px | 30–34px | Baloo Bhaijaan 2 | 600–700 | 1.1–1.2 |
| H1 (brand/display) | 32–36px | Scale between mobile and desktop | 28–32px | Baloo Bhaijaan 2 | 600 | Preserve readable Vietnamese text |
| H2 (important section title) | 24–28px | Scale between mobile and desktop | 22–24px | Baloo Bhaijaan 2 | 600 | Preserve readable Vietnamese text |
| H3 | 18–22px | 18–22px | 18–22px | Be Vietnam Pro | 600 | Preserve readable Vietnamese text |

Use responsive sizes within these ranges. For admin and ordinary UI H1/H2, retain the appropriate size hierarchy but use Be Vietnam Pro.

#### Body

All body styles use Be Vietnam Pro.

| Style | Size | Weight | Line-height |
| --- | --- | --- | --- |
| Body Large | 18px | 400 | 1.6 |
| Body Default | 16px | 400 | 1.5–1.6 |
| Body Small | 14px | 400 | Readable for Vietnamese text |
| Caption | 12–13px | 400 | Readable for Vietnamese text |

Body text must be at least 14px; prefer 16px. The 12–13px scale is reserved for captions and minor metadata. Do not use text smaller than 12px except for a special design requirement.

### Color system

The following palette is approved for frontend work. Do not invent new shades of pink when this palette meets the requirement.

#### Brand colors

| Token | Color | Usage |
| --- | --- | --- |
| Primary | `#F17899` | Brand highlights, prominent icons, active states, badges, decorative elements, large headings, highlighted borders |
| Primary Dark | `#C7446B` | Primary CTA, main buttons, brand text needing higher contrast, prices or important emphasis |
| Primary Hover | `#B8325B` | Hover and pressed states of primary CTA |
| Primary Light | `#FBD8E0` | Soft backgrounds, highlighted cards, section backgrounds, subtle hover, badge backgrounds, decorative areas |
| Secondary Pink | `#F7B0C2` | Supporting backgrounds, illustrations, charts, decorative elements |
| Light Pink | `#FAD7DF` | Section backgrounds, skeletons, decorative blocks, soft highlights |
| Supporting Pink | `#F7C4DB` | Icon backgrounds, tags, decorative elements |
| Peach Accent | `#F6CFB8` | Secondary accents, category cards, illustrations, subtle highlights |

Do not use Primary Light as a text color. Use Peach Accent sparingly so it does not compete with Primary. Do not use Primary for long body text.

#### Text colors

| Token | Color | Usage |
| --- | --- | --- |
| Text Primary | `#0F172A` | Default headings, product names, prices, main content, important navbar content |
| Text Secondary | `#475569` | Descriptions, subtitles, metadata, supporting information |
| Text Muted | `#94A3B8` | Placeholders, disabled text, captions, low-priority metadata |

Text Primary is the default website text color. Prices may use Primary Dark when brand emphasis is appropriate. Do not use Text Muted for important content, and do not use pastel colors for primary text. Pastel backgrounds must use dark text.

#### Brand text

Primary `#F17899` may be used for large headings, highlighted keywords, icons, brand names, and active navigation.

Do not use it for long paragraphs, product descriptions, form labels, table content, or important messages. It is too light for small text on a white background. When a brand text treatment needs higher contrast, use Primary Dark and verify contrast against the actual background.

### Button color rules

#### Primary button

Use for Buy now / Mua ngay, Create listing / Đăng bán, Checkout / Thanh toán, Confirm / Xác nhận, and primary CTA.

```css
background: #C7446B;
color: #FFFFFF;
```

Hover and pressed:

```css
background: #B8325B;
```

Primary `#F17899` remains the main brand color; Primary Dark is the default CTA background for readability. Primary CTA must be more prominent than secondary actions.

#### Secondary button

Use for Cancel / Hủy, See more / Xem thêm, secondary actions, and filter actions.

```css
background: #FBD8E0;
color: #0F172A;
```

#### Outline button

```css
background: transparent;
border: 1px solid #F17899;
color: #C7446B;
```

Use the corresponding shared tokens when implementing these styles.

### Background rules

- Main background: `#FFFFFF`.
- Soft background: `#FFF7F9`; approved alternative: `#FDF2F5`.
- Use soft backgrounds for landing-page sections, promotional sections, empty states, and category sections.
- Card background: primarily `#FFFFFF`; an optional brand border may use `#FBD8E0`.
- Do not make the entire website pink.

### Border rules

- Default border: `#E2E8F0`.
- Brand border: `#FBD8E0`.
- Focused input border: `#F17899`.

Example:

```css
input:focus {
  border-color: var(--color-primary);
}
```

### Status colors

Business states must retain their semantic colors; do not replace them with brand pink.

| State | Color | Usage |
| --- | --- | --- |
| Success | `#16A34A` | Successful payment, approved listing, completed transaction |
| Warning | `#F59E0B` | Pending listing approval, warnings, low stock |
| Error / Danger | `#DC2626` | Validation errors, delete actions, rejected listings, failed payment |
| Info | `#2563EB` | Notices, informational states |

Do not use pink to represent Error or Success. Success, Warning, Error, and Info must remain distinct.

### Color usage ratio

Aim for an approximate visual distribution of:

- 70% White / Neutral: `#FFFFFF` / `#FFF7F9`.
- 20% Light Pink: `#FBD8E0` / `#FAD7DF` / `#F7B0C2`.
- 10% Primary Pink: `#F17899`.

This is a visual guideline rather than an exact per-component quota. Keep the interface light and use pink deliberately. Admin may use less pink to improve readability and a professional presentation.

### Shared design tokens

Keep these definitions centralized in the shared frontend theme. Buyer, seller, and admin interfaces must reuse the same token system. Buyer and seller are user capabilities, not additional platform roles.

Suggested token definitions for implementation:

```css
:root {
  --font-display: "Baloo Bhaijaan 2", sans-serif;
  --font-sans: "Be Vietnam Pro", sans-serif;

  --color-primary: #F17899;
  --color-primary-dark: #C7446B;
  --color-primary-hover: #B8325B;
  --color-primary-light: #FBD8E0;

  --color-secondary-pink: #F7B0C2;
  --color-light-pink: #FAD7DF;
  --color-supporting-pink: #F7C4DB;
  --color-peach: #F6CFB8;

  --color-background: #FFFFFF;
  --color-background-soft: #FFF7F9;
  --color-background-soft-alt: #FDF2F5;

  --color-text-primary: #0F172A;
  --color-text-secondary: #475569;
  --color-text-muted: #94A3B8;

  --color-border: #E2E8F0;
  --color-border-brand: #FBD8E0;

  --color-success: #16A34A;
  --color-warning: #F59E0B;
  --color-danger: #DC2626;
  --color-info: #2563EB;
}
```

When mapping to Tailwind or shadcn/ui, preserve these color values and their intended usage. A component's primary action token must resolve to Primary Dark, while brand accents use Primary. Avoid duplicating raw color values in individual components.

### UI verification

Before finishing a frontend UI change:

- Check that only the approved font families are used in their intended contexts.
- Check responsive heading sizes, body minimum sizes, loaded weights, and Vietnamese text rendering.
- Check that colors use shared tokens and the approved palette.
- Check text contrast against actual backgrounds, especially small brand text, muted text, and semantic status labels. Use a darker approved text color when the intended foreground/background pair is not readable.
- Check primary CTA prominence, hover/pressed states, and input focus visibility.
- Check that business status colors retain their semantic meaning.
- Check consistency across buyer, seller, and admin interfaces.

## Stack

Frontend uses:

- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- lucide-react
- Sonner
- TanStack Query
- React Hook Form
- Zod
- Vitest
- Playwright

## Responsibilities

Frontend is responsible for:

- UI
- UX
- forms
- client validation
- API communication
- loading states
- error states
- empty states
- responsive design

Frontend is NOT authoritative for:

- authentication permissions
- ownership
- roles
- prices
- order totals
- listing approval
- inventory
- exchange permissions

These must be verified by NestJS.

## Architecture

Preferred data flow:

React Component

-> TanStack Query / Mutation

-> API Service

-> NestJS API

Frontend must not directly modify protected marketplace data in Supabase.

## React Rules

Use functional components.

Prefer:

- small focused components
- reusable components when appropriate
- hooks for reusable logic
- existing project conventions

Do not split components unnecessarily.

Do not introduce global state when local state or TanStack Query already solves the problem.

## Feature Structure

Prefer feature-oriented organization when compatible with the existing repository.

Example:

```text
src/
  features/
    auth/
    listings/
    favorites/
    cart/
    exchange/
    orders/
    reports/
    admin/
  components/
  hooks/
  services/
  lib/
  types/
```

Do not reorganize the entire frontend unless explicitly requested.

## TanStack Query

Use TanStack Query for server state.

Use it for:

- fetching
- caching
- mutations
- invalidation
- refetching
- server synchronization

Do not unnecessarily copy TanStack Query data into another global store.

After mutations, update or invalidate only relevant queries.

## Forms

For non-trivial forms use:

- React Hook Form
- Zod

Forms should support:

- validation messages
- submitting state
- disabled state
- backend validation errors
- success behavior

Frontend validation improves UX only.

Backend must validate again.

## UI Components

Use the project skill [frontend-ui-stack](../.agents/skills/frontend-ui-stack/SKILL.md) for UI work.

The preferred UI stack is shadcn/ui + lucide-react + Sonner + Tailwind CSS:

- Icons: Lucide SVGs, named imports, shared sizing and accessible icon-button labels. Replace Material Symbols UI glyphs when editing the converted screens; preserve brand logos and bitmap assets.
- Modals, dropdowns, tooltips and mobile drawers: the corresponding shadcn primitives, preserving their keyboard and focus behavior.
- Toasts: one root Sonner Toaster, with project typography and semantic status colors. Never report mock actions as real backend success.
- Forms: shared shadcn controls; React Hook Form and Zod when real form validation is in scope.
- Loading/reload: shared skeleton/loading components driven by actual pending work; keep the page shell visible, announce loading accessibly and respect reduced motion. Avoid artificial delays and fake progress percentages.

Inspect `components.json` and existing primitives before adding components. Use the current shadcn CLI and preserve the approved fonts, palette and Stitch layout when adapting its defaults.

Prefer existing:

- shadcn/ui
- shared project components

before creating new replacements.

Do not duplicate Button, Input, Dialog, Select or similar generic components unnecessarily.

## Required States

Relevant UI must account for:

- loading
- error
- empty
- success
- disabled
- pending

Do not only design the happy path.

## Listing UI

Normal users should see only listings allowed by backend/public API.

Listing interfaces should support relevant information such as:

- title
- images
- category
- condition
- type
- price
- favorite state
- seller information when appropriate

Do not assume listing ownership based only on frontend data.

## Sale Listings

SALE listings may support:

- Add to Cart
- Buy
- Favorite

Do not calculate authoritative price or order totals exclusively in frontend.

Backend confirms the final values.

## Free Exchange

FREE_EXCHANGE listings must NOT use normal Cart/Checkout.

Use exchange-specific actions such as:

- Request item
- Cancel request
- Accept
- Reject
- Complete

depending on authenticated user's permissions and backend response.

## Cart

Only SALE listings belong in Cart.

Frontend may display:

- quantity
- unit price
- subtotal
- estimated total

but backend checkout result is authoritative.

Always handle backend changes such as:

- item unavailable
- stock changed
- price changed
- listing hidden
- listing sold

## Favorites

Users can:

- add favorite
- remove favorite
- view favorites

Prefer mutation + query invalidation/update patterns.

## Search and Filter

MVP may support:

- keyword
- category
- listing type
- condition
- min price
- max price
- sorting

Keep filter state understandable.

Do not introduce complex search infrastructure unnecessarily.

## Admin UI

Admin pages may include:

- pending listings
- listing management
- user management
- reports
- categories

Frontend may hide admin UI from normal users.

However, backend authorization remains mandatory.

## API

Keep API logic in the existing:

- API client
- service
- query
- mutation

layer.

Avoid scattering raw fetch() calls throughout presentational components.

When API changes:

- update API client
- update TypeScript types
- update query/mutation
- update UI
- search for other consumers

## TypeScript

Avoid:

- any

Prefer:

- explicit API types
- inferred form schemas
- shared enums/types where appropriate

Do not suppress TypeScript errors to make a feature appear complete.

## Responsive UI

Pages should work reasonably on:

- desktop
- tablet
- mobile

Do not redesign unrelated screens while implementing a feature.

## Verification

Use the smallest relevant checks first:

- typecheck
- Vitest
- targeted tests
- build
- Playwright when appropriate

Never claim a test/build was run unless it actually was.
