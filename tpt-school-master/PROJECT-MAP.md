# Project File Map

This guide maps the maintained files in this repository and explains where to
look when changing a feature. It describes source/configuration files, not
every installed dependency or generated/runtime artifact.

## How to navigate the code

- `src/app/**/page.tsx` defines a URL page. Most pages are server-rendered and
  load data from Prisma.
- `src/app/**/actions.ts` contains server actions for mutations and form
  submissions. Actions are usually scoped to the feature directory beside
  them.
- `*-form.tsx`, `*-client.tsx`, `*-list.tsx`, `*-grid.tsx`, and similar files
  are interactive UI for a page.
- `src/app/api/**/route.ts` implements an HTTP API endpoint or file export.
- `src/lib/` contains shared services and helpers used across routes.
- `src/components/` contains reusable UI shared by multiple features.
- `prisma/schema.prisma` defines the database models; `prisma/migrations/`
  contains schema-change history.
- `(dashboard)` is a Next.js route group; the parentheses are not part of the
  URL. Its layout protects and frames the authenticated school-management
  pages.
- `[id]`, `[studentId]`, and similar folder names are dynamic URL segments.

## Root files

| File | Purpose |
|---|---|
| `README.md` | Project overview and setup/deployment notes. Some framework/auth descriptions may not reflect the current implementation; use the source files below as the authority. |
| `AGENTS.md`, `CLAUDE.md` | Repository-specific guidance for coding agents and the project architecture/conventions. |
| `TODO.md`, `TODO copy.md` | Project task and working-note lists. |
| `package.json`, `package-lock.json` | Dependencies, npm scripts, and locked dependency versions. |
| `tsconfig.json`, `tsconfig.tsbuildinfo` | TypeScript configuration and generated incremental-build state. |
| `next.config.ts` | Next.js build options and PWA configuration. |
| `next-env.d.ts` | Next.js-generated TypeScript declarations. |
| `postcss.config.mjs`, `eslint.config.mjs` | CSS processing and lint configuration. |
| `components.json` | shadcn component generator configuration. |
| `prisma.config.ts` | Prisma CLI schema, migration, and database URL configuration. |
| `playwright.config.ts` | Playwright end-to-end test configuration. |
| `Dockerfile`, `.dockerignore`, `docker-entrypoint.sh` | Container build, build-context exclusions, and startup behavior. |
| `deploy.sh` | Linux server deployment helper. |
| `START-WISE.ps1` | Windows PowerShell startup helper. |
| `LICENSE` | Project license. |
| `terminal-commands.txt` | Saved terminal command notes. |
| `create-demo-parent.cjs` | Helper for setting up a demo parent account. |
| `reset-admin-password.cjs`, `reset-sarah-password.cjs`, `reset-test-passwords.cjs`, `reset-test-passwords.ts`, `set-demo-passwords.cjs` | Local account/password maintenance utilities; inspect before running because they can modify account data. |
| `.gitignore` | Files excluded from Git. |

## Application shell and authentication

| File | Purpose |
|---|---|
| `src/app/layout.tsx` | Root HTML layout, global metadata/fonts, and toast notifications. |
| `src/app/globals.css` | Global styles and Tailwind theme/style setup. |
| `src/app/page.tsx` | Root URL entry point; forwards users into the application. |
| `src/proxy.ts` | Request-level route gate: allows public auth/setup routes, redirects `/` and checks for a session cookie on other paths. |
| `src/app/(dashboard)/layout.tsx` | Authenticated application shell; requires a session and completed school setup, then renders navigation and the page. |
| `src/components/nav/sidebar.tsx` | Role-specific navigation links and active-route styling. |
| `src/components/nav/header.tsx` | Top bar, mobile navigation drawer, user menu, and sign-out control. |
| `src/app/(dashboard)/actions.ts` | Shared dashboard actions, including sign-out. |
| `src/app/login/page.tsx`, `src/app/login/login-form.tsx`, `src/app/login/actions.ts` | Login screen, interactive form, and sign-in submission. |
| `src/app/forgot-password/page.tsx`, `src/app/forgot-password/actions.ts` | Password-reset request screen and its server action. |
| `src/app/reset-password/page.tsx` | Password-reset page. |
| `src/app/setup/page.tsx`, `src/app/setup/setup-wizard.tsx`, `src/app/setup/actions.ts` | First-run school configuration screen, wizard UI, and setup mutations. |
| `src/app/unauthorized/page.tsx` | Access-denied screen. |

Authentication/session implementation is in `src/lib/auth.ts`; the
request-level cookie check is in `src/proxy.ts`. Role-aware data authorization
also belongs in the relevant server page/action, not only in the navigation.

## Dashboard features 

In the descriptions below, each feature's `actions.ts` is its server-side
mutation/data-operation module. `page.tsx` files are the corresponding route
screens; forms, clients, and panels provide the feature-specific interactive
UI.

### Home and workload

| File | Purpose |
|---|---|
| `src/app/(dashboard)/dashboard/page.tsx` | Main dashboard landing page and summary data. |
| `src/app/(dashboard)/dashboard/page.tsx.backup` | Saved backup copy of the dashboard page; not an active route. |
| `src/app/(dashboard)/workload/page.tsx` | Staff workload overview. |

### Students

| File | Purpose |
|---|---|
| `src/app/(dashboard)/students/page.tsx` | Student list/search view. |
| `src/app/(dashboard)/students/actions.ts` | Student create/update/archive and related list operations. |
| `src/app/(dashboard)/students/student-form.tsx` | Student create/edit form UI. |
| `src/app/(dashboard)/students/new/page.tsx` | New-student route. |
| `src/app/(dashboard)/students/[id]/page.tsx` | Student profile/details route. |
| `src/app/(dashboard)/students/[id]/edit/page.tsx` | Student edit route. |
| `src/app/(dashboard)/students/[id]/guardian-actions.ts` | Student guardian/parent relationship mutations. |
| `src/app/(dashboard)/students/[id]/guardian-panel.tsx` | Guardian information and controls on a student profile. |
| `src/app/(dashboard)/students/[id]/note-actions.ts` | Student-note mutations. |
| `src/app/(dashboard)/students/[id]/student-notes.tsx` | Student notes UI. |
| `src/app/(dashboard)/students/[id]/student-timetable.tsx` | Timetable display for an individual student. |
| `src/app/(dashboard)/students/[id]/transfer-in-panel.tsx` | Student transfer-in information and controls. |
| `src/app/(dashboard)/students/import/page.tsx` | Student import route. |
| `src/app/(dashboard)/students/import/actions.ts` | Student import server operations. |
| `src/app/(dashboard)/students/import/student-import-client.tsx` | Interactive student import workflow. |

### Staff

| File | Purpose |
|---|---|
| `src/app/(dashboard)/staff/page.tsx` | Staff directory/list. |
| `src/app/(dashboard)/staff/actions.ts` | Staff create/update and directory operations. |
| `src/app/(dashboard)/staff/actions.backup.ts.txt` | Inactive text backup of staff actions. |
| `src/app/(dashboard)/staff/staff-form.tsx` | Staff create/edit form UI. |
| `src/app/(dashboard)/staff/new/page.tsx` | New-staff route. |
| `src/app/(dashboard)/staff/[id]/page.tsx` | Staff profile route. |
| `src/app/(dashboard)/staff/[id]/actions.ts` | Staff-profile-specific mutations. |
| `src/app/(dashboard)/staff/[id]/edit/page.tsx` | Staff edit route. |
| `src/app/(dashboard)/staff/[id]/allow-replies-toggle.tsx` | UI control for whether the staff member can receive/reply to messages. |
| `src/app/(dashboard)/staff/[id]/leave-actions.tsx` | Leave request decision/management actions. |
| `src/app/(dashboard)/staff/[id]/leave-request-form.tsx` | Staff leave request form UI. |
| `src/app/(dashboard)/staff/import/page.tsx` | Staff import route. |
| `src/app/(dashboard)/staff/import/actions.ts` | Staff import server operations. |
| `src/app/(dashboard)/staff/import/staff-import-client.tsx` | Interactive staff import workflow. |

### Classes, assignments, and timetable

| File | Purpose |
|---|---|
| `src/app/(dashboard)/classes/page.tsx` | Class directory/list. |
| `src/app/(dashboard)/classes/actions.ts` | Class and class-membership server operations. |
| `src/app/(dashboard)/classes/class-form.tsx` | Class create/edit form UI. |
| `src/app/(dashboard)/classes/new/page.tsx` | New-class route. |
| `src/app/(dashboard)/classes/[id]/page.tsx` | Class detail route. |
| `src/app/(dashboard)/assignments/page.tsx` | Assignment list route. |
| `src/app/(dashboard)/assignments/actions.ts` | Assignment server operations. |
| `src/app/(dashboard)/assignments/assignment-list.tsx` | Interactive assignment list UI. |
| `src/app/(dashboard)/timetable/page.tsx` | Timetable overview route. |
| `src/app/(dashboard)/timetable/actions.ts` | Timetable slot and schedule server operations. |
| `src/app/(dashboard)/timetable/timetable-grid.tsx` | Timetable grid UI. |
| `src/app/(dashboard)/timetable/schedule-generator.tsx` | Schedule-generation controls/UI. |
| `src/app/(dashboard)/timetable/generator-algorithm.ts` | Timetable generation algorithm. |
| `src/app/(dashboard)/timetable/bulk-wizard.tsx` | Bulk timetable setup wizard. |

### Attendance

| File | Purpose |
|---|---|
| `src/app/(dashboard)/attendance/page.tsx` | Attendance overview and entry point. |
| `src/app/(dashboard)/attendance/actions.ts` | Attendance marking and related server operations. |
| `src/app/(dashboard)/attendance/report/page.tsx` | Attendance report route. |
| `src/app/(dashboard)/attendance/roll/[classId]/page.tsx` | Class-specific roll-marking page. |
| `src/app/(dashboard)/attendance/roll/[classId]/roll-form.tsx` | Interactive attendance roll form. |
| `src/app/(dashboard)/attendance/roll/[classId]/code-panel.tsx` | Attendance-code entry/control panel. |
| `src/app/(dashboard)/portal/attendance/page.tsx` | Parent/student attendance portal page. |
| `src/app/(dashboard)/portal/attendance/actions.ts` | Portal attendance server operations. |
| `src/app/(dashboard)/portal/attendance/attendance-code-form.tsx` | Parent/student attendance-code submission form. |
| `src/lib/attendance-queue.ts` | Browser IndexedDB queue for attendance entries made while offline. |

### Grades and report cards

| File | Purpose |
|---|---|
| `src/app/(dashboard)/grades/page.tsx` | Gradebook list route. |
| `src/app/(dashboard)/grades/actions.ts` | Gradebook and grade-entry server operations. |
| `src/app/(dashboard)/grades/gradebook-form.tsx` | Gradebook create/edit form UI. |
| `src/app/(dashboard)/grades/new/page.tsx` | New-gradebook route. |
| `src/app/(dashboard)/grades/[id]/page.tsx` | Individual gradebook route. |
| `src/app/(dashboard)/grades/[id]/grade-entry.tsx` | Interactive grade-entry UI. |
| `src/app/(dashboard)/reports/grades/page.tsx` | Grade reporting screen. |
| `src/app/(dashboard)/reports/report-cards/page.tsx` | Report-card overview/management route. |
| `src/app/(dashboard)/reports/report-cards/actions.ts` | Report-card generation/publishing server operations. |
| `src/app/(dashboard)/reports/report-cards/publish-report-cards.tsx` | Report-card publishing controls. |
| `src/app/(dashboard)/reports/report-cards/[studentId]/page.tsx` | Individual student's report-card route. |
| `src/app/(dashboard)/reports/report-cards/[studentId]/report-card-editor.tsx` | Report-card editing UI. |
| `src/lib/ai.ts` | AI provider integration for generating/testing report-card comments. |
| `src/app/api/report-card/[studentId]/route.ts` | Report-card API endpoint. |
| `src/app/api/report-card/[studentId]/pdf-document.tsx` | PDF document layout used by report-card export. |

### Behaviour and student exits

| File | Purpose |
|---|---|
| `src/app/(dashboard)/behaviour/page.tsx` | Behaviour incident overview/list. |
| `src/app/(dashboard)/behaviour/actions.ts` | Behaviour, suspension, exit, and truancy-related server operations. |
| `src/app/(dashboard)/behaviour/incident-form.tsx` | Behaviour incident form UI. |
| `src/app/(dashboard)/behaviour/new/page.tsx` | New incident route. |
| `src/app/(dashboard)/behaviour/[id]/page.tsx` | Incident detail route. |
| `src/app/(dashboard)/behaviour/[id]/incident-detail-client.tsx` | Interactive incident detail controls. |
| `src/app/(dashboard)/behaviour/exit/page.tsx` | Student exit/withdrawal route. |
| `src/app/(dashboard)/behaviour/exit-form.tsx` | Student exit form UI. |

### Finance

| File | Purpose |
|---|---|
| `src/app/(dashboard)/finance/page.tsx` | Finance/invoice overview. |
| `src/app/(dashboard)/finance/actions.ts` | Fee, invoice, payment, and reminder server operations. |
| `src/app/(dashboard)/finance/invoice-form.tsx` | Invoice creation/editing form UI. |
| `src/app/(dashboard)/finance/invoices/new/page.tsx` | New-invoice route. |
| `src/app/(dashboard)/finance/invoices/[id]/page.tsx` | Invoice detail route. |
| `src/app/(dashboard)/finance/invoices/[id]/invoice-detail-client.tsx` | Interactive invoice detail/payment controls. |
| `src/app/(dashboard)/finance/fee-types/page.tsx` | Fee-type listing/management route. |
| `src/app/(dashboard)/finance/fee-types/fee-type-form.tsx` | Fee-type form UI. |
| `src/app/(dashboard)/finance/fee-reminder-button.tsx` | UI control for sending fee reminders. |
| `src/app/api/cron/fee-reminders/route.ts` | HTTP endpoint for scheduled fee reminders. |

### Communication and calendar

| File | Purpose |
|---|---|
| `src/app/(dashboard)/communication/page.tsx` | Communication landing/overview. |
| `src/app/(dashboard)/communication/actions.ts` | Notice and message server operations. |
| `src/app/(dashboard)/communication/compose-form.tsx` | Shared compose form UI. |
| `src/app/(dashboard)/communication/messages/page.tsx` | Message inbox/list route. |
| `src/app/(dashboard)/communication/messages/compose/page.tsx` | Compose-message route. |
| `src/app/(dashboard)/communication/messages/[id]/page.tsx` | Message detail route. |
| `src/app/(dashboard)/communication/messages/[id]/reply-form.tsx` | Message reply form UI. |
| `src/app/(dashboard)/communication/notice-form.tsx` | Notice create/edit form UI. |
| `src/app/(dashboard)/communication/notices/new/page.tsx` | New-notice route. |
| `src/app/(dashboard)/communication/notices/[id]/page.tsx` | Notice detail route. |
| `src/app/(dashboard)/communication/notices/[id]/notice-read-tracker.tsx` | Notice read/acknowledgement status UI. |
| `src/app/(dashboard)/portal/messages/page.tsx` | Parent/student portal messages. |
| `src/app/(dashboard)/portal/notices/page.tsx` | Parent/student portal notices. |
| `src/app/(dashboard)/calendar/page.tsx` | School calendar route. |
| `src/app/(dashboard)/calendar/actions.ts` | Calendar event server operations. |
| `src/app/(dashboard)/calendar/calendar-view.tsx` | Calendar display and interactions. |

### Parent/student portal and enrolment

| File | Purpose |
|---|---|
| `src/app/(dashboard)/portal/page.tsx` | Parent/student portal landing page. |
| `src/app/(dashboard)/portal/enroll/page.tsx` | Class enrolment-request route. |
| `src/app/(dashboard)/portal/enroll/actions.ts` | Enrolment-request server operations. |
| `src/app/(dashboard)/portal/enroll/enroll-class-list.tsx` | Classes and enrolment choices UI. |
| `src/app/(dashboard)/enrollment-requests/page.tsx` | Staff/admin enrolment request review route. |
| `src/app/(dashboard)/enrollment-requests/enrolment-requests-list.tsx` | Enrolment request review UI. |

### Reports, exports, and settings

| File | Purpose |
|---|---|
| `src/app/(dashboard)/reports/page.tsx` | Reports landing page. |
| `src/app/(dashboard)/reports/attendance/page.tsx` | Attendance reporting screen. |
| `src/app/(dashboard)/reports/parent-engagement/page.tsx` | Parent-engagement reporting screen. |
| `src/app/(dashboard)/reports/sis-export/page.tsx` | Student information system export screen. |
| `src/app/(dashboard)/reports/sis-export/sis-download-buttons.tsx` | Download controls for SIS exports. |
| `src/app/(dashboard)/settings/page.tsx` | School settings screen. |
| `src/app/(dashboard)/settings/actions.ts` | Settings and configuration server operations. |
| `src/app/(dashboard)/settings/settings-form.tsx` | General school settings form. |
| `src/app/(dashboard)/settings/academic-year-form.tsx` | Academic-year/term form UI. |
| `src/app/(dashboard)/settings/rooms-form.tsx` | Room management form UI. |
| `src/app/(dashboard)/settings/smtp-form.tsx` | SMTP mail configuration form. |
| `src/app/(dashboard)/settings/email-provider-form.tsx` | Email-provider configuration form. |
| `src/app/(dashboard)/settings/messaging-form.tsx` | Messaging configuration form. |
| `src/app/(dashboard)/settings/ai-form.tsx` | AI provider/model configuration form. |
| `src/app/(dashboard)/settings/audit-log.tsx` | Audit log display UI. |

## HTTP API routes

| File | Purpose |
|---|---|
| `src/app/api/health/route.ts` | Health-check endpoint. |
| `src/app/api/sync-attendance/route.ts` | Synchronizes queued attendance entries with the server. |
| `src/app/api/sync-attendance/route.backup.txt` | Inactive text backup of the attendance sync route. |
| `src/app/api/export/gradebook/[id]/route.ts` | Exports a gradebook. |
| `src/app/api/export/grades-report/[classId]/route.ts` | Exports a class grades report. |
| `src/app/api/export/student/[studentId]/route.ts` | Exports an individual student's data. |
| `src/app/api/export/sis/students/route.ts` | Exports students in the universal SIS format. |
| `src/app/api/export/sis/attendance/route.ts` | Exports attendance records in the universal SIS format. |
| `src/app/api/export/sis/nz-moe/route.ts` | New Zealand Ministry of Education-format export. |
| `src/app/api/export/sis/uk-sims/route.ts` | UK SIMS-format export. |
| `src/app/api/export/sis/au-synergetic/route.ts` | Australian Synergetic-format export. |
| `src/app/api/export/sis/ca-powerschool/route.ts` | Canadian PowerSchool-format export. |
| `src/app/api/export/sis/ed-fi/route.ts` | Ed-Fi-format export. |

## Shared libraries

| File | Purpose |
|---|---|
| `src/lib/auth.ts` | Password hashing, database-backed sessions, cookies, sign-in/out, and session/role requirements. |
| `src/lib/db.ts` | Prisma client singleton configured with the SQLite driver adapter. |
| `src/lib/crypto.ts` | Encrypts/decrypts application secrets stored in the database. |
| `src/lib/rate-limit.ts` | Checks and records failed login attempts to throttle login abuse. |
| `src/lib/audit.ts` | Writes audit-log records for application actions. |
| `src/lib/email.ts` | Sends email and builds templates for welcome, invoice, truancy, behaviour, report-card, fee-reminder, and leave messages. |
| `src/lib/ai.ts` | Calls configured AI services for report-card comment generation and connection tests. |
| `src/lib/sis-export.ts` | Shared CSV generation and student/attendance row mapping for universal and regional SIS formats. |
| `src/lib/timetable-conflicts.ts` | Detects teacher and room double-booking conflicts. |
| `src/lib/attendance-queue.ts` | Client-side IndexedDB helpers for offline attendance queue operations. |
| `src/lib/utils.ts` | Shared Tailwind class-name merge helper (`cn`). |

## Reusable components and styles

| File/group | Purpose |
|---|---|
| `src/components/csv-import-table.tsx` | Shared CSV import preview/table component used by import workflows. |
| `src/components/ui/avatar.tsx` | Reusable avatar primitive. |
| `src/components/ui/badge.tsx` | Reusable badge primitive. |
| `src/components/ui/button.tsx` | Reusable button primitive and variants. |
| `src/components/ui/card.tsx` | Reusable card primitives. |
| `src/components/ui/combobox.tsx` | Searchable selection control. |
| `src/components/ui/dialog.tsx` | Dialog primitive. |
| `src/components/ui/dropdown-menu.tsx` | Dropdown menu primitive. |
| `src/components/ui/input.tsx` | Text input primitive. |
| `src/components/ui/label.tsx` | Form label primitive. |
| `src/components/ui/select.tsx` | Selection control primitive. |
| `src/components/ui/separator.tsx` | Separator primitive. |
| `src/components/ui/sheet.tsx` | Slide-over panel primitive. |
| `src/components/ui/sonner.tsx` | Toast notification component. |
| `src/components/ui/table.tsx` | Table primitives. |
| `src/components/ui/tabs.tsx` | Tabs primitive. |
| `src/components/ui/textarea.tsx` | Multiline text input primitive. |

## Database and seed data

| File/group | Purpose |
|---|---|
| `prisma/schema.prisma` | Database models, fields, relations, and indexes. Models cover users/sessions, school settings/years/terms, staff/students/parents, classes/timetable, attendance/grades/report cards, communication, finance, behaviour, events, and audit/login records. |
| `prisma/seed.ts` | Creates or populates development/demo database records. |
| `prisma.config.ts` | Prisma CLI configuration, including `DATABASE_URL`. |
| `prisma/migrations/migration_lock.toml` | Prisma migration-provider lock. |
| `prisma/migrations/20260521211331_init/migration.sql` | Initial database schema. |
| `prisma/migrations/20260521220502_add_behaviour_exit_truancy/migration.sql` | Adds behaviour, student exit, and truancy structures. |
| `prisma/migrations/20260521221349_add_transfer_in/migration.sql` | Adds student transfer-in support. |
| `prisma/migrations/20260522034855_add_events_audit_ratelimit_integrations/migration.sql` | Adds events, audit, login rate-limit, and integration-related structures. |
| `prisma/migrations/20260524231005_add_notes_waitlist_enrolment_requests/migration.sql` | Adds student notes, waitlist, and enrolment request support. |
| `prisma/migrations/20260524233307_add_gradebook_document_url/migration.sql` | Adds a document URL to gradebooks. |
| `prisma/migrations/20260524235758_add_grade_submission_url/migration.sql` | Adds a submission URL to grades. |
| `prisma/migrations/20260525022716_add_timetable_requirement/migration.sql` | Adds timetable requirements. |
| `prisma/migrations/20260525025231_add_fee_reminder_timestamp/migration.sql` | Adds fee reminder tracking. |
| `prisma/migrations/20260525025427_add_notice_reads_and_last_login/migration.sql` | Adds notice-read tracking and last-login tracking. |
| `prisma/migrations/20260525035010_add_features_3_6_8/migration.sql` | Adds the schema changes grouped under features 3, 6, and 8. |

## End-to-end tests

| File | Coverage |
|---|---|
| `playwright.config.ts` | Test runner/browser and app-server configuration. |
| `tests/e2e/helpers.ts` | Shared setup, login, and test helpers. |
| `tests/e2e/01-setup-and-login.spec.ts` | First-run setup and login. |
| `tests/e2e/02-students.spec.ts` | Student workflows. |
| `tests/e2e/03-staff.spec.ts` | Staff workflows. |
| `tests/e2e/04-classes-timetable.spec.ts` | Classes and timetable workflows. |
| `tests/e2e/05-attendance.spec.ts` | Attendance workflows. |
| `tests/e2e/06-grades.spec.ts` | Grades workflows. |
| `tests/e2e/07-behaviour.spec.ts` | Behaviour workflows. |
| `tests/e2e/08-finance.spec.ts` | Finance workflows. |
| `tests/e2e/09-communication.spec.ts` | Notices and messaging workflows. |
| `tests/e2e/10-reports-and-settings.spec.ts` | Reports and settings workflows. |

## Desktop wrapper and public assets

| File/group | Purpose |
|---|---|
| `electron/main.js` | Electron main process and desktop window lifecycle. |
| `electron/preload.js` | Narrow bridge between the Electron window and native APIs. |
| `electron/package.json` | Electron-specific package metadata/scripts. |
| `electron/build-resources/README.md` | Notes for desktop build resources. |
| `public/manifest.json` | PWA metadata. |
| `public/icons/icon-192.png`, `public/icons/icon-512.png` | PWA icons. |
| `public/wise-logo.jpg` | Application logo used by the dashboard shell. |
| `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg` | Static SVG assets, including framework starter assets. |
| `src/app/icon.png`, `src/app/favicon.backup.ico` | App icon and saved favicon backup. |

## Not mapped as editable application code

- `node_modules/` contains installed third-party packages.
- `.next/` contains Next.js build/development output.
- `src/generated/prisma/` contains generated Prisma client code; regenerate it
  from the schema rather than editing it by hand.
- Local `.env` files, private credential files, SQLite databases/backups, and
  local tool settings are intentionally not described here because they can
  contain secrets or personal data.
