# Changelog

All notable changes to Flocky are recorded here.

## [Unreleased]

- Removed the legacy unfollow fallback route. Unfollow attempts use a single route.
- Stop the unfollow queue on unexpected responses or a rate limit during verification.
- Recheck starred accounts before each unfollow attempt. Separate failed, unverified and
  unattempted accounts in the result summary and link unsuccessful rows to Instagram profiles.

## [1.0.0] — 2026-08-09

First public release.

### Scanning
- Reads the *following* and *followers* lists and compares them locally, producing four views:
  not following back, mutual, fans, and protected.
- Live progress, pause and cancel.
- Filters for verified, private and no-profile-photo accounts, plus instant search.
- Export as JSON or CSV, and copy usernames to the clipboard.

### Unfollowing
- Selection by page, by everything shown, by verified, or by accounts without a photo.
- Every run is confirmed before it starts and can be stopped mid-way.
- **Results are verified, not assumed.** A request that returns without an error is not treated as
  success: the relationship itself is read back, and a run that touched accounts re-checks all of
  them in one request before reporting totals. Outcomes are *unfollowed*, *failed*, *unverified*
  or *restricted*.
- Non-API replies (an HTTP 200 carrying an empty body or an HTML page) are detected rather than
  swallowed, and a second unfollow route is tried once when the primary will not serve the API.
- One controlled retry per account that did not demonstrably work. Rate limits, checkpoints and
  challenges stop the run instead of being retried, and the closing verification is skipped so
  that no further request is sent into a restriction.
- The closing verification also corrects the local list and the day's tally, not just the totals,
  so the screen and the underlying data never disagree.

### Pacing
- Fixed, frozen constants: 1400 ms between list pages, 14 s long pause every 6 pages, 7 s between
  unfollows. All randomised ±25%.
- The long pause between unfollow batches has two lengths: 4 min, the floor the tool was designed
  around, for sessions that follow the developer account, and 8 min — the more cautious of the two
  — for sessions that do not. A dismissible card during the pause offers to switch, and following
  mid-pause re-aims the deadline instead of restarting it, with the time already served counting
  toward the shorter total. Nothing else differs between the two.
- Not user-editable, not reachable from a URL or storage. Timing values saved by pre-release
  builds are discarded on load.
- Pauses show what is happening plus a plain `MM:SS` countdown fed from the queue's own deadline.
- A daily tally raises one plain notice after 120 unfollows and resets the next day. This is
  Flocky's own caution, not a published Instagram limit.

### Protection
- Star any account to keep it out of every bulk selection and unfollow queue. Enforced at five
  points, down to the request itself.
- Protected list is stored locally and can be exported and re-imported as JSON.
- The developer account is stripped from both lists before they are compared, so it cannot reach
  any view, count, filter, export or queue.

### Interface
- Nine languages, chosen on first launch: Türkçe, English, Español, Português, Русский, हिन्दी,
  Indonesia, 简体中文, 한국어.
- A CSS-only mascot that mirrors the queue: carrying an account out of the flock on a verified
  unfollow, startled on a failure, asleep during a long pause.
- Compact trust notes, an explanation panel for the protection and pacing systems, and a
  first-use tip the first time an account is starred.
- Responsive down to 375 px, with enlarged tap targets on touch screens.
- Honours `prefers-reduced-motion` and pauses animation while the tab is hidden.

### Accounts and privacy
- The session cookie is re-read before every scan. Switching Instagram accounts in the same tab
  clears the previous account's lists, selections and run state instead of scanning with a stale
  user id.
- The protected list and the daily tally are stored per account id. A shared, account-less store
  left by a pre-release build carries no proof of whose it is, so it is deleted on first run
  rather than handed to whichever account happens to scan next.
- Two `fetch()` call sites, both targeting `www.instagram.com`. Flocky has no server of its own;
  profile photos load from the Meta CDN addresses Instagram's API returns.
- No password, email or login code is ever requested. The session cookies (`ds_user_id`,
  `csrftoken`) and Instagram's own `www-claim` value from `sessionStorage` are read only to build
  request headers for instagram.com, and are never stored, logged or sent elsewhere.
- No analytics, no third-party services, no remote code loading, no obfuscation.
- `__flocky.diagnostics()` returns request phases and outcomes for troubleshooting, containing no
  cookies, tokens or session values.

[1.0.0]: https://github.com/ashvibe/flocky/releases/tag/v1.0.0
