# GA4 funnel

From guest to active member. Typed names and parameters: `src/helpers/trackFunnel.ts`.

| Step | Event | Parameters |
| --- | --- | --- |
| Visit | `page_view` | `viewer_type`, `visit_type` |
| Asks to join | `open_signup`, `open_login` | `surface` |
| Connects a wallet | `connect_wallet` | `wallet` |
| Signup screen | `signup_step` | `step`: wallet, choose, minting, success |
| Signup breaks | `signup_failed` | `step`, `reason` |
| Account ready | `signup` | |
| Getting started | `onboarding_step` | `step`, `action`: view, done, skip, close |
| Sends a post | `create_post`, `comment`, `quote` | |
| Post is live | `publish_success` | `kind`, `first_post` |
| Post fails | `publish_failed` | `kind`, `reason` |
| Balance too low | `fee_blocked` | `action` |

`reason` is one of rejected, balance, timeout, network, other. Raw error text is
never sent: it can hold addresses.

In GA4, register `surface`, `step`, `action`, `reason`, `kind` and `first_post` as
event-scoped custom dimensions (Admin → Custom definitions). Funnel: `page_view` →
`open_signup` → `connect_wallet` → `signup` → `publish_success` with
`first_post = 1`.
