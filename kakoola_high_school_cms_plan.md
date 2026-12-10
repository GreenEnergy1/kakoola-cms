# Kakoola High School (`kakoolahighschool.ac.ug`) — Refactor & CMS Plan

## 1. Architecture Overview
- **Frontend**: Zero-framework Vanilla JS + HTML/CSS deployed on Netlify, designed for low-bandwidth / 3G–4G mobile screens first.
- **Backend & Auth**: Supabase (Postgres database, Row Level Security, and Email/Password Auth).
- **Media Storage**: Cloudflare R2 (`media.kakoolahighschool.ac.ug`) with `$0` egress fees, immutable cache headers, and client-side HTML5 `<canvas>` WebP conversion.
- **Serverless Middleware**: Netlify Functions (`/.netlify/functions/r2-presign`) to issue short-lived presigned `PUT` URLs and remove replaced/deleted R2 objects after verifying admin credentials.

---

## 2. Visual Direction & Verified School Identity (`kakoolahighschool.ac.ug`)
- **Verified School Identity & Copy**:
  - **Motto**: *"Struggle for Excellence"*
  - **Vision**: *"A God fearing school that excels"*
  - **Founded**: 2003 by Owek. Hon. Dr. J. C. Muyingo (became a Catholic-founded government-aided school in 2018).
  - **Location**: 7 km off Wobulenzi along Gulu Highway, Luweero District.
  - **Official Contacts**: `0786670911`, `0763429143`, `0745071994`, `0772362802` | `info@kakoolahighschool.ac.ug`.
- **Color System (Matched to Live Site & School Crest)**:
  - *Note*: The live WordPress site uses the school's institutional crest palette (deep royal/navy blue primary, crimson/maroon secondary accent, gold/yellow emblem highlights, and crisp white card surfaces). Before writing CSS, inspect `--e-global-color-primary` / `--e-global-color-secondary` in DevTools on `kakoolahighschool.ac.ug` and plug those exact hex values into the CSS custom properties below:
    - `--brand-primary`: `#0B2C5F` *(replace with exact primary navy/blue from live header/footer)*
    - `--brand-accent`: `#B91C1C` *(replace with exact crimson/red/gold accent from live "Apply Now" / crest buttons)*
    - `--brand-gold`: `#EAB308` *(crest highlight / secondary badge accent)*
    - `--surface-bg`: `#F8FAFC` / `#FFFFFF` (clean light surfaces with `#0F172A` high-contrast text)
  - Typography: Clean sans-serif body + strong uppercase display headings + tabular numerals (`tabular-nums`) for UGX fees and UNEB stats.
  - Fallback content baked directly into HTML so pages never render blank while network requests run.
- **`/admin` Workspace**:
  - Dark utilitarian palette (`#0F1318` background, `#171D24` / `#1E2630` surfaces) accented with the **same verified `--brand-primary` and `--brand-accent` / `--brand-gold` tokens** from the public site so both experiences feel cohesive.
  - Left sidebar (`250px` on desktop, slide-over drawer on mobile) with three primary sections:
    1. **Post to Blog**
    2. **Post Announcement**
    3. **Edit Page**
  - Quick link to view the live site (`/?fresh=1` to bypass cache) and sign out.

---

## 3. Public-to-Admin Content Map (Aligned to Live Pages)
- **Global Elements**:
  - Top Utility Bar (`0786670911, 0763429143, 0745071994`, `info@kakoolahighschool.ac.ug`, `Wobulenzi, Luweero`) + Announcement Ticker / Urgent Banner (from `announcements`, filtered to active and non-expired items).
  - Navigation structure matching the live site: **Home**, **About Us** (*About the School, Academic Center, Co-Curricular Activities*), **Our Team** (*Administrators, Teachers, Students Leadership*), **Resources** (*Events, Gallery, Blog*), **Contact Us**, plus **Apply Now** CTA.
- **Homepage (`index.html`)**:
  - Hero headline (*"Struggle for Excellence"*), subheadline, primary CTAs (*Read About Us* / *Get Enrolled*), and WebP hero image.
  - Key Highlights strip (*Experienced Teachers*, *40+ Subjects for O & A Level*, *Affordable Fees*).
  - Motto, Vision (*"A God fearing school that excels"*), Mission, and school background.
  - Upcoming School Events & Latest News/Articles feed (auto-pulled from `posts`).
- **About Us & Team (`about.html`)**:
  - School history (2003 founding by Owek. Hon. Dr. J. C. Muyingo, 2018 government-aided status under Catholic Church management), Mission, Vision, and Student Leadership / Administration highlights.
- **Academic Center & Co-Curricular (`academics.html`)**:
  - Full O-Level & A-Level subject list (40+ subjects: Sciences, Humanities, ICT, Technical Drawing, Entrepreneurship, Luganda, Kiswahili, etc.) and latest UNEB UCE/UACE performance highlights.
  - Co-curricular pillars: Academics, Sports, Art & Clubs.
- **Facilities & Gallery (`facilities.html`)**:
  - Campus facilities and event galleries with captions and R2 WebP imagery.
- **Admissions & Fees (`admissions.html` / Academic Center)**:
  - Verified Fee Structure (UGX):
    - Admission: `80,000 UGX`
    - Uniform: `420,000 UGX`
    - School Fees: `1,150,000 UGX`
  - Verified Student Requirements Checklist:
    - Pass slip or recommendation from former school
    - National ID photocopy of at least one parent
    - Ream of ruled papers (S.2 & S.3) / ream of photocopying papers (S.1 & S.5)
    - Scrubbing brush (boys) / squeezer + 750ml bottle of Jik (girls)
- **Contact Us (`contact.html`) & Blog (`blog.html`, `post.html`)**:
  - Campus directions (*7km off Wobulenzi along Gulu Highway, Luweero District*), phone numbers, email, category-filterable blog archive (`ACADEMICS`, `EDUCATION`, `General Communication`), and single-article reader.

---

## 4. Security & Role Model
- Public signups disabled in Supabase Auth; accounts are provisioned manually.
- Role check via JWT `app_metadata.role === 'admin'`, enforced both in **Supabase RLS policies** and in the **Netlify presign/cleanup function**.
- Anonymous/public visitors only read published posts, active non-expired announcements, and public page sections.

---

## 5. Caching, Media Lifecycle & Resilience
- **`localStorage` Stale-While-Revalidate (`js/page-loader.js`)**:
  - Render cached data immediately if available, refresh in the background when stale (e.g., > 5 minutes), and support `?fresh=1` for immediate post-save verification.
- **Media Cleanup**:
  - Store `cover_key` alongside `cover_url` on `posts` so replacing a cover image or deleting a post can trigger `DELETE` on the old R2 object key.
- **Network Resilience**:
  - Preserve form inputs on errors, surface clear status/error toasts, and warn before switching `/admin` views when edits are unsaved.

---

## 6. Phased Build & Planning Status
1. **Milestone 1 (Database & Auth Schema)**: `posts`, `announcements`, and `page_content` tables, `updated_at` triggers, indexes, and RLS policies.
2. **Milestone 2 (Cloudflare R2 & Netlify Presigner)**: Bucket CORS + custom media subdomain setup and `netlify/functions/r2-presign.js` (`POST` presigned URL + `DELETE` cleanup).
3. **Milestone 3 (`/admin` Workspace)**: Single-page UI (`admin/index.html`, `admin.css`, `admin.js`) with WebP `<canvas>` conversion and CRUD for Blog, Announcements, and Page sections.
4. **Milestone 4 (Public Site Hydration)**: `js/page-loader.js` with `data-cms` attributes and `localStorage` caching.

---

## 7. Open Planning Topics to Refine Next
- Confirm exact hex codes from DevTools (`--e-global-color-*`) on `kakoolahighschool.ac.ug` to lock in `--brand-primary` and `--brand-accent`.
- Edge cases in **Edit Page** (managing dynamic lists like gallery photos, upcoming events, or student leadership tables vs. fixed section fields).
- **Blog archive & single-post routing** (`blog.html` category filtering and `post.html?slug=...`).
- **Deployment & environment setup** (`netlify.toml` headers/redirects, local dev workflow, and initial content seeding from the current site).