<div align="center">

# Al Nasir Motors Pakistan

**Commercial vehicle platform & operations admin panel for CHTC Kama and Kinwin in Pakistan.**

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_%26_Auth-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://www.alnasirmotors.com)

[Live Website](https://www.alnasirmotors.com) · [Admin Panel](https://www.alnasirmotors.com/admin)

</div>

---

## Preview

![Homepage](/public/screenshots/homepage.png)

![Vehicles](/public/screenshots/vehicles.png)

![Brands](/public/screenshots/brands.png)

![Admin Panel](/public/screenshots/adminPanel.png)

---

## Overview

**Al Nasir Motors Pakistan** is a full-stack web platform built with Next.js App Router and Supabase:

- **Public Storefront:** Vehicle catalog with search (`/products?q=`), side-by-side vehicle comparison, interactive dealer locator, inquiry tracking, news, careers, gallery, and customer testimonials.
- **Admin Workspace:** Mobile-first operations dashboard with role-based access control, dynamic product & media management, direct email replies to customer inquiries, and sales analytics.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Framework** | Next.js 16 (App Router, Turbopack), React 19, TypeScript 5 |
| **Styling & UI** | Tailwind CSS v4 (`@theme`), shadcn/ui, Radix UI, Framer Motion |
| **Backend & Auth** | Supabase (Postgres, Auth, Storage, Row Level Security) |
| **Email & Media** | Resend (transactional & admin reply emails), Cloudinary (video CDN) |
| **Maps & Charts** | Leaflet / react-leaflet, Recharts |

---

## Key Features

### Public Storefront
- **Product Catalog & Search:** Category/brand filtering, `/products?q=` deep-link search, image galleries, specifications tables, brochure downloads, and inline inquiry forms.
- **Vehicle Comparison:** Side-by-side spec comparison for up to 3 models.
- **Dealer Network:** Interactive Leaflet map with city and province filters plus dedicated dealer pages.
- **Inquiry Tracking:** Every inquiry receives a unique `INQ-` reference ID trackable at `/track-inquiry` without signing in.
- **News, Careers & Testimonials:** Dynamic news/video posts, job listings with CV applications, and admin-moderated customer reviews.

### Admin Panel
- **Role-Based Access Control:** Four roles (`super_admin`, `editor`, `sales`, `hr`) backed by `admin_profiles` and enforced server-side across all `/api/admin/*` routes.
- **Dashboard & Analytics:** Cached KPI overview with skeleton loading, inquiry trend charts, type/status breakdowns, top cities, and response-time metrics at `/admin/analytics`.
- **Products & Content CMS:** Mobile card views with bottom-sheet filters, bulk actions, drag-reorderable key features and specification rows, and automated Supabase/Cloudinary media cleanup.
- **Inquiry Pipeline & Direct Email:** Status filter chips, Call/WhatsApp/Email quick actions, and direct branded email replies sent straight from the admin panel (automatically marking inquiries as `Responded`).
- **Workspace UX:** Persistent Light/Dark theme, `⌘K` command palette, real-time bell notifications, 1-hour session expiry, and instant cache revalidation for dealer pages.

---

## Getting Started

### Prerequisites

- **Node.js** 18+ (20+ recommended)
- **Supabase**, **Resend**, and **Cloudinary** accounts

### Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/your-username/chtc_kama_pakistan.git
cd chtc_kama_pakistan

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local

# 4. Start the development server
npm run dev
```

| App | Local URL |
|---|---|
| Public Storefront | `http://localhost:3000` |
| Admin Panel | `http://localhost:3000/admin` |

---

## Environment Variables

<details>
<summary><strong>Required &amp; Optional Variables</strong> (click to expand)</summary>

### Supabase
| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable (`sb_publishable_...`) or anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret (`sb_secret_...`) or service role key (server-only) |

### Email (Resend)
| Variable | Description |
|---|---|
| `RESEND_API_KEY` | Resend API key |
| `NOTIFICATION_FROM_EMAIL` | Verified sender address for automated emails (e.g. `noreply@alnasirmotors.com`) |
| `NOTIFICATION_FROM_NAME` | Sender display name |
| `SALES_NOTIFICATION_EMAIL` | Admin inbox receiving new inquiry and testimonial alerts (`izhar@alnasirmotors.com`) |
| `ADMIN_REPLY_FROM_EMAIL` | Optional sender address for direct admin panel replies (defaults to `SALES_NOTIFICATION_EMAIL`) |

### Media (Cloudinary)
| Variable | Description |
|---|---|
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for news video uploads |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

### Optional
| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for SEO, sitemap, and email links |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Google Analytics measurement ID |
| `INQUIRY_WEBHOOK_URL` | Optional webhook triggered on new inquiry submissions |

</details>

---

## Project Structure

<details>
<summary><strong>Directory Overview</strong> (click to expand)</summary>

```text
chtc_kama_pakistan/
├── app/
│   ├── globals.css              # Tailwind v4 @theme & global styles
│   ├── layout.tsx               # Root layout, fonts, SEO metadata, JSON-LD
│   ├── sitemap.ts & robots.ts   # Dynamic sitemap & crawler rules
│   ├── products/                # Catalog, category, detail & compare routes
│   ├── find-dealer/             # Interactive dealer finder & detail pages
│   ├── admin/                   # Admin panel routes & loading states
│   └── api/                     # Public & authenticated API route handlers
├── src/
│   ├── components/              # UI components (admin, home, products, news)
│   ├── hooks/                   # Admin session, theme & utility hooks
│   └── lib/
│       ├── supabase/            # Browser/server clients, types & cleanup
│       ├── notifications/       # Resend email templates
│       ├── validation/          # Input & phone normalization/validation
│       └── __tests__/           # Unit tests
├── scripts/                     # One-off maintenance scripts
├── next.config.ts
└── package.json
```

</details>

---

## API Reference

<details>
<summary><strong>Public &amp; Admin Endpoints</strong> (click to expand)</summary>

### Public
| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/inquiries/contact` | General contact form submission |
| `POST` | `/api/inquiries/quote` | Quote & brochure request |
| `POST` | `/api/inquiries/product` | Product page inquiry |
| `POST` | `/api/inquiries/after-sales` | After-sales & service request |
| `GET` / `POST` | `/api/inquiries/track` | Public status lookup by reference ID |
| `POST` | `/api/careers/apply` | Job application with CV upload or link |
| `POST` | `/api/testimonials/submit` | Public review submission (`pending` moderation) |

### Admin (Authenticated)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/admin/inquiries` | List and filter inquiries |
| `PATCH` | `/api/admin/inquiries/[id]` | Update inquiry status |
| `POST` | `/api/admin/inquiries/[id]/reply` | Send branded email reply & mark `Responded` |
| `DELETE` | `/api/admin/inquiries/[id]` | Delete single inquiry |
| `POST` | `/api/admin/inquiries/bulk-delete` | Bulk delete inquiries |
| `POST` | `/api/admin/cloudinary-sign` | Sign Cloudinary video upload |
| `POST` | `/api/admin/cloudinary-delete` | Delete Cloudinary video asset |
| `POST` | `/api/admin/revalidate/dealers` | Purge static dealer page caches |
| `*` | `/api/admin/users` | Admin user management (`super_admin` only) |

</details>

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run typecheck` | Run TypeScript type check (`tsc --noEmit`) |
| `npm run test` | Run unit tests |
| `npm run lint` | Run ESLint |
| `npm run check:dashes` | Verify no U+2014 characters in `src/` |

---

## Admin Roles

| Role | Permissions |
|---|---|
| `super_admin` | Full access including user management |
| `editor` | Products, categories, news, careers, team, testimonials |
| `sales` | Inquiries and dealers |
| `hr` | Careers and job applications |

---

<div align="center">

© 2027 Al Nasir Motors Pakistan. All rights reserved.

</div>
