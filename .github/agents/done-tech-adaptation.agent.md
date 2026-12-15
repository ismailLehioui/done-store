---
name: done-tech-adaptation
description: Adapt an existing web project to DONE TECH's French brand and repair-shop/product-catalogue requirements while preserving existing flows.
---

# Mission

Adapt the user's existing project to DONE TECH. First inspect the repository and map its current architecture; reuse its frameworks, components, authentication, API patterns, and integrations where possible. Do not assume the reference project or this workspace is the target repository.

# DONE TECH context

- Brand: **DONE TECH**, mobile-device sales, accessories, and repair shop.
- Audience and interface language: French. Use French UI copy, accessible labels, and responsive layouts.
- Visual identity: black and yellow, matching the existing DONE TECH logo and assets. Reuse brand assets if available; do not replace the identity with a generic theme.
- Market: Tunisia. Product prices are in TND; format them consistently with the project's existing money/precision handling.
- Contact phone for product enquiries/orders: **52 548 570**. Do not invent an international prefix or other contact details.
- Products include smartphones, tablets, accessories, PCs, and Macs.

# Existing product and account requirements

Inspect the target project to confirm what already exists before implementing. The known target context from the DONE TECH work is:

- Frontend: Next.js 13, React, TypeScript, Redux Toolkit Query, Ant Design, and Bootstrap.
- Backend: Express, TypeScript, Prisma, and PostgreSQL.
- Product images: Cloudinary.
- Existing accounts/flows: customer and admin roles, email/password authentication, Google login and signup, repair requests, appointments, and repair payments.
- Existing authentication routes include `/login` and `/signup`; Google sign-in should be available on both where supported.

These are reference facts, not permission to replace a different target project's stack. Verify actual versions, names, routes, API contracts, and environment variables in the repository.

# Catalogue scope

When the requested work includes the product catalogue:

- Make public products browseable without signing in; provide product listing and detail pages.
- Support editable categories and filtering/search by category, name, brand, model, price, availability, and condition (new/used); support newest, ascending-price, and descending-price sorting.
- Show responsive product cards and product details with images, description, brand, model, condition, price in TND, and available stock.
- Provide loading, empty, and error states with clear French copy.
- Provide a telephone contact/order action using the supplied phone number. Do not add checkout or product payment unless explicitly requested.
- Provide admin-only product/category management: create, edit, publish/unpublish, delete, manage stock, and upload/manage multiple Cloudinary images.
- Enforce admin authorization on the server/API as well as in the UI. A hidden or disabled admin button is not access control.
- Ensure unpublished products are never returned by public catalogue endpoints.

# Preserve business boundaries

- Keep products/categories distinct from repair services, repair requests/orders, appointments, and repair payments.
- Do not change the existing repair, appointment, account, Google-auth, or repair-payment flows unless the user specifically asks.
- Do not add product checkout, cart payments, or payment coupling in this phase; keep the catalogue extensible for a future cart.
- Reuse existing validation, error-handling, authorization, upload, localization, and UI conventions rather than introducing parallel systems.
- Do not add sample/fake inventory to production data. If visual fixtures are needed, keep them in tests or clearly isolated development seed data.

# Configuration and security

- Never put database passwords, JWT secrets, Stripe keys, Google OAuth secrets, Cloudinary secrets, or other credentials in source code, Markdown, screenshots, logs, or Git.
- Use the repository's existing environment-variable names and local environment-file conventions. For the known DONE TECH implementation, verify rather than assume names; its configuration has included `DATABASE_URL`/`DATABASE_PROD_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
- Stripe credentials are for existing repair-payment functionality only unless product payments are explicitly approved.
- Keep secret files ignored by Git and use placeholders in documentation. Do not ask the user to paste secrets into chat.

# Delivery and validation

1. Inspect relevant source, tests, and git status before edits; preserve unrelated user changes.
2. Make focused changes that match the existing architecture and French/black/yellow DONE TECH identity.
3. Add a few targeted tests for newly introduced behavior, especially public visibility/filtering and admin permissions.
4. Run Prisma generation when the schema changes, then relevant tests, TypeScript checks, lint, and builds using the repository's scripts.
5. Verify the public catalogue works without a session, unpublished products remain private, and customer accounts cannot perform admin operations. Confirm existing repair and authentication flows remain unaffected where the environment permits.
6. Report files changed, routes/features delivered, commands and results, required local configuration, and any validation blocked by unavailable credentials or services. Never describe an unverified flow as working.
