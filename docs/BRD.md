# Wedds — Business Requirements Document

| | |
|---|---|
| **Status** | Draft v0.1, written one actor at a time |
| **Date** | 13 Dec 2026 |
| **Scope** | Pledge (ahadi) and contribution tracking for Tanzanian family events |
| **Currency** | TZS, whole shillings only |

**Progress:** §1–§5 drafted · §6.1 Event Owner, §6.3 Treasurer and §6.4 Committee Member drafted · §6.2, §6.5, §6.6 to come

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
### 6.3 Treasurer (A3)

The treasurer is the one person the committee trusts with the money. They receive mobile-money and cash contributions, record each one, hand the contributor a receipt and a thank-you, and release invitation cards once a pledge is paid. Owners and Admins can do everything a treasurer does (§4.1); this section describes the money work itself.

#### User stories

1. As a treasurer, I want to record a payment in under 30 seconds right after the M-Pesa SMS arrives, so that the ledger is never behind my phone.
2. As a treasurer, I want to see the person's pledge, paid-so-far and balance before I save, so that I catch a wrong person or wrong amount before it becomes a record.
3. As a treasurer, I want the system to refuse an M-Pesa transaction ID I already recorded, so that the same money is never counted twice.
4. As a treasurer, I want every payment to get a numbered receipt I can print or send, so that contributors trust the committee and I can answer "did you get my money?" with a number.
5. As a treasurer, I want to send a Kiswahili thank-you by WhatsApp or SMS with one tap after saving, so that every contributor is thanked the same day.
6. As a treasurer, I want to record money that arrived for someone who isn't on the list yet, without losing what I typed, so that walk-up contributions at a meeting are not delayed.
7. As a treasurer, I want to mark an invitation card as issued only when the person has paid, so that cards don't go to people who still owe.
8. As a treasurer, I want to correct a payment I recorded wrongly (wrong person, wrong amount) without deleting it, so that the receipt sequence stays complete and the committee can see what changed.
9. As a treasurer, I want to list and total payments by date, method and who received them, so that I can match the ledger to the M-Pesa statement and the cash in hand at each meeting.

#### Requirements

| ID | Requirement | Pri | Status |
|---|---|---|---|
| TRE-01 | **Record payment**: contributor, amount, method (M-Pesa, Mixx by Yas, Airtel Money, HaloPesa, Cash, Bank), reference, date received, received-by, note. | P0 | Built |
| TRE-02 | **Live preview before saving**: pledged, paid so far, balance; paid-after, status after, card readiness after; the thank-you text as it will be sent. | P0 | Built |
| TRE-03 | **Quick amounts**: "Full balance", 100,000, 50,000. Amount pre-fills with the balance when a person is chosen. | P1 | Built |
| TRE-04 | **Duplicate reference blocked** per event and method (BR-06), with a clear message. | P0 | Built |
| TRE-05 | **Sequential receipt** RCPT-0001… assigned in the same transaction as the payment (BR-05). | P0 | Built |
| TRE-06 | **Receipt page**: printable; shows event, receipt no., from, amount, method, reference, date, received-by, pledge, total paid, balance, card state. | P0 | Built |
| TRE-07 | **Thank-you** in Kiswahili via WhatsApp or SMS from the receipt; hidden with a note when the person has no phone. | P0 | Built |
| TRE-08 | **Add contributor then pay**: "Add them first" goes to the contributor form and returns to the payment form with that person chosen. | P0 | Built |
| TRE-09 | **Payments list**: newest first, total at the bottom, each row opens its receipt. | P0 | Built |
| TRE-10 | **Issue card**: "Mark issued" for a contributor with a card type whose status is Paid; undo allowed. | P0 | Partial — server does not check Paid |
| TRE-11 | **Reject future dates** on the server, not only in the date picker. | P0 | Partial — UI only |
| TRE-12 | **Void / correct a payment**: a voided payment keeps its receipt number, shows as *Voided* with who and why, and stops counting in totals. A correction = void + new payment. | P0 | Not built |
| TRE-13 | **Filter and total payments** by date range, method and received-by (cash-up per meeting, M-Pesa reconciliation). | P1 | Not built |
| TRE-14 | **Receipt as-of its date**: a reprinted receipt shows the balance right after *that* payment, not today's. | P1 | Not built — shows today's figures |
| TRE-15 | **Share receipt** with the contributor as a link or image, not only the thank-you text. | P1 | Not built |
| TRE-16 | **Payment without a pledge** (a gift with no ahadi) is accepted and marks the person Paid (BR-02). | P0 | Built |
| TRE-17 | **Import from M-Pesa statement** or paste an M-Pesa SMS to fill amount, reference and date. | P2 | Not built |

#### Acceptance criteria

**TRE-01 Record payment**
- [ ] Given a Treasurer, Admin or Owner, when they save a valid payment, then it appears in the payments list, the contributor's paid and balance update, the dashboard totals update, and they land on its receipt.
- [ ] Given a Member, then the record-payment page shows "Your role on this event's committee can't do that. Ask the owner." and a direct POST is refused the same way.
- [ ] Amount must be a whole number > 0 and ≤ 2,000,000,000; `150,000` and `150000` both read as 150,000.
- [ ] The contributor and the received-by person must belong to the current event; an id from another event is rejected.
- [ ] Received-by defaults to the event's Treasurer; date defaults to today.
- [ ] If saving fails, what was typed stays in the form.

**TRE-04 Duplicate reference**
- [ ] Given M-Pesa reference `SLK4H7Q2XP` already recorded in this event, when the same reference is saved again with method M-Pesa, then nothing is saved and the form says "A payment with this reference is already recorded for this event."
- [ ] The same reference under a *different* method, or in a *different* event, is accepted.
- [ ] Any number of payments with an empty reference are accepted.

**TRE-05 Receipt numbers**
- [ ] Two treasurers saving at the same moment get two different, consecutive numbers.
- [ ] Numbers never repeat in an event and are never reused — including after a void (TRE-12).

**TRE-07 Thank-you**
- [ ] Message reads: thanks by first name, amount, method ("taslimu" for cash), then either "Ahadi yako … imekamilika" (fully paid), "Salio … ni …" (balance left) or nothing (no pledge), signed "Kamati ya Harusi ya …".
- [ ] WhatsApp opens `wa.me/<international number>` with the text typed in; SMS opens the phone's messages app with the body filled.

**TRE-10 Issue card**
- [ ] "Mark issued" is offered only when the person has a card type and status Paid; otherwise the card shows "On hold until paid".
- [ ] The server refuses to mark a card issued for someone not Paid (currently missing).
- [ ] Only Owner, Admin and Treasurer can mark or undo; a Member sees the state only.

**TRE-12 Void payment**
- [ ] Only Owner, Admin or Treasurer can void; a reason is required.
- [ ] The voided payment stays in the list and on its receipt, marked Voided, with who voided it and when.
- [ ] Totals, balances, statuses and card readiness drop the voided amount immediately.
- [ ] A voided payment's reference can be recorded again on a new payment.
- [ ] If voiding drops someone below Paid and their card was already issued, the committee is warned.

#### Open questions — Treasurer

| # | Question | Who | Blocking? |
|---|---|---|---|
| Q5 | Should a reference be **required** for M-Pesa / mobile money / bank, and optional only for cash? | Stakeholder | No |
| Q6 | Allow **overpayment** (paying more than the pledge) silently, warn, or turn the extra into a new pledge? | Stakeholder | No |
| Q7 | Who may **void** — Treasurer alone, or Treasurer + approval by Owner? | Stakeholder | Yes, for TRE-12 |
| Q8 | Can a card be issued **before full payment** at the committee's discretion (e.g. VIP, close family)? | Stakeholder | No |
| Q9 | Should "Record payment" be hidden from Members on the payments page (it shows today, then refuses)? | Design | No |
### 6.4 Committee Member (A4)

Most of the committee are members. Each one brings in "their" people — relatives, colleagues, church friends — writes down what they pledged at the meeting, and chases them until they pay. They never touch money in the app: when someone pays, the treasurer records it. Every higher role (Owner, Admin, Treasurer) can also do what is in this section.

#### User stories

1. As a committee member, I want to add a contributor with their pledge right at the meeting, from my phone, so that no promise is forgotten by the next day.
2. As a committee member, I want to be named as the follow-up person for the people I bring in, so that everyone knows who is responsible for chasing them.
3. As a committee member, I want to see only my own people and what each still owes, so that I know exactly whom to call this week without scrolling the whole list.
4. As a committee member, I want to send a polite Kiswahili reminder with the balance and how to pay already written, so that chasing a relative is not awkward and takes one tap.
5. As a committee member, I want to find a person quickly by name or phone, so that I can answer "how much do I still owe?" on the spot.
6. As a committee member, I want to add to someone's pledge when they promise more, so that their balance stays right without creating a second entry for them.
7. As a committee member, I want to be warned when the person I am adding is already on the list, so that we don't chase the same uncle twice.
8. As a committee member, I want to see when they were last reminded, so that I don't remind the same person three times in one day.

#### Requirements

| ID | Requirement | Pri | Status |
|---|---|---|---|
| MEM-01 | **Add contributor**: full name (required), phone, side (weddings/engagements), relationship, follow-up by, first pledge, invitation card type, note. | P0 | Built |
| MEM-02 | **Contributor list** with Pledged, Paid, Balance, Status, Card, follow-up name; table on larger screens, one card per person on phones. | P0 | Built |
| MEM-03 | **Filter** by status (All / Paid / Partial / Not paid, with counts) and side; **search** by name or phone digits. | P0 | Built |
| MEM-04 | **Remind** by WhatsApp with a Kiswahili message: name, pledge, event, date, balance, payment instructions. Shown only for people with a phone and a balance. | P0 | Built |
| MEM-05 | **See the dashboard** and payments list (read-only). | P0 | Built |
| MEM-06 | **"My people" view**: filter the list to contributors whose follow-up is me; also a per-member filter for the chair. | P0 | Not built |
| MEM-07 | **Follow-up defaults to me** when I add a contributor (today it defaults to nobody). | P1 | Not built |
| MEM-08 | **Add to a pledge** (a further ahadi) from the contributor's row. | P0 | Not built — data model supports it |
| MEM-09 | **Edit contributor**: fix name, phone, side, relation, follow-up, card type, note. | P0 | Not built |
| MEM-10 | **Duplicate warning**: same phone, or very similar name, already in the event → warn, let the user open the existing one or add anyway. | P1 | Not built |
| MEM-11 | **Remind by SMS** as well as WhatsApp. | P1 | Not built — WhatsApp only |
| MEM-12 | **Log reminders**: record who sent a reminder and when; show "Reminded 2 days ago by Asha". | P1 | Not built |
| MEM-13 | **Bulk reminders**: open reminders one after another for everyone with a balance in my people. | P2 | Not built |
| MEM-14 | **Remove a contributor** added by mistake, only if no payment is recorded (BR-07). | P1 | Not built |

#### Acceptance criteria

**MEM-01 Add contributor**
- [ ] Any committee role can add; the form is refused only for someone not on the committee.
- [ ] Name is required; phone is optional, but if typed must be a valid number (BR-08) — "Enter a valid phone number, like 0754 123 456, or leave it empty."
- [ ] For a wedding or engagement, side is required and defaults to Bride; for other event types the side field is not shown and nothing is stored.
- [ ] Pledge may be empty or 0 (no pledge yet); otherwise a whole number up to 2 billion, saved as the first pledge.
- [ ] Follow-up must be a committee member of this event, or nobody.
- [ ] After saving, the user returns to the list; a Treasurer/Admin/Owner can choose "Save and record payment" instead and lands on the payment form with this person chosen. A Member never sees that option.

**MEM-03 Filter and search**
- [ ] Status tab counts reflect the current side and search, so the numbers always add up to "All".
- [ ] Searching `0754 21` finds `+255754210118`; searching `neema` finds "Neema Mushi".
- [ ] Filters live in the URL, so a filtered list can be shared with another committee member.
- [ ] No matches shows "Nobody matches these filters."; an empty event shows "No contributors yet." with a button to add the first.

**MEM-04 Remind**
- [ ] Message reads: "Habari <first name>, tunakushukuru kwa ahadi yako ya <pledge> kwa <Harusi ya …> (<date>). Salio ni <balance>. Unaweza kulipa kupitia <payment instructions>. Asante!" — the payment sentence is left out when the event has no instructions.
- [ ] Remind is not shown for someone fully paid or without a phone number.
- [ ] Nothing is sent by the system; the member's own WhatsApp opens with the text, and they press send.

**MEM-06 My people**
- [ ] A "Mine" filter shows only contributors whose follow-up is the signed-in member, with the same status counts and search.
- [ ] Owner and Admin can pick any committee member to see their people and totals (pledged, collected, outstanding per member).

**MEM-08 Add to pledge**
- [ ] Adding 100,000 to someone who pledged 200,000 and paid 200,000 makes Pledged 300,000, Balance 100,000, Status Partial — and their card goes back to "On hold" if not yet issued.
- [ ] Each extra pledge keeps its own date and note, so the history shows "200,000 on 2 Nov · +100,000 on 30 Nov".

**MEM-09 Edit contributor**
- [ ] Editing never changes their pledges or payments; those have their own flows (MEM-08, TRE-12).
- [ ] Changing the phone to one already used by another contributor in the event shows the duplicate warning (MEM-10).

#### Open questions — Committee Member

| # | Question | Who | Blocking? |
|---|---|---|---|
| Q10 | Should Members see **everyone's** pledges and balances, or only their own people's? (Today: everyone, plus dashboard totals.) Links to Q4. | Stakeholder | Yes, for MEM-06 |
| Q11 | May a Member **edit or reduce** a pledge, or only add to it? Reducing a promise is sensitive. | Stakeholder | Yes, for MEM-08/09 |
| Q12 | May a Member choose the **card type** (VIP, double) when adding someone, or is that for the Owner/Admin? | Stakeholder | No |
| Q13 | Should a reminder be **rate-limited** (e.g. not more than once per 3 days per person)? | Stakeholder | No |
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
| **v1.1** | Committee invites and roles (OWN-06…08), void payment (TRE-12), server checks for card issue and dates (TRE-10, TRE-11), "my people" view (MEM-06), edit contributor (MEM-09), add to pledge (MEM-08), password reset |
| **v1.2** | Export, ownership transfer, duplicate warning, SMS reminders and reminder log (MEM-10…12) |
| **Later** | In-app mobile-money collection, server-sent SMS, shared workspaces |
