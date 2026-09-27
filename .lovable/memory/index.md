# Project Memory

## Core
Arabic RTL fully supported (Cairo font). Industrial utilitarian style (Deep Navy / Amber, high contrast, mobile-first).
Supabase for DB, Realtime, Auth. No local storage. Use unique channel names for Realtime to prevent collisions.
Auth: no login page — app opens directly as shared "QC Team" (view/entry only). Only the admin panel needs login (eslam.kamel@elabdfoods.com) via the الأدمن button.
Password reset: user submits request via Login → row in password_reset_requests + edge function `notify-password-reset` emails eslam.kamel@elabdfoods.com (Resend if configured). Developer resolves from UserManagement.

## Memories
- [Quality Tracking](mem://features/quality-tracking) — 12 numeric readings with individual timestamps, auto-calculating min/max/avg/out-of-range
- [Product Specifications](mem://features/product-specifications) — Dynamic production stages (dough, baking, finish) per product with min/max weight ranges
- [Draft Management](mem://features/draft-management) — Multi-draft, cross-shift sharing, auto-save, and 1-hour idle alerts
- [Submission Logic](mem://features/submission-logic) — Read-only lock upon 12th reading completion, Admin unlock
- [Dashboard Analytics](mem://features/dashboard-analytics) — Dashboard KPIs, drill-down to reports, weight vs time charts, and error heatmaps
- [Reports & Exports](mem://features/reports) — Date/product filters, Excel/PDF export, saved reports, and daily 8 AM emails
- [Quality Reports Archive](mem://features/quality-reports-archive) — Public read access, tracks creator, expandable 12-reading view
- [RBAC & Auth System](mem://auth/rbac-system) — Admin/Supervisor/Engineer roles, Dev account protection, auth resilience
- [Rapid Data Entry](mem://ux/rapid-data-entry) — Mobile-first rapid entry, numeric pad, auto-focus, search bars
