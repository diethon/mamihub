# Frontend AGENTS.md

These rules apply to the React application in addition to the root AGENTS.md.

## Stack

Frontend uses:

- React
- TypeScript
- Tailwind CSS
- shadcn/ui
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
