---
target: sales flow and UI
total_score: 24
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 4
target_identity: "file:/home/daniel/vibe-frontend/src/pages/sales"
timestamp: 2026-12-09T17-20-38Z
slug: src-pages-sales
---
Method: dual-agent (A: b8d33ca5-f71d-4710-8270-ec873e89aba0 · B: b7577976-0c77-44bd-b636-b9f1d8b6850e)

# Sales flow

The deal is clear. The screens still talk like the admin console.

**24/40. Acceptable.**

| # | Heuristic | Score | Key issue |
|---|-----------|-------|-----------|
| 1 | Visibility of system status | 3 | A saved rate and a recorded payment do not repeat the cut |
| 2 | Match system / real world | 2 | Register gym tells sales to open a gym profile they do not have |
| 3 | User control and freedom | 3 | Cancel and Back exist; a created gym or a changed rate cannot be undone |
| 4 | Consistency and standards | 2 | Signup cut is both a percent and an amount of birr |
| 5 | Error prevention | 2 | A renewal percent higher than the signup percent saves with no warning |
| 6 | Recognition rather than recall | 3 | Due soon never says 3 days; search never says it matches the owner |
| 7 | Flexibility and efficiency | 2 | The gym table cannot be sorted; the only row action is the phone link |
| 8 | Aesthetic and minimalist design | 2 | Ten columns and four equal cards, three in the same color |
| 9 | Error recovery | 3 | Field errors stay on the form; a failed rate save is attached only to the signup field |
| 10 | Help and documentation | 2 | The hints explain the rates; they do not say what to do with a gym that is due soon |
| **Total** | | **24/40** | **Acceptable** |

## Design specificity

The words Signup cut, Renewal cut, and Paid to Niku belong to Niku. The frame is a generic admin directory: the same metric cards, the same data table, and the same enroll wizard, including “SaaS plan” and “collect payment from their profile.”

The detector found no anti-patterns in the sales files. That matches the review: the problems are the flow and the words, not spacing or decoration. On the logged-out login page the detector flagged the password placeholder and the Privacy Policy link for low contrast, and a teal wash it called a cyan gradient. The gradient call is a false positive. Those login issues are outside the sales screens. The signed-in sales pages were not scanned in the browser because no sales session was available.

## Overall

A salesperson can register a gym, see the two cuts, and open Revenue on this month. The morning job, who to call before a license ends, is buried under a ledger. After a registration, the success text points at a gym profile this role cannot open.

## What is working

- Earned is signup cut plus renewals already paid. Next renewal stays out of that total.
- The menu is Dashboard, Register gym, Revenue. The gym row shows the owner and a phone link, and it does not open members or member payments.
- Register gym is three steps with Back, field errors, and a success summary of the gym, the plan, and the dates.

## Priority issues

**[P1] Register gym sends sales to a screen they do not have.** Trial, unpaid, and skipped-payment copy says collect later from the gym profile or the gyms list. That page is not in this menu. When no paid plan exists, the form also says create a plan first.

Fix: for this role, say the gym stays on the dashboard and the signup cut starts when it pays Niku. When a payment was just recorded, show the signup cut on the success card.

**[P1] The percent and the birr wear the same name.** On the sales detail, Signup cut is the money card and Signup cut is the percent field under it. A renewal percent above the signup percent saves with the same toast as a careful 50 then 10.

Fix: label the fields Signup percent and Renewal percent. Confirm when the renewal percent is higher. Repeat both numbers in the toast.

**[P1] The home table is a ten-column ledger.** Gym, phone, city, plan, status, ends, registered, Paid to Niku, Signup cut, Renewal cut. Due soon is the fourth chip and does not say 3 days. Status is plain text.

Fix: lead with gym and owner, phone, end date, and the two cuts. Label the chip Due soon · 3 days. Open on that chip when the count is above zero.

**[P1] Next renewal is drawn as cash already received.** On All time it uses the same card, icon, and color as Earned. The only separation is the hint.

Fix: draw it as upcoming, with “Not in Earned” on the card. Leave it out of the total.

**[P2] Paid to Niku reads like every payment, and the admin list hides the two rates.** On All time that column is only the first license payment. The admin list says Rate and Commission, and the row is not a keyboard link.

Fix: subtitle the column “First license payment.” Name the admin columns Signup percent, Renewal percent, and Earned, and make the row a link.

## Personas

A first-time salesperson lands on a page titled Sales whose menu item is Dashboard. After a trial enroll they are told to collect from a profile that is not in the menu. On Revenue, Next renewal looks like the other money cards.

An admin sets both percents in one ungrouped form. The password cannot be shown. The username is lowercased only on save, so the name they typed may not be the name that signs in. The detail page makes a percent look like a balance.

## Minor

- Sales and admin share the enroll draft, so one browser can restore the other role’s half-finished gym. The password is not in that draft.
- Suspended gyms are counted under Expired, while the row says Suspended.
- A failed load on the salesperson’s own home says “Could not load sales.”
- Search matches the owner, and the placeholder does not say so.
- Under a narrow window the three menu items sit in the hamburger drawer.

## Questions to consider

- If the morning question is who to call, why does the first screen open as a register button and a ledger?
- Why do the two percents wear the same names as the birr they produce?
- All time already keeps Next renewal out of Earned. Why is that forecast still dressed as money that has been paid?
