# Wedds — Business Requirements Document

| | |
|---|---|
| **Status** | Draft v0.1, written one actor at a time |
| **Date** | 13 Dec 2026 |
| **Scope** | Pledge (ahadi) and contribution tracking for Tanzanian family events |
| **Currency** | TZS, whole shillings only |

**Progress:** §1–§5 drafted · §6.1 Event Owner drafted · §6.2–§6.6 to come

---

## 1. Problem statement

In Tanzania, a wedding, send-off or kitchen party is funded by family and friends who **pledge** an amount at committee meetings and pay it in instalments over weeks, mostly by mobile money. Committees track this today in notebooks, Excel and WhatsApp groups. The result: nobody knows the true balance, the same M-Pesa payment gets counted twice or not at all, contributors are chased without knowing what they still owe, and invitation cards go to people who have not paid.

Wedds gives the committee one shared, always-correct ledger of **who pledged what, who paid, who still owes, and who on the committee follows up with them**, plus ready-to-send Kiswahili thank-yous and reminders.

## 2. Goals

| # | Goal | How we know |
|---|---|---|
| G1 | The committee always knows the real balance | Totals on the dashboard match the sum of recorded payments with zero manual reconciliation |
| G2 | No payment is lost or double-counted | Zero duplicate mobile-money references per event; every payment has a sequential receipt |
| G3 | Collect more of what was pledged | Collected ÷ pledged at event date is higher than the committee's previous notebook-tracked event |
| G4 | Following up costs seconds, not minutes | A reminder or thank-you is sent in ≤ 2 taps from the contributor's row |
| G5 | Cards go only to people who paid | Every card marked issued belongs to a fully-paid (or committee-approved) contributor |

## 3. Non-goals (v1)

| Non-goal | Why |
|---|---|
| Collecting money inside the app (M-Pesa STK push, payment links) | Needs a licensed aggregator and reconciliation; v1 records money received elsewhere |
| Sending SMS/WhatsApp automatically from a server | Costs money and needs sender IDs; v1 opens the user's own WhatsApp/SMS with text ready |
| Event budgeting and vendor payments (spending side) | A separate problem; v1 is income only |
| Guest list, seating, RSVP | Out of scope; Wedds only tracks *cards issued* |
| Multi-currency inside one event | All TZS events; the `currency` field exists for later |

## 4. Actors

| # | Actor | Signs in? | Who they are |
|---|---|---|---|
| A1 | **Event Owner** | Yes | Creates the event — usually the couple, a parent, or the committee chair. One per event; has every permission |
| A2 | **Admin** | Yes | Committee secretary or co-chair. Runs the event day to day |
| A3 | **Treasurer** | Yes | Receives and records money, issues receipts and cards |
| A4 | **Committee Member** | Yes | Brings in contributors and follows up with "their" people |
| A5 | **Contributor** | No | Relative, colleague or friend who pledges and pays. Only receives messages and receipts |
| A6 | **Visitor** | No | Someone who has not signed up yet |

A user can be on several events' committees with a **different role on each** (owner of their own wedding, treasurer on a friend's send-off). Roles are per event, not per account.

### 4.1 Permission matrix (as built: [lib/roles.ts](../lib/roles.ts))

| Capability | Owner | Admin | Treasurer | Member |
|---|:-:|:-:|:-:|:-:|
| See dashboard, contributors, payments | ✅ | ✅ | ✅ | ✅ |
| Add contributor (with first pledge) | ✅ | ✅ | ✅ | ✅ |
| Record payment / issue receipt | ✅ | ✅ | ✅ | ❌ |
| Mark invitation card issued | ✅ | ✅ | ✅ | ❌ |
| Edit event details | ✅ | ✅ | ❌ | ❌ |
| Invite / remove committee, change roles | *not built* | *not built* | ❌ | ❌ |
| Delete event, transfer ownership | *not built* | ❌ | ❌ | ❌ |

## 5. Business rules (apply to every actor)

| ID | Rule |
|---|---|
| BR-01 | **Balances are computed, never stored.** Pledged = sum of pledges; Paid = sum of payments; Balance = max(0, Pledged − Paid), so an overpayment never shows as negative debt. |
| BR-02 | **Status:** *Paid* when Paid > 0 and Paid ≥ Pledged (this includes someone who gave without pledging); *Partial* when 0 < Paid < Pledged; *Not paid* when Paid = 0. |
| BR-03 | A contributor may have **several pledges** ("adding 100,000 more"); they add up. |
| BR-04 | Amounts are whole shillings, > 0, ≤ 2,000,000,000. |
| BR-05 | **Receipt numbers** are sequential per event (RCPT-0001, 0002…) with no gaps or repeats, even when two treasurers save at the same moment. |
| BR-06 | A mobile-money or bank **reference can be recorded only once per event and method**. Cash has no reference. |
| BR-07 | A contributor with any recorded payment **cannot be deleted**. |
| BR-08 | Phone numbers are stored in international form (+255…). Local input like `0754 123 456` is accepted; Tanzanian numbers must be mobile (+255 6x/7x). |
| BR-09 | **Side** (bride's / groom's) is required for weddings and engagements and absent for every other event type. |
| BR-10 | Every action checks the user's role **on the server**; hiding a button is never the only protection. |
| BR-11 | Data from one event (or workspace) is never visible from another, even with a guessed id. |
| BR-12 | Contributor messages are in **Kiswahili** and name the event as people say it ("Harusi ya Neema & Baraka"). |

---

## 6. Requirements by actor

Priority: **P0** must ship · **P1** fast follow · **P2** future, design for it.
Status: **Built** · **Partial** · **Not built** (as of 13 Dec 2026).

### 6.1 Event Owner (A1)

The owner starts everything: they sign up, create the event, set the target and payment instructions, and bring in the committee.

#### User stories

1. As an event owner, I want to sign up with my phone number and create my first event in one step, so that I can start recording pledges the same evening as the committee meeting.
2. As an event owner, I want to set the fundraising target and how people should pay, so that the dashboard shows progress and every reminder tells people where to send money.
3. As an event owner, I want to invite my committee by phone number and give each person a role, so that the treasurer can record money and members can add their people without seeing more than they need.
4. As an event owner running more than one event (a wedding and the send-off before it), I want to switch between them, so that their contributors and money never mix.
5. As an event owner, I want to see at a glance how much is pledged, collected and outstanding, and who owes the most, so that I know where the committee should focus this week.

#### Requirements

| ID | Requirement | Pri | Status |
|---|---|---|---|
| OWN-01 | **Sign up** with name, phone number, password, and the first event's type, name and date — one form, one transaction. | P0 | Built |
| OWN-02 | **Create another event** in the same personal workspace. Creator becomes its Owner. | P0 | Built |
| OWN-03 | **Edit event**: type, name, date, venue, target, payment instructions. | P0 | Built |
| OWN-04 | **Switch event**; the app remembers the last one chosen. | P0 | Built |
| OWN-05 | **Dashboard**: target, pledged, collected, outstanding, collected this week, % to target, days to the event, weekly collections (8 weeks), recent payments, largest unpaid balances, count per status. | P0 | Built |
| OWN-06 | **Invite a committee member** by name + phone, with a role (Admin, Treasurer, Member); share the invite link by WhatsApp/SMS. | P0 | Not built |
| OWN-07 | **Accept invite**: the invitee opens the link, signs in or signs up with the invited number, and joins the event with that role. | P0 | Not built |
| OWN-08 | **Change a member's role** or **remove** them. Their past records (received-by, follow-up) stay, shown as a former member. | P0 | Not built |
| OWN-09 | **Transfer ownership** to another committee member. | P1 | Not built |
| OWN-10 | **Export** contributors and payments (CSV/Excel) for the final committee report. | P1 | Not built |
| OWN-11 | **Delete or archive an event** after it is over. | P2 | Not built |
| OWN-12 | **Shared workspace** (planner business or church group) with several owners running many events. Data model supports it; no UI. | P2 | Partial |

#### Acceptance criteria

**OWN-01 Sign up**
- [ ] Given a phone number with no account, when the visitor submits valid details, then the account, a personal workspace, the event and their Owner membership are all created, they are signed in, and land on the dashboard.
- [ ] If any part fails, nothing is created (no half account).
- [ ] Given a phone number that already has an account, then the form says "An account with this phone number already exists. Sign in instead." and creates nothing.
- [ ] Password shorter than 8 or longer than 128 characters is rejected with a clear message.
- [ ] `0754 123 456`, `754123456` and `+255 754 123 456` are treated as the same number.

**OWN-03 Edit event**
- [ ] Owner and Admin can save changes; Treasurer and Member get "Your role on this event's committee can't do that. Ask the owner." even if they post the form directly.
- [ ] Target accepts `0` (no target) and whole shillings up to 2 billion; anything else is rejected.
- [ ] A new payment instruction appears in the very next reminder message.

**OWN-04 Switch event**
- [ ] The switcher lists only events the user is on the committee of, earliest date first.
- [ ] Forging the event cookie to another event's id shows the user's own first event instead, never the other event.
- [ ] A signed-in user with no events is sent to "Create event".

**OWN-05 Dashboard**
- [ ] Collected equals the sum of all payments in the event; outstanding equals the sum of positive balances (overpayments don't reduce other people's debt).
- [ ] With no contributors yet, the dashboard shows zeros and a prompt to add the first contributor, not an error.

**OWN-06 / OWN-07 Invite and accept**
- [ ] Only Owner and Admin can invite; Admin cannot invite another Owner.
- [ ] The invite link works once; the token is stored only as a hash and is cleared on acceptance.
- [ ] The link joins only the account whose phone number matches the invited number.
- [ ] A person already on the committee cannot be invited twice.
- [ ] The invitee appears in "Follows up" and "Received by" lists from the moment they are invited, even before they accept.

**OWN-08 Change role / remove**
- [ ] The Owner role cannot be removed by an Admin; the last Owner cannot leave without transferring ownership.
- [ ] Removing a member keeps their name on the payments they received and the contributors they followed up.

#### Open questions — Owner

| # | Question | Who | Blocking? |
|---|---|---|---|
| Q1 | Can an Admin invite other Admins, or only Treasurers and Members? | Stakeholder | Yes, for OWN-06 |
| Q2 | Should invites expire (e.g. after 7 days)? | Stakeholder | No |
| Q3 | Is there a "forgot password" path, given sign-in is by phone and we send no SMS? (owner resets via committee? OTP?) | Engineering + stakeholder | Yes, before real users |
| Q4 | Who may see the dashboard's money totals — should Members see collected/outstanding, or only their own contributors? | Stakeholder | No |

---

### 6.2 Admin (A2) — *to be written next*
### 6.3 Treasurer (A3) — *to be written*
### 6.4 Committee Member (A4) — *to be written*
### 6.5 Contributor (A5) — *to be written*
### 6.6 Visitor (A6) — *to be written*

---

## 7. Success metrics

| Type | Metric | Target |
|---|---|---|
| Leading | Events that record ≥ 1 payment within 7 days of sign-up | 70% |
| Leading | Events with ≥ 2 committee members who signed in | 60% within 14 days |
| Leading | Reminders opened from the app per event per week | ≥ 10 |
| Lagging | Collected ÷ pledged on the event date | ≥ 80% |
| Lagging | Duplicate-payment corrections reported by committees | 0 |

## 8. Phasing

| Phase | Scope |
|---|---|
| **v1.0** (now) | Accounts, events, contributors with first pledge, payments with receipts, dashboard, reminders and thank-yous via WhatsApp/SMS links, card issued flag |
| **v1.1** | Committee invites and roles (OWN-06…08), edit contributor, add further pledges, password reset |
| **v1.2** | Export, ownership transfer, per-member "my people" view |
| **Later** | In-app mobile-money collection, server-sent SMS, shared workspaces |
