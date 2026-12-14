# CSV Money Tracker

A browser-based tracker for checking, savings, vaults, cash flow, and forecasts. GitHub Pages serves the application; it does not serve personal profiles or statements.

## Plan spending and extra debt payments
- Forecaster opens on **Compare**. Save hypothetical purchases, monthly expenses, splits over upcoming paychecks, delays, and extra debt payments; add one scenario per alternative. **Timeline** and **Calendar** show the same forecast by day, week, or month. Weekly and monthly summaries preserve the lowest daily balance. **Try sample** does not write sample plans to your profile.
- The Checking buffer is shared with the Dashboard Payday Plan. The forecast starts with the posted Checking ledger and separately models pending and scheduled activity. Estimated deposits are not bank confirmations; turn off **Include estimated pay** for a cautious view. If the deposit timing is unknown, same-day charges happen first unless you explicitly choose to spend after income.
- Debt estimates use a fixed monthly model with no new credit-card charges, fees or promo-rate changes. Enter required principal and interest without mortgage escrow. Unspecified payment dates and daily interest can make actual figures differ. The cash forecast only adds the *extra* amount; include required payments in your normal schedule.
- CSV **Review & import** now always shows the rows and net account movement before saving. Possible duplicates remain unchecked until selected. Reconciliation is offered separately after a Checking import.

## On a new device
- To move a profile without a cloud account, open **Transfer → Export File** on the original device, then **Transfer → Import File** on the new one. Imported JSON becomes a separate profile rather than overwriting one.
- For an encrypted backup, open **Cloud Backup** on the original device and sign in with an existing Control Center email/password. Pick a separate passphrase of at least 16 characters, save it in a password manager, and choose **Back up profile**. On the new device, sign in with the same account, enter that passphrase, and choose **Restore as a copy**.
- Cloud Backup stores one manually updated encrypted snapshot per account, not continuous sync. Replacing a snapshot prompts first and will not overwrite a change made by another device after the prompt. Signing in never uploads anything. The panel clears the login session from browser memory when closed. The passphrase is never stored or sent to Supabase.
- Local profiles and exported JSON files remain readable on the device. Don't use a shared device for sensitive data or attach private statements to GitHub. Keep a separate backup somewhere safe; losing the encryption passphrase means losing access to that snapshot.

## Balances and recurring items
- Checking and Savings use the same transaction order for displayed and running balances. Where bank balances clearly establish same-day order, the tracker follows them; otherwise it keeps the recorded order.
- Reconciliation shows the amount remaining and blocks saving if the entered items exceed that gap. Canceling leaves pendings unchanged.
- New app-created vault transfers link by vault ID, so a rename does not unlink them. The tracker recognizes older transfer descriptions when they clearly match a vault.
- **Change This Time Only** updates one recurring date; subsequent dates keep their normal amount. A JSON or encrypted backup includes the saved override. Already-lost historical overrides cannot be reconstructed.

## Implementation
- Monthly cash flow includes posted, undeleted transactions and excludes entries marked as transfers. The optional savings estimate repeats the net cash flow of the preceding three months, without interest or any starting balance. Make sure your import covers all three months before relying on it.
- Each CSV file has an account selector; the filename only supplies the default. Date/description plus Amount or Debit/Credit are required. The importer skips known bank transaction IDs and already imported rows from a byte-identical file. Running balances help distinguish rows, but matching balances alone do not prove a duplicate. Uncertain repeats appear for review, unchecked. An imported running balance of $0 is valid. Encrypted backup payloads use PBKDF2-SHA-256 (600,000 iterations) and AES-256-GCM.
- `supabase/money_tracker_backups.sql` defines the dedicated table and per-user access rules. It does not modify Control Center tables or Auth configuration. The browser uses a publishable API key; no privileged key is used.
- To test locally, serve this directory on localhost, install the pinned development dependencies with `npm ci`, and run `npm run test:policies` and `npm run test:browser`. Set `CHROMIUM_BIN` if using an existing Chromium binary; otherwise install the Playwright browser with `npx playwright install chromium`. Browser tests intercept all backup API traffic, including when an optional local fixture is supplied. No private fixture belongs in this repository.

Targeted browser regressions also live in `tests/ledger-vault.cjs`, `tests/reconcile.cjs`, `tests/csv-identity.cjs`, `tests/recurring-reminders.cjs`, and `tests/calendar-actions.cjs`. Run them against the same localhost server.

## Remake review branch

The unchanged production source is archived at `archive/pre-remake`. The remake branch does not deploy to GitHub Pages. Serve it locally with `python3 -m http.server 8765` and open `http://localhost:8765`.

- **Today:** Payday Plan and next paycheck. Monthly activity and spending are optional. Removed the approximate projected-balance tiles (the dated forecast is in Plan), Today's repeated bill list (Calendar), and duplicate ledger and vault lists (Accounts).
- **Accounts:** Checking, Savings, Debts, and Net worth. Checking history is optional. Debt editing and card promo details stay here; the duplicate loan payoff calculator is replaced by a shortcut to the shared payoff workflow.
- **Calendar:** Bills, deposits, and recurring rules. Removed the duplicate cash-flow chart. Phone Back still closes the date drawer before leaving the page.
- **Plan:** The two-line comparison graph and scenarios; Debt snowball remains the payoff comparison. Legacy monthly-only inputs stay available under Plan settings so existing saved scenarios aren't discarded.
- **Manage:** CSV import, file transfer, settings, and optional paycheck and interest calculators.

The `data-remake-preview` flag isolates browser storage and disables live Cloud Backup from this build. No existing data is copied automatically, and the production backend is unchanged. Use synthetic data or a separate test copy. Before switching production over, review feature and data compatibility on exported profiles (transactions, recurring rules, balance anchors, vaults, debt links, promo balances and scenarios), test phone/desktop flows, and remove the preview flag only for that release.
