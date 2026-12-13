# ReSell – Second-Hand Marketplace

Full-stack peer-to-peer second-hand marketplace built with React, TypeScript, Tailwind CSS, Express, and SQLite (`node:sqlite`).

## Features
- **Marketplace Catalog**: Keyword search, category filter tabs, condition & price range filtering, sorting, and pagination.
- **Product Detail & Enquiries**: Condition grades, retail savings calculation, wishlist toggle, direct buyer-to-seller enquiry & offer forms, and listing reporting.
- **Buyer & Seller Workspace (`/dashboard`)**:
  - Upload, edit, re-price, and delete product listings with JPEG/PNG/WebP image upload.
  - Toggle availability (`Available`, `Reserved`, `Sold`).
  - Manage buyer enquiries received and track sent enquiries with seller replies.
  - Manage saved wishlist and profile/password settings.
- **Admin Console (`/admin`)**:
  - First-run Admin Claim flow (or `ADMIN_PASSCODE` environment override).
  - Analytics overview, user suspension/activation, listing moderation & report triage, category CRUD, journal CMS, contact inbox, and platform settings.
- **SEO & Metadata**: Dynamic page titles, meta descriptions, Open Graph tags, JSON-LD structured data, `/sitemap.xml`, and `/robots.txt`.

## Setup & Installation

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and configure optional values (`APP_URL`, `ADMIN_PASSCODE`).
3. Start development server:
   ```bash
   npm run dev
   ```
4. Build and run in production:
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```
