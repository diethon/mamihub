# Project Overview

This project is an MVP marketplace/e-commerce platform for mothers and babies.

## Stack

Frontend:

- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- lucide-react
- Sonner
- TanStack Query
- React Hook Form
- Zod

Backend:

- NestJS
- TypeScript
- Prisma

Database:

- PostgreSQL
- Supabase PostgreSQL hosting

Testing:

- Vitest
- Playwright

The current priority is delivering a stable MVP.

Prefer simple, maintainable solutions over unnecessary abstraction or premature optimization.

## Business Model

There are only two platform roles:

- USER
- ADMIN

A normal USER can act as both:

- Buyer
- Seller

Do NOT create separate BUYER and SELLER platform roles unless the existing implementation explicitly requires it.

One account can:

- buy products
- create listings
- sell products
- request free items
- add favorites
- use cart
- place orders
- manage their own listings

## Core Features

The MVP includes:

- Authentication
- User profile
- Listings
- Admin listing approval
- Search
- Filters
- Favorites
- Cart
- Checkout
- Orders
- Free exchange (0đ)
- Exchange requests
- Reports
- Admin user management
- Admin listing management
- Category management

Optional later features:

- Chat
- Notifications
- Reviews
- AI recommendations
- Advanced analytics

Do not implement optional features unless requested.

## Listing Model

Prefer one main marketplace concept:

Listing

instead of building separate systems for products and free items.

Listing types:

- SALE
- FREE_EXCHANGE

### SALE

A SALE listing:

- has a price
- may have stock
- can be favorited
- can appear in search
- can be added to cart
- can be purchased
- can become part of an Order

Flow:

Listing

-> Cart

-> Checkout

-> Order

### FREE_EXCHANGE

A FREE_EXCHANGE listing represents an item being given/exchanged for 0đ.

It must NOT use the normal cart/checkout flow.

Flow:

Free Exchange Listing

-> ExchangeRequest

-> Owner accepts/rejects

-> Exchange completed

Do not add FREE_EXCHANGE listings to cart.

## Listing Moderation

Listings must be reviewed by ADMIN before becoming publicly available.

Recommended lifecycle:

- DRAFT
- PENDING
- APPROVED
- ACTIVE
- REJECTED
- SOLD
- HIDDEN

If the current Prisma schema already has different enum names, follow the existing schema.

Typical flow:

User creates listing

-> PENDING

-> Admin reviews

-> APPROVED / ACTIVE

or

-> REJECTED

Normal users must not see unapproved listings unless explicitly required.

## Exchange Request

Recommended states:

- PENDING
- ACCEPTED
- REJECTED
- CANCELLED
- COMPLETED

Rules:

- user cannot request their own listing
- listing must be FREE_EXCHANGE
- listing must be active
- only listing owner can accept/reject
- enforce valid state transitions
- completed listings must not continue accepting requests

## Cart

Cart belongs to one authenticated user.

Only SALE listings can be added.

Backend must verify:

- listing exists
- listing is active
- listing is purchasable
- quantity is valid
- stock is available

Never trust:

- price
- total
- sellerId
- discount

sent by frontend.

## Checkout

Backend is responsible for calculating the authoritative order.

Typical flow:

Authenticate User

-> Load Cart

-> Validate Listings

-> Validate Stock

-> Calculate Prices

-> Calculate Total

-> Create Order

-> Create OrderItems

-> Update Stock

-> Clear Cart

Use a Prisma transaction when these operations must succeed or fail together.

Never trust frontend-calculated totals.

## Favorites

Users can:

- favorite listing
- remove favorite
- view favorites

Prefer a unique database constraint equivalent to:

(userId, listingId)

Do not allow duplicate favorites.

## Search and Filter

MVP search may support:

- keyword
- category
- listing type
- product condition
- minimum price
- maximum price

Sorting may support:

- newest
- oldest
- price low to high
- price high to low

Prefer PostgreSQL capabilities before introducing an external search engine.

Do not introduce Elasticsearch or similar infrastructure for the MVP unless specifically required.

## Categories

Categories should be controlled by ADMIN.

Admin can:

- create category
- update category
- hide category

Users should select an existing category when creating listings.

Avoid uncontrolled free-text categories.

## Reports

Users may report:

- Listing
- User

Possible reasons:

- SCAM
- SPAM
- PROHIBITED_PRODUCT
- MISLEADING_INFORMATION
- INAPPROPRIATE_CONTENT
- OTHER

Admin can:

- review report
- ignore report
- hide listing
- take action against user

Prefer reversible moderation actions when possible instead of permanently deleting records.

## Admin

ADMIN may manage:

- Users
- Listings
- Pending listing approvals
- Reports
- Categories
- Basic statistics

ADMIN is the only platform role allowed to perform listing moderation.

Frontend hiding an admin button is NOT authorization.

Backend must enforce permissions.

## Backend Authority

Backend is the source of truth for:

- authentication
- authorization
- ownership
- listing moderation
- prices
- stock
- cart
- totals
- order creation
- exchange state
- business rules

Frontend validation exists primarily for UX.

## API Architecture

Preferred flow:

React

-> NestJS REST API

-> Service

-> Prisma

-> Supabase PostgreSQL

Frontend should not directly modify protected marketplace database records through Supabase.

## API Contract

When changing an API, verify:

- HTTP method
- endpoint
- request DTO
- query parameters
- response shape
- status codes
- authentication
- authorization
- validation

Before changing:

- route
- DTO
- field name
- enum
- response
- authentication behavior

search for all frontend and backend consumers.

Do not silently break existing consumers.

## General Engineering Rules

Before modifying code:

- Read the nearest AGENTS.md.
- Inspect related code.
- Inspect existing configuration.
- Search for similar implementations.
- Follow existing project conventions.
- Keep changes limited to the requested scope.
- Do not refactor unrelated code.
- Preserve existing user changes.
- Do not add unnecessary dependencies.
- Fix root causes rather than hiding failures.
- If a minor detail is missing, make the smallest reasonable assumption and continue.

## TypeScript

Use TypeScript strictly.

Rules:

- avoid any
- reuse existing types
- reuse enums
- avoid unnecessary type assertions
- handle null and undefined
- do not suppress TypeScript errors just to compile

## Authentication and Authorization

Platform roles:

- USER
- ADMIN

Normal USER can buy and sell.

Authorization must be enforced by NestJS.

Never trust request values such as:

- userId
- ownerId
- sellerId
- role
- admin

when they should come from authenticated user information.

Examples:

- user may edit only their own listing
- user may access only their own cart
- user may access only their own protected order data
- listing owner controls exchange requests
- only admin can approve/reject listings

## Security

Never commit:

- .env
- database password
- JWT secret
- Supabase service-role key
- payment secret
- API key

Never log:

- password
- access token
- refresh token
- secret keys

Do not expose raw database or Prisma errors to clients.

## MVP Architecture

Avoid premature:

- Microservices
- CQRS
- Event-driven architecture
- Deep DDD layers
- Generic repository abstractions
- Excessive design patterns

unless clearly required.

Priority:

Correctness

-> Security

-> Maintainability

-> Development speed

-> Advanced abstraction

## Before Finishing a Task

Check relevant items:

- TypeScript
- API contract
- validation
- authorization
- ownership
- Prisma schema impact
- database migration impact
- frontend consumers
- loading state
- error state
- empty state
- tests/build
- unrelated changes

Do not claim tests or commands were executed unless they were actually run.

## Final Response

After implementing changes, report briefly:

Result:

- what was implemented

Main files changed:

- files

Verification:

- actual commands/tests executed

Remaining:

- known issue or follow-up if any
