# Fiyma Designs Architecture Rules & Guidelines

## 1. Tech Stack & Conventions
- **Framework:** Next.js App Router (`app/` directory), TypeScript (strict mode).
- **Styling:** Tailwind CSS v4, mobile-first design for lookbooks and product grids.
- **Database & ORM:** PostgreSQL accessed via Prisma ORM (`prisma/schema.prisma`).
- **State Management:** React Server Components (RSC) for data fetching, Server Actions for mutations, TanStack Query where client-side polling/cache is necessary.
- **File Naming:** kebab-case for files and folders (e.g., `product-card.tsx`, `cart-drawer.tsx`), PascalCase for React components and TypeScript interfaces.

## 2. Directory Structure Blueprint
- `app/(shop)/`: Customer-facing routes (shop, lookbook, cart, checkout).
- `app/(admin)/`: Protected admin and super-admin dashboard routes.
- `app/api/`: Shared webhook and backend utility endpoints.
- `components/`: Reusable atomic UI components.
- `lib/`: Prisma client instance, auth helpers, and utility functions.

## 3. Core Domain Rules & Workflows
- **Authentication & Roles (`Role` Enum):**
  - Values: `CUSTOMER`, `ADMIN`, `SUPER_ADMIN`.
  - Middleware must guard all routes starting with `/admin`. Regular `CUSTOMER` accounts must be redirected to the home page or login with an unauthorized error.
- **Cart & Order Pipeline:**
  - Authenticated users must have their cart items synced directly to the PostgreSQL database (`Cart` / `CartItem` models).
  - Unauthenticated users can use local session/cookie storage, which must merge into the user's database cart upon login/signup.
  - Checkout must validate stock levels before creating an `Order` record and transitioning state to `PENDING` or `PROCESSING`.
- **Media Management:**
  - Product images and lookbook visuals handled via Cloudinary optimization and secure asset URLs stored in Prisma models.

## 4. Agent Instructions for Code Generation
- Always write fully typed TypeScript code with proper interfaces for props and database payloads.
- Avoid placeholder comments (`// TODO: implement this`) in generated code; write complete, functional logic.
- Use Next.js Server Actions for form submissions and data mutations instead of raw client-side fetch calls where applicable.