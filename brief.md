# Connected Speech — Practice Management System Brief

Status: early planning / not yet scoped for build
Owner: Jodi Zimmerman

## 1. Purpose

Right now the website (this repo) is a marketing site only. This brief describes a separate
system Jodi wants to build eventually: a practice management tool to run day-to-day
operations — intake, scheduling, contracts, medical aid claims, and therapist pay — in one
place instead of spreadsheets/email. This is a different application from the Astro site and
will need its own backend, database, and authentication.

## 2. Who Uses It

A naming note first, because it affects the data model: everyone who actually runs sessions —
Jodi included — is a **Therapist**. A **Contractor** is specifically a Therapist engaged under
a Connected Speech Contractor Agreement, which only applies to people who *aren't* Jodi (she
can't contract with her own practice). So "Therapists" is the table that covers everyone who
appears on the schedule and earns from sessions; "Contractor" is a status some Therapists have
(a signed agreement, a commission rate, a contract end date), and Jodi doesn't.

- **Jodi** — practice owner. Full access, including finances. She also has her own Therapist
  record (see 3.2) — just with 0% commission and no Contractor Agreement, since there's no one
  for her to owe commission to.
- **Contractors** (2 initially) — Therapists engaged under the Connected Speech Contractor
  Agreement (see `/documents/contractor-agreement-template.md`), not employees. Their portal
  login is created once they sign their documents (see 3.2), giving them access to their own
  documents, calendar, and clients. They run sessions and can manage scheduling. Cannot see
  practice-wide finances (open question below: can they see their own earnings?). **They also
  only see the clients and Organisations assigned to them** (see 3.1 and 3.6) — not every
  client/school in the practice. Jodi sees everyone and everything, regardless of assignment.
- **Clients** (parents/patients) — one login per client/family. Limited to their own data.
  Logging in is optional — a client can be treated without ever using the portal.

Total internal accounts to start: 3 Therapists (Jodi + 2 contractors). Client accounts will
scale with the client list.

## 3. Core Modules

### 3.1 Client Intake & Onboarding

- The intake form matches Connected Speech's real paper/JotForm intake (Client Intake Form
  2026), not a simplified version of it: Patient Details (name, DOB, school, grade, teacher),
  Primary + Secondary Caregiver, Person Responsible for Account (a billing-responsible party
  that isn't always the same as a caregiver — e.g. a grandparent paying), Medical Aid Details,
  Referring Details (agent, reason, date), and a signed Acknowledgment agreeing to Connected
  Speech's **Conditions of Assessment & Therapy** — a client-facing terms document that doesn't
  exist yet (same category as the Code of Conduct/Contractor Agreement for staff, just for
  clients; flagging it needs writing, not writing it here).
- **Three different people can onboard a patient**, through the same intake form:
  1. **Jodi or a contractor** — the primary path today, since most clients start with a call or
     an in-person screening, not a web form. A therapist can also do a **quick add** instead of
     the full form: just the patient's name and the parent's name and email. That alone creates
     the record and emails the parent a link to finish the rest of the intake themselves —
     useful when a therapist is mid-call and doesn't have (or need) every field right then.
  2. **A parent/guardian**, registering their child — reachable from the client portal if
     they're already a logged-in parent adding another child, or as a standalone public form
     for a brand-new family who has no account yet (this is how a first account gets created at
     all, for a family staff hasn't already entered).
  3. **The patient themselves, if they're old enough** — an adult client can register without a
     parent in the loop at all.
  - Self-registration is gated on the patient's **date of birth**, captured first: the form
    computes age from it and only offers "I'm the patient, registering myself" as an option once
    that works out to 18 or older (a parent/guardian can still register an adult patient on
    their behalf — a dependent adult, for instance — the age check only gates the *self* option,
    it doesn't force it). Under 18, a parent/guardian is required to complete the form.
    - Open question: is 18 the right self-registration cutoff? South African consent-to-treatment
      rules for minors are more nuanced than a flat adult age (the Children's Act allows some
      self-consent from 12 in certain circumstances) — this needs Jodi's sign-off, and the system
      should probably treat it as a configurable setting, not a hardcoded 18.
- Creating a client record also creates that client's portal login. As soon as the record is
  created, the system emails the parent/client a **welcome email** inviting them to log in and
  set a password — unless the person filling in the form just self-registered (parent or adult
  patient), in which case they've just created the account directly and can be logged in
  immediately rather than waiting on an email. Logging in is optional either way — if nobody
  ever logs in, the client can still be scheduled and billed normally using whatever details
  were captured at intake.
- The record itself — personal/contact details, and medical aid details (scheme, membership
  number, main member, dependant code, etc.) — can be **created or edited by either the
  practice team or the parent/patient**, whichever has the information at the time. For
  example, a contractor might capture basic details during an intake call, and the parent fills
  in or corrects the medical aid details later once they've logged in. Nobody "owns" the record
  exclusively.
- **Billing delivery preference.** As part of intake (and editable later), whoever fills in the
  medical aid details also chooses how a finished claim should be handled, since not every
  family wants Connected Speech submitting on their behalf:
  - **Submit to medical aid on my behalf** (the existing default) — Connected Speech invoices
    the scheme directly, per the 1st/15th batch (3.3).
  - **Email me the invoice** — nothing is sent to the medical aid at all; the invoice is emailed
    to the parent/client instead, for them to submit to their own scheme themselves. The claim's
    status path is shorter: it goes straight from Queued to "Invoiced to client," with no
    Sent/Paid/Rejected-by-scheme tracking, since Connected Speech isn't the one submitting it.
  - **Both** — Connected Speech submits to the medical aid as usual, *and* emails the family a
    copy of the same invoice for their own records.
  - This exact preference doesn't apply to Cash clients (there's no scheme to choose a delivery
    method for), but they make a parallel choice instead: how often they want to be invoiced —
    **per session**, **weekly**, or **monthly**. Whichever is chosen, the invoice email goes out
    automatically on that cadence (per session = right after each session is marked complete;
    weekly/monthly = batched), rather than needing the manual "generate now" button in 3.3 every
    time, though that button still exists for one-off cases.
- This record is the source of truth used later to file medical aid claims (see 3.3), so
  whoever fills it in needs to be prompted for whatever fields a claim submission requires.
- Every client is **assigned to one Therapist**. A contractor can only see, schedule, and bill
  the clients assigned to them — not the whole client list. Jodi can see every client,
  regardless of assignment. This naturally extends to everything keyed off a client: a
  contractor's Schedule, Claims, and own Earnings views only ever show their assigned clients'
  sessions, not anyone else's.
  - Open question: can a client be reassigned to a different Therapist later (e.g. a contractor
    leaves), and if so, who can do that reassignment — Jodi only?

### 3.2 Therapists & Contracts

- Every Therapist has a record: personal details, commission percentage, and (for contractors)
  a contract length (start date + duration). Jodi's own Therapist record has commission fixed
  at **100%**, and no contract end date — she's the Owner, not a Contractor, so none of the
  contract/expiry mechanics below apply to her.
  - **Important for whoever builds the earnings calculation (3.4):** "commission %" means two
    different things depending on the row. For a contractor, it's the cut the *practice*
    retains (their net pay = billed × (1 − commission%)). For Jodi, 100% means *she* receives
    100% of what she bills — she's paying herself, not retaining a cut from someone else. Do
    not plug Jodi's 100% into the contractor formula (`billed × (1 − 100%)`) or she'll be
    calculated as earning nothing, which is the opposite of what's intended. Treat the Owner
    row as `net pay = total billed`, full stop.
- For each **Contractor**, Jodi creates a contract: personal details, commission percentage,
  and contract length. See `/documents/contractor-agreement-template.md` for the actual
  agreement this maps to — fields like commission %, contract length, and payment dates
  (currently fixed at the 1st and 15th of each month) should match it.
- Commission percentage is editable per contract (e.g. 20% for one therapist, 30% for another).
- The contractor agrees to the terms (percentage + length) as part of setup, alongside the
  Connected Speech Code of Conduct (`/documents/code-of-conduct.md`), which every contract
  incorporates by reference. (Jodi is also bound by the Code of Conduct, just not by a
  Contractor Agreement — see `/documents/code-of-conduct.md`.)
- The system tracks each contractor's contract expiry and notifies Jodi before it lapses, so
  renewals don't get missed.
- **Jodi can edit an existing contract at any time** — commission %, contract length/end date,
  and the contractor's own details — not only at creation or at renewal. A change (e.g. a
  commission bump) takes effect from when it's saved; it doesn't retroactively recalculate
  earnings already paid out for past months.
  - Open question: should an edit to commission % or end date require the contractor to
    re-acknowledge the change (a lightweight re-sign), or is Jodi editing it enough on its own?
    Given the Contractor Agreement is a real signed document, silently changing its terms
    without the contractor's sign-off again seems like it needs at least a notification, if not
    a re-signature — flagging rather than assuming either way.
- Once a contractor signs their Contractor Agreement and Code of Conduct, the system creates
  their user profile and sends them a **welcome email**. Logging in gives them access to their
  own portal showing: their signed documents, their calendar (schedule), and their clients.
  Signing is the trigger for account creation — there is no contractor login before the
  documents are signed. (Jodi's own account exists from the start, since she's the Owner.)

### 3.3 Scheduling / Bookings

- Schedule view always spans a rolling **14 days (2 weeks)** — not a single week, and not
  configurable to show more or less. Each session shows the client, the therapist, the
  location (online, home visit, practice premises, or onsite at a specific school), and the
  session type. Quick day-to-day navigation is expected (jumping straight to a given day), not
  just scrolling.
- The practice's normal days are Monday–Thursday, but **Friday is available too** — it's
  optional per contractor, not a day the practice is closed.
- Any Therapist (Jodi or a contractor) can create/manage bookings.
- A booking can be a single session, or **recurring weekly for a set number of weeks** (e.g.
  "every Tuesday 10am for 8 weeks") for the same client, therapist, time, and location. If a
  recurring booking is onsite at a school, any week that falls inside that school's closed term
  dates (3.6) is skipped automatically rather than booked.
- Optional: push a booking to Google Calendar when it's created.
- Therapists can reschedule their own sessions.
- Therapists can mark a session **incomplete** and must provide a reason (e.g. client no-show,
  cancellation, illness). The treating therapist is then responsible for arranging a catch-up
  session — for contractors, this is a contractual obligation (see
  `/documents/contractor-agreement-template.md`, §3.3); for Jodi, it's just how it works since
  there's no contract with herself to put it in.
- Marking a session **complete** queues it for billing — it does not email anyone immediately.
  **Twice a month (the 1st and the 15th)**, the system runs a batch job that collects all
  medical-aid sessions marked complete since the last run and generates an actual **invoice**
  per claim (not just a notification) — practice details, provider (therapist) details,
  patient/member details, the claim code, ICD-10 code, and price from that scheme's Medical Aid
  record (3.7), and a total due. A session completed just after a run waits until the next one.
  - If a client has **more than one completed session for the same scheme** in the same run,
    those sessions are **consolidated into a single invoice** with one line item per session,
    rather than mailing the scheme several separate invoices for the same client at once.
  - Where that invoice actually goes depends on the client's **billing delivery preference**
    (3.1): to the medical aid, to the client by email, or both. Only the "submit on my behalf"
    and "both" cases involve mailing the scheme at all.
- **Cash-paying clients don't wait for the 1st/15th batch.** Their invoice goes out
  automatically on whichever cadence they chose at intake (3.1) — per session, weekly, or
  monthly — or can be generated **manually** on demand any time in between (e.g. the client
  wants a receipt right away). A cash invoice goes to the client directly, not a scheme, so
  there's no "Rejected" outcome for it the way a medical aid claim has one — just generated,
  then marked paid once the client actually pays.
- Clients can see (and download) their own invoice for any session a claim was sent for, from
  their portal (3.5) — it's the same invoice that went to their medical aid (or to them
  directly, if cash), not a separate client-facing summary.
- Each claim has a visible status: **Queued** (completed, waiting for the next batch) →
  **Sent** (invoiced — either in a 1st/15th batch, or manually for cash) → **Paid** /
  **Rejected** (the medical aid's response, entered manually once it's known — medical aids
  don't give the system anything to poll automatically; cash claims only ever go to Paid, never
  Rejected). This status is visible to the client it belongs to, as well as to Jodi and the
  treating therapist.
  - **"Email me the invoice" clients skip the Sent/Paid/Rejected part of this entirely** — once
    generated, their status just goes to **Invoiced to client**, full stop. Connected Speech
    isn't the one submitting to the scheme, so there's no reply to wait for or record.
  - Open question: who is allowed to mark a claim Paid/Rejected — Jodi only, or also the
    therapist who treated that client? Assumption for now: either, since whoever hears back
    from the medical aid first should be able to record it.
- **Session notes.** The treating therapist can add a note to any session they ran (clinical
  observations, progress, anything relevant to that session).
  - **Jodi can see every note**, on every session, regardless of therapist.
  - **A therapist can only see their own notes**, on their own sessions — not another
    therapist's notes, even for a client they both happen to treat. This is on top of (not
    instead of) the existing rule that a contractor only sees their own assigned clients and
    their own schedule (3.1) — notes follow the same boundary.
  - **A client/parent can see the notes written on their own child's sessions**, alongside
    their child's schedule, from the portal (3.5).
  - Open question: should there be any distinction between a private clinical note and a note
    meant to be parent-facing (some practices keep these separate, since not every clinical
    observation is written the way you'd want a parent to read it), or is one note field,
    visible to the parent as written, genuinely the intent here? As specified, it's the latter
    — flagging only because it's a one-way door once parents are used to reading them verbatim.

### 3.4 Therapist Earnings & Payment Reconciliation

- The system calculates how much each Therapist earned in a given month, based on completed
  sessions:
  - For **contractors**: `net pay = total session fees billed − (total session fees × commission %)`
    — commission is the cut the practice retains, the rest is the contractor's pay.
  - For **Jodi**: `net pay = total session fees billed` (her commission is recorded as 100%,
    meaning she pays herself everything — see the note in 3.2). There's no reconciliation to do
    for her own sessions, since she doesn't owe herself anything.
- **Contractors can see their own monthly earnings** — total fees billed for their sessions,
  the commission percentage and amount owed to Jodi, and their resulting net pay. Practice-wide
  finances (totals across all Therapists, overall revenue) remain **Jodi-only**.
- Payment is a two-way, mutually visible confirmation, not just a calculation:
  - The contractor must mark in the system once they've **received their earnings payment**
    (paid out on the 1st/15th schedule — see the Contractor Agreement).
  - Jodi can mark once she's **received her commission money from a contractor**.
  - Each side can see the other's confirmation status, so there's a shared, visible record of
    who has and hasn't been paid.
  - Assumption to confirm with Jodi: this second direction (contractor → Jodi) most likely
    applies to **cash-paying clients**, where the contractor collects payment directly at the
    session and owes Jodi her commission cut from it — as opposed to medical-aid-billed
    sessions, where the practice collects from the medical aid and pays the contractor instead.
    If that's not the intent, this needs re-checked.

### 3.5 Client Portal

- A client's login is created automatically when their record is created (see 3.1) and
  activated via the welcome email. Logging in is entirely optional for the client.
- Once logged in, clients can:
  - Create or update their own details — the same record staff can edit (see 3.1).
  - View a history of past sessions and a list of upcoming sessions.
  - See the medical aid claim status for each session (Queued / Sent / Paid / Rejected —
    see 3.3), and view/download the actual invoice once one exists for that session.
  - Request to pause therapy.
  - Request to reschedule a session.
- Open question: do client requests (pause/reschedule) need Jodi/therapist approval before
  taking effect, or do they apply immediately? Assumption for now: they go in as a **request**
  that staff action, not an instant change, since therapists own the schedule.

### 3.6 Organisations (Schools)

- A new top-level entity, separate from clients: an **Organisation** — initially just schools
  Connected Speech partners with, but modelled generally in case other institution types (e.g.
  a clinic, an NGO) come up later.
- An Organisation record holds: name, address/site, and a primary contact person (name, role,
  email, phone) — the staff member at the school who coordinates the partnership.
- A client/patient record can optionally be linked to an Organisation — "the school this child
  attends." Not every client has one (adults, and children seen privately with no school
  partnership, won't).
- This link is for context and reporting (e.g. "all clients at [School]," or a contractor's
  onsite schedule grouped by school), not a change to how sessions are billed by default — see
  the open question below.
- Open question: when a client is linked to an Organisation, does anything about billing
  change (e.g. the school pays for group screenings rather than the parent), or is billing
  always per-client/medical aid regardless of the Organisation link? Assumption for now: the
  Organisation link is informational only, and billing stays per-client unless Jodi says
  otherwise for a specific partnership.
- Like clients, every Organisation is **assigned to one Therapist** — the contractor who runs
  that partnership. Contractors only see the schools assigned to them; Jodi sees all of them,
  including new ones not yet assigned to anyone.
- Both Jodi and each contractor can see **how many schools and how many clients they have** —
  Jodi sees practice-wide totals, a contractor sees counts scoped to just their own assignments.
  This is really a view on top of the assignment rule above, not a separate thing to build.
- Each Organisation also holds **term dates** — when the school is open vs. closed (holidays,
  mid-term breaks). These are entered manually (there's no feed to pull them from), most likely
  by Jodi. A recurring booking (3.3) at a school skips any week that falls inside one of that
  school's closed periods, rather than booking a session the school won't be open for.

### 3.7 Medical Aids

- A new top-level entity: a **Medical Aid** record represents one scheme (Discovery Health,
  Bonitas, Momentum Health, etc.) that Connected Speech is — or isn't yet — signed up to bill.
  Jodi manages these. **This whole page is Jodi-only** — a contractor doesn't get a view of it
  at all, not even read-only, since it's really billing/business configuration, not something
  a contractor needs to run their own sessions.
- For each signed-up scheme, Jodi defines a table of billing codes. Each code has: the claim
  code itself (e.g. an initial assessment code, a follow-up session code, a free-screening
  code), a description, and the price for that scheme — all editable at any time, as billing
  rates change. Its **ICD-10 diagnosis code** is picked from the shared library (3.8), not
  typed freely here, since a diagnosis code isn't actually scheme-specific — only the price and
  claim code are.
- Jodi also defines the **exact structure of the invoice** sent to this scheme — which fields
  it needs (practice number, member number, dependant code, session date, claim code, ICD-10
  code, amount, etc.) and in what format. This is what the twice-monthly batch job (3.3) uses
  to actually build each claim — it resolves the open question of what that invoice contains,
  by making it scheme-specific and defined here rather than hardcoded.
- A claim/invoice missing its ICD-10 code is a real rejection reason schemes give (see 3.3) —
  fixing it means setting the ICD-10 on that line and resubmitting, not re-entering the whole
  claim from scratch.
- **Detection:** when a parent or contractor enters a medical aid scheme at intake (3.1) that
  doesn't match an existing signed-up Medical Aid record, the system flags it clearly (e.g. "not
  signed up yet") rather than silently failing or guessing. Jodi sees this flag on the Medical
  Aids page; a contractor probably sees it too, but only as a flag on **their own client's
  record** on the Clients page — not by opening Medical Aids, which they can't — see open
  question below on exactly who sees the flag.
- Jodi can resolve a flagged scheme by marking it signed up and filling in its codes, ICD-10
  codes, prices, and invoice structure — at which point clients using that scheme can flow
  through the normal batch claim process (or be invoiced manually, if cash).
- Open questions:
  - What happens to a client's claim in the meantime, while their scheme is flagged as not
    signed up — does it just sit queued indefinitely, fall back to being treated as a cash
    client until resolved, or block with a visible warning on their record?
  - Does the contractor who added the flagged client see the "not signed up" flag themselves
    (so they can give the family a heads-up), or is that Jodi-only until she's dealt with it?

### 3.8 ICD-10 Code Library

- A curated, shared reference list of ICD-10 diagnosis codes relevant to speech-language
  pathology (language, fluency, motor speech, feeding/swallowing, neurological/stroke, complex
  communication, screening, etc.). It's maintained **once**, here — not duplicated per medical
  aid scheme — since a diagnosis is the same regardless of which scheme is billed.
- **Jodi curates it** (add, edit, remove a code). Everyone — Jodi and every contractor — can
  **see** the full list; it's a reference, not something worth hiding, since a contractor
  benefits from knowing which code fits a client's diagnosis even though they can't change the
  list itself.
- This is what populates the ICD-10 picker wherever a diagnosis code is actually attached to
  something: a scheme's billing code (3.7), and fixing a claim that a scheme rejected for a
  missing ICD-10 (3.3). Nobody free-types an ICD-10 code into a claim or a scheme's code table
  — they pick it from here, so it's always one the practice actually recognises.
- The starting list is a reasonable, commonly-used set for an SLP practice, but it's exactly
  that — a **starting point that needs Jodi (or another qualified clinician) to review for
  clinical accuracy** before any of it is relied on for real billing. Nothing here should be
  treated as verified clinical guidance just because it's in the system.

### 3.9 Acquisition Revenue-Share (Seller Payout)

- Connected Speech acquired the Sandton Primary School and Bryanston Preparatory School
  partnerships from a previous owner ("the Seller"). As part of that deal, Connected Speech
  owes the Seller **20% of all money earned from clients linked to those two Organisations**,
  for a fixed term: **1 January 2027 to 31 December 2029**. Outside that date range, nothing is
  owed — this isn't an ongoing arrangement.
- This is a new kind of record — a **Revenue-Share Agreement** — separate from a Therapist
  Contract (3.2): it isn't tied to a person doing the work, it's tied to specific **Organisations**
  (3.6), and it pays a *third party* who isn't a system user at all (not Jodi, not a
  contractor, not a client).
  - Fields: Seller name/details, percentage (20%), the Organisations it applies to (Sandton
    Primary, Bryanston Prep), start date, end date.
- Each month, the system calculates: total revenue from every client linked to Sandton Primary
  or Bryanston Prep that month, and 20% of that total as the amount owed to the Seller. This
  **shows up in Finances** (3.4's Jodi-only view) as its own line, separate from contractor
  commission — it's money leaving the practice, not money the practice retains.
- Two separate monthly outputs, not to be confused with each other:
  1. A **breakdown sent to the Seller** — total revenue and number of sessions conducted at
     those two schools that month, as proof of the number the 20% is based on. This goes to the
     Seller, who has no login — it's an email/statement, not a portal view.
  2. A **notification to Jodi** of exactly how much to pay the Seller that month, with a
     history of past months (amount, date paid, outstanding/settled) — the same shape as the
     contractor payment-reconciliation pattern in 3.4, just one-directional (Jodi owes the
     Seller; the Seller doesn't owe Jodi anything back).
- Open questions:
  - Does "money earned" mean total billed that month, or only claims actually confirmed Paid
    (3.3)? These can differ meaningfully if claims are pending. Assumption for now: based on
    confirmed-paid revenue, since "earned" implies realised income, not just invoiced — but
    this needs Jodi's confirmation since it directly affects what's owed.
  - Does cash revenue from clients at those schools count the same as medical-aid revenue?
    Assumption: yes, same 20% either way, since the deal is about the schools, not payment type.
  - Is there a real contact/email for the Seller to send the monthly breakdown to, and does she
    need to be stored anywhere as a contact record, or is this just a recipient address on a
    scheduled email?

## 4. Permissions Summary

Two whole pages are Jodi-only, not just certain actions on them: **Finances** and **Medical
Aids**. A contractor doesn't get a cut-down version of either — they don't open at all for a
contractor, with a plain "visible to Jodi only" message instead of the content. Everywhere else
in this table, "own" means scoped to that contractor's assigned clients/schools/sessions, per
the assignment rule in 3.1/3.6, not a separate permission system.

| Area                         | Jodi | Contractor | Client |
|-------------------------------|:----:|:--------:|:------:|
| Open the Finances page at all  | ✅   | ❌       | n/a     |
| Open the Medical Aids page at all | ✅ | ❌     | n/a     |
| Practice-wide finances         | ✅   | ❌       | ❌     |
| Own monthly earnings & commission owed | ✅ | ✅ (own) | n/a |
| Mark a payment as received (either direction) | ✅ | ✅ (own) | n/a |
| Create/edit contracts          | ✅   | ❌       | n/a    |
| Create/manage bookings         | ✅   | ✅       | ❌     |
| Reschedule a session           | ✅   | ✅ (own) | Request only |
| Mark session complete/incomplete | ✅ | ✅ (own) | ❌     |
| Add a note to a session        | ✅ (own) | ✅ (own) | ❌     |
| View a session's note          | ✅ (all) | ✅ (own only) | ✅ (own child) |
| View a schedule                | ✅ (all) | ✅ (own only) | ✅ (own child) |
| Generate a cash invoice manually | ✅ | ✅ (own clients) | ❌ |
| View a claim's status (Queued/Sent/Paid/Rejected) | ✅ | ✅ (own clients) | ✅ (own) |
| View/download an invoice | ✅ | ✅ (own clients) | ✅ (own) |
| Mark a claim Paid/Rejected | ✅ | ✅ (own clients, tbc) | ❌ |
| Create/edit a client's intake record | ✅ | ✅ (own clients) | ✅ (own) |
| Self-register (no existing account) | n/a | n/a | ✅ (if 18+, or a parent registering a minor) |
| Set/change billing delivery preference | ✅ | ✅ (own clients) | ✅ (own) |
| Create/edit an Organisation (school)   | ✅   | ✅ (own schools) | n/a    |
| See client/school counts (how many I have) | ✅ (all) | ✅ (own) | n/a |
| Create/edit Medical Aid records (codes, prices, invoice structure) | ✅ | ❌ | n/a |
| See a scheme flagged "not signed up" | ✅ (on the Medical Aids page) | ✅ (as a flag on their own client's record, tbc — not via the Medical Aids page, which they can't open) | n/a |
| View the ICD-10 Code Library | ✅ | ✅ | n/a |
| Add/edit/remove a code in the ICD-10 Code Library | ✅ | ❌ | n/a |
| Create/edit a Revenue-Share Agreement (seller payout) | ✅ | ❌ | n/a |
| See the monthly amount owed to the Seller, with history | ✅ | ❌ | n/a |
| View own portal (docs, calendar, clients) | n/a | ✅ (after signing) | n/a |
| Own profile/session history    | n/a  | n/a      | ✅     |

## 5. Integrations

- **Email** — the twice-monthly (1st/15th) batch medical aid claim submission, plus manual or
  automatic cash invoicing; invoices emailed directly to a client/parent when that's their
  billing delivery preference (3.1); welcome emails when a new client record is created by
  staff, or a confirmation when someone self-registers; contract-expiry reminders; the monthly
  revenue/session breakdown sent to the Seller (3.9); and other client/therapist notifications.
- **Google Calendar** — optional sync when a booking is created.

## 6. Compliance Flag (not scoped yet, just noting)

This system stores health information and medical aid details, which is sensitive personal
information under South Africa's POPIA. Before build, this needs a real look at: access
controls, data retention, and how invoices (which include ICD-10 codes — health information)
are sent securely. Flagging now so it isn't
forgotten later — not resolving it in this brief.

## 7. Open Questions

1. ~~Can contractors see their own monthly earnings~~ — resolved: yes, including the
   commission % and amount owed to Jodi. Practice-wide totals stay Jodi-only.
2. Do client pause/reschedule requests need staff approval, or apply instantly?
3. Commission direction: does the percentage represent what the *practice* keeps, or what the
   *therapist* keeps? Resolved — the Contractor Agreement confirms the practice bills and
   retains the commission %, paying the rest to the contractor.
4. ~~What does the batch email need to contain~~ — resolved by 3.7: it's defined
   per Medical Aid scheme (codes, prices, required fields), not hardcoded. Still open: does it
   need to be one email per client, or can it be grouped by scheme into one email covering
   several clients?
5. Is scheduling strictly one therapist per client, or can a client see multiple therapists?
6. ~~Who fills out the client intake form~~ — resolved: either staff or the parent can create
   or edit it, at any time.
7. Should expired contracts stay visible (for history/reporting) or get archived?
8. If a client never activates their portal login, is there anything that actually depends on
   them doing so (e.g. consent forms), or is the portal purely a convenience layered on top of
   a record staff can fully maintain without it?
9. Does Jodi's own Therapist record need a Contractor Agreement-equivalent of its own (even a
   trivial one, just so there's a signed Code of Conduct on file for her too), or is her account
   simply created without one since she's the Owner?

## 8. Explicitly Out of Scope For Now

- Online card payments (practice currently takes medical aid + cash only).
- Automatically detecting a medical aid's response — claim Paid/Rejected status is marked
  manually by a person (see 3.3), not polled from the medical aid. The system tracks the status
  someone tells it, not the real status at the scheme.
- A native mobile app (assume responsive web covers phone use).

## 9. Next Steps

- Walk through the open questions above with Jodi.
- Sketch the data model (Clients, Therapists, Contracts [only for contractor-type Therapists],
  Sessions, Claims, Organisations, Medical Aids, ICD-10 Codes).
- ~~Decide on a tech stack/hosting for this as a separate app from the marketing site~~ —
  drafted in Section 10. One real decision is still open there: which email provider.

## 10. Technical Architecture

Real build has started in a sibling repo, `connected-speech-portal/` (one directory up from
this one — this repo stays the marketing site only), targeting **portal.connectedspeech.co.za**.
This section records the stack decisions made so far, so they don't have to be re-derived.

- **Hosting:** a **Linode VM**, self-managed (not a managed platform like Vercel/Netlify).
  - **Framework output:** Astro in `server` mode with the **`@astrojs/node` adapter**
    (`mode: "standalone"`) — the platform needs real per-request auth/session checks
    (Jodi/Contractor/Client), which a static build can't do, unlike the marketing site.
  - **Process:** runs as its own Node HTTP process; needs a supervisor (systemd service or
    PM2) so it restarts on crash/reboot — not yet set up, just noting it's needed.
  - **TLS/routing:** nginx or Caddy in front, terminating TLS (Let's Encrypt) and reverse-proxying
    to the Node process. Caddy's simpler config is the likely pick, but either works.
- **Database: MongoDB**, per your steer. **Mongoose** on top of it (not the raw `mongodb`
  driver) — the data model here (Clients, Therapists, Contracts, Sessions, Claims,
  Organisations, Medical Aids, ICD-10 Codes, Revenue-Share Agreements, and the relationships
  between them) is complex enough that schema validation at the application layer is worth the
  extra dependency.
- **Auth:** session-based, rolled by hand rather than pulled in as a third-party auth library —
  password hashing with **argon2** (current best-practice default over bcrypt), a `sessions`
  collection in Mongo (session id, user id, role, expiry), checked in Astro middleware on every
  request. This is a judgment call, not a forced one: the alternative is an auth library, but
  the ones that fit Astro well are either unstable or not a natural fit (framework-specific),
  and a small, auditable session system matches a 3-person-plus-families practice better than
  pulling in something harder to reason about security-wise. Worth revisiting if auth needs
  grow (e.g. social login, 2FA) beyond what hand-rolled sessions comfortably cover.
- **Email: Resend.** Needed for welcome emails, invoices/claim batches, the Seller's monthly
  breakdown, contract-expiry reminders, and more (5). Sending this from the Linode box directly
  (raw SMTP) isn't realistic — no sender reputation, no DKIM/SPF history, high odds of landing
  in spam, especially since these emails carry health-adjacent content. Resend was picked for
  ease of setup and a workable free tier to start; the `resend` npm package is the Node client.
  Still needs: an actual Resend account signed up for, the sending domain
  (portal.connectedspeech.co.za, or a mail subdomain of it) verified, and a check that Resend's
  terms support a Data Processing Agreement, given POPIA (6).
- **Calendar sync:** Google Calendar, per 3.3 — the **`googleapis`** npm package is the standard
  Node client for it. Each Therapist connects their own Google account via OAuth (Calendar
  scope); their refresh token gets stored in Mongo, encrypted at rest, not in plaintext.
  Requires a Google Cloud project with OAuth credentials — not yet created.
- **Not yet decided:** CI/deploy mechanism (a GitHub Actions pipeline that builds and ships to
  the Linode box vs. a manual git-pull-and-restart on the server itself).

### 10.1 Build Progress

What's actually real in `connected-speech-portal/` so far (not mockup, not planned — built and
verified working end-to-end against a local MongoDB):

- **Data layer:** Mongoose models for Therapist, User (login accounts, separate from
  Therapist/Client so a record can exist before anyone's logged in), AuthSession, Client,
  Organisation, MedicalAid, Icd10Code, Booking, Claim, RevenueShareAgreement — covering the
  whole data model from Section 3, including the Owner-vs-contractor commission distinction
  (3.2) and the billing-delivery-preference fields (3.1).
- **Auth:** real login/logout, argon2 password hashing, hashed session tokens in Mongo (not
  the raw token — a stolen DB dump alone can't forge a session), middleware enforcing
  login-required and staff-vs-client area separation on every request.
- **Pages:** Dashboard (role-scoped live stats, recent activity, needs-attention — no more
  mocked numbers) and Clients (list + detail, contractors blocked from opening a client that
  isn't assigned to them even via direct URL, not just hidden from the list).
- **Email/Calendar:** `lib/email.ts` (Resend) and `lib/calendar.ts` (Google OAuth + Calendar
  API) are written and exported ready to use — they log-and-no-op until `RESEND_API_KEY` /
  `GOOGLE_CLIENT_ID`+`GOOGLE_CLIENT_SECRET` are set in `.env`, so nothing breaks before those
  accounts exist, and nothing needs to be rewritten once they do.
- **Local dev:** `docker-compose.yml` for a local MongoDB, `.env.example`, and `npm run seed`
  (creates Jodi + one test contractor account, plus matching clients/schools/medical
  aids/bookings/claims) — all verified by actually running them, not just written.
- **Branding:** the real Connected Speech logo (from the marketing site repo) via Astro's
  `<Image>`, not a text placeholder.

**Not built yet** (still mockup-only in `platform-mockup/`, or not started): Schedule
(including recurring bookings + the note-visibility rules), Therapists (incl. contract
editing), Organisations, Medical Aids, ICD-10 Codes library, Claims (incl. consolidation and
the cash-frequency/billing-preference branching), Finances, the client-facing portal under
`/my`, and the public/portal/admin intake form. Also still open: wiring real actions (mark
complete, add a note, generate an invoice) behind API routes — so far only reads are real.
