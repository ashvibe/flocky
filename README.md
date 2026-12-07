<div align="center">

# 🦉 Flocky

**See who left the flock.**

Instagram’da takip ettiğin ama seni geri takip etmeyen hesapları gör.

Compare your Instagram following and followers lists in your browser.

**[Kodu kopyala / Copy the code](https://ashvibe.github.io/flocky/)** · **[Demoyu dene / Try the demo](https://ashvibe.github.io/flocky/demo.html?auto)** · [Source](flocky.js) · [MIT](LICENSE)

</div>

---

## İlk kez mi kullanıyorsun? · Quick start

[![Flocky kod önizlemesi ve Kodu kopyala düğmesi / Flocky code preview and copy button](assets/copy-code.webp)](https://ashvibe.github.io/flocky/)

**Türkçe** · [Örnek hesaplarla demoyu aç](https://ashvibe.github.io/flocky/demo.html?auto). Instagram’a giriş gerekmez. Kendi hesabınla kullanmak için aşağıdaki masaüstü adımlarını izle.

**English** · [Open the demo with sample accounts](https://ashvibe.github.io/flocky/demo.html?auto). No Instagram sign-in is required. Follow the desktop steps below to use your own account.

## Masaüstü kullanımı · Desktop setup

### Türkçe

1. [Flocky sayfasını aç](https://ashvibe.github.io/flocky/) ve **Kodu kopyala** düğmesine bas.
2. Yeni sekmede [instagram.com](https://www.instagram.com/) adresini aç ve kendi hesabına giriş yap.
3. Instagram sekmesinde **Console (Konsol)** panelini aç. Windows/Linux’ta **Ctrl + Shift + J**, macOS’te **⌘ + Option + J**.
4. [Konsol güvenliği notunu](#-about-that-console-warning) oku. Yapıştırma engellenirse örnek demoyu kullan. Konsol izin veriyorsa inceleyip kopyaladığın Flocky kodunu yapıştır ve **Enter**’a bas. Flocky açılınca **Taramayı başlat** düğmesine bas.
5. **Geri takip etmeyenler** listesini incele. Bir hesabı **Korunanlar** listesine eklemek için yıldızına bas. Sadece listeyi görmek istiyorsan burada durabilirsin.

![Flocky başlangıç ekranı ve Taramayı başlat düğmesi / Flocky start screen and scan button](assets/start-scan.webp)

### English

1. [Open Flocky](https://ashvibe.github.io/flocky/) and click **Copy the code**.
2. Open [instagram.com](https://www.instagram.com/) in a new tab and sign in to your own account.
3. Open **Console** in the Instagram tab. Use **Ctrl + Shift + J** on Windows/Linux or **⌘ + Option + J** on macOS.
4. Read the [console safety note](#-about-that-console-warning). If pasting is blocked, use the sample demo. If the console allows pasting, paste the Flocky code you reviewed and copied, then press **Enter**. Click **Start scan** when Flocky opens.
5. Review **Not following back**. Star an account to add it to **Protected**. You can stop here if you only want to see the list.

![Flocky örnek sonuç ekranı / Flocky results with sample accounts](assets/sample-results.webp)

> **429** · Instagram istekleri sınırlıyor. Taramayı durdur ve art arda yeniden başlatma. / Instagram is rate-limiting requests. Stop the scan and avoid restarting it repeatedly.

## What it does

Flocky reads your *following* and *followers* lists, compares them locally, and sorts everyone into
four views:

| View | Meaning |
|---|---|
| **Not following back** | You follow them, they do not follow you. Protected accounts excluded. |
| **Mutual** | You follow each other. |
| **Fans** | They follow you, you do not follow them. Read-only. |
| **Protected** | Your starred accounts, skipped by every bulk action. |

- 9 interface languages, chosen on first launch
- Filters (verified / private / no profile photo) and instant search
- Bulk selection, CSV and JSON export, username copy
- A protected list you control, saved locally, exportable as JSON
- Conservative pacing with visible countdowns and a daily notice
- Verified results — a run reports what actually changed, not what it attempted
- A small CSS-only mascot that mirrors what the queue is doing

## Install

### Paste it into the console

Follow the desktop steps above and read the [console safety note](#-about-that-console-warning).

The [project page](https://ashvibe.github.io/flocky/) displays a preview and copies the complete
[`flocky.js`](flocky.js) file served alongside it.

### On Android

Flocky is a console script, so any mobile browser that gives you a JavaScript console can run it.
One way is [Eruda Android Browser](https://github.com/liriliri/eruda-android/releases/):

1. Install Eruda Android Browser.
2. Open `instagram.com` in it and log in.
3. Tap the Eruda icon to open the console, then paste the code and press Enter.

The interface is built for this: it is tested at 375 px wide, has no horizontal scrolling, and
enlarges its tap targets on touch screens. Downloading exports may behave differently depending on
the browser.

> Not verified by us on a physical device — the layout is tested under mobile emulation, but the
> Eruda flow itself is not something this repository can test. If it misbehaves for you, please
> open an issue.

### As an unpacked Chrome extension

1. Download or clone this repository.
2. Open `chrome://extensions`, turn on **Developer mode**.
3. Click **Load unpacked** and select the repository folder.
4. Open instagram.com and click the Flocky icon.

> ⚠️ **Untested.** The manifest and background script are included and are straightforward, but
> nobody has loaded them yet. Try it before relying on it, and open an issue if it fails.

---

## ⚠️ About that console warning

When you open the console, Instagram shows a red warning telling you not to paste code there.
**That warning is correct and you should take it seriously.** Code pasted into a console runs with
your full session — a malicious snippet could read your cookies, send them to a server, message
your contacts, or change your password. This attack is called *self-XSS*, and it is the single most
common way Instagram accounts get stolen.

So the right question is not "is the warning wrong?" — it is **"can I verify this particular
code?"**

### What Flocky touches

| | |
|---|---|
| **Network requests** | Two `fetch()` call sites — one read helper, one write helper — both targeting `www.instagram.com` and hitting the same endpoints the Instagram web app itself uses. A scan calls them many times; there are only these two places in the code where a request can be made. |
| **Actions it can take** | Three, all triggered by you: unfollow the accounts you selected (`friendships/destroy`), look up a profile (`web_profile_info`), and follow the developer account **only** when you press that button (`friendships/create`). |
| **Cookies read** | `ds_user_id` and `csrftoken`, sent **only** as headers back to instagram.com because Instagram's API rejects requests without them. Never stored, never logged. |
| **Session storage read** | Instagram's own `www-claim-v2` (or `www-claim`) value, if the page has one. It is sent **only** as the `x-ig-www-claim` header on requests to instagram.com — the same header Instagram's web app sends — because some sessions have their writes rejected without it. It is never stored by Flocky, never logged, and never sent anywhere else. |
| **Local storage** | Keys prefixed `flocky.` — language and seen tips globally, plus a protected list and a daily tally namespaced per account id (`flocky.<userId>.whitelist`). Nothing account-related is ever written to a shared, unnamespaced key. |
| **Servers** | Flocky has no server of its own. List and action requests go only to Instagram. Profile photos load from whatever CDN address Instagram's API returns, which is normally a Meta domain such as `cdninstagram.com` or `fbcdn.net` — the same images your browser would load on instagram.com. |
| **Third parties** | None. No CDN for code, no webfont, no analytics, no error reporting. |
| **Not present** | No `eval`, no `new Function`, no remote script loading, no analytics, no obfuscation, no minification. |

### Verify it yourself

Do not take the table above on faith. In [flocky.js](flocky.js), search for:

```
fetch(          → exactly 2 results, both building instagram.com URLs
document.cookie → exactly 1 result, inside getCookie()
eval            → 0 results
```

The file is plain, unminified JavaScript with section headers. If you cannot read it, do not run it
— and that rule applies to every "Instagram tool" you will ever find, not just this one.

In a running session you can also ask it directly:

```js
__flocky.excluded                        // ["ashvibe"]
__flocky.safety                          // the frozen pacing constants
__flocky.diagnostics()                   // request phases and outcomes, no secrets
```

---

## Using it

1. **Pick a language.** Nine options on first launch, changeable from ⚙ Settings.
2. **Start scan.** Flocky reads your following list, then your followers list, pausing between
   pages. A few thousand accounts takes several minutes — that is deliberate.
3. **Review.** Switch views, filter, search. Tap ☆ on any row to protect that account.
4. **Select and unfollow.** Every run is confirmed, logged live, and can be stopped mid-way.

### Protected accounts

Starring an account keeps it out of every bulk selection and every unfollow queue — enforced in
five places, from the checkbox all the way down to the request itself, not just hidden in the
interface. Your protected list is stored locally and can be exported and re-imported as JSON from
Settings.

### How an unfollow is counted

A request that came back without an error is **not** treated as success. Instagram answers a
rejected write with HTTP 200 and `status: "fail"` more often than with an error code, and it will
happily return `status: "ok"` while the relationship is unchanged — so Flocky reads the
relationship, not the HTTP status.

| Outcome | Meaning |
|---|---|
| **Unfollowed** | The reply's `friendship_status.following` is `false`, or a follow-up read confirms it. |
| **Failed** | The relationship is provably still there. |
| **Unverified** | Instagram would not say either way. Never counted as success. |
| **Restricted** | Instagram is limiting the account. The run stops rather than pushing on. |

Anything that is not a proven unfollow gets one controlled retry, then goes to the failure list.
When the queue drains, Flocky re-reads every account it touched in a single request and corrects
the totals — so the number on the completion screen is the number that actually changed, not the
number of requests it sent. Only proven unfollows advance the success count, the daily tally, the
green rows and the mascot's animation.

A reply is also checked for *being* an API reply. An HTTP 200 carrying an empty body or an HTML
page is Instagram declining to serve the API, not a success. Instagram serves two unfollow routes
and does not give every session the same one, so when the primary answers with something that is
not an API reply, the other is tried once before the account is marked failed.

Nothing is matched against Instagram's on-screen wording, so a Turkish, Korean or any other
interface language behaves identically.

---

## Pacing

Instagram rate-limits accounts that act quickly, and the penalty is a temporary action block
(hours to days). Flocky paces itself deliberately:

| | |
|---|---|
| Delay between list pages while scanning | 1400 ms |
| Long pause every 6 pages | 14 s |
| Delay between unfollows | 7 s |
| Long pause every 5 unfollows | 4 min, or 8 min — see below |
| Unfollows in a day before Flocky says something | 120 |

Every delay is randomised ±25% so the traffic does not look like a metronome. If Instagram returns
`429`, `feedback_required`, a checkpoint or a challenge, Flocky stops immediately rather than
pushing through.

The long pause between batches has two lengths. **Four minutes is the floor — nothing ever waits
less than that**, and it is the pace the tool was built around. Sessions that follow the developer
account run on the floor; sessions that do not run on an extra-cautious eight minutes, with a small
dismissible card during the pause offering to halve it. Neither figure is an Instagram limit, and
the longer one is not a safety requirement — it is the default Flocky picks when nobody has said
otherwise. See [Supporting the project](#supporting-the-project).

**These are constants, not settings.** They live in one frozen `SAFETY` object at the top of
`flocky.js` and cannot be changed from the interface, a URL, or storage — a timings entry saved by
an older version is discarded on load. Pacing is the whole defence, and handing it to whoever is in
the biggest hurry defeats it. If you want different numbers, edit `SAFETY` and understand what you
are trading.

While a pause runs, the interface shows what is happening and a plain `MM:SS` countdown, fed from
the same deadline the queue is waiting on.

The 120 figure is Flocky's own caution, **not a published Instagram limit** — Instagram does not
document one, and nothing here can promise your account will not be restricted. Once a day's tally
passes it you get one plain notice; the run continues and the tally resets the next day.

---

## Supporting the project

Flocky is free and asks for nothing. If the scan finds you do not follow the developer account
([@ashvibe](https://www.instagram.com/ashvibe/)), a small dismissible card offers to. Pressing it
sends a follow request for that one account, through the same request layer the unfollow queue
uses. It fires only when you press it, nothing is followed automatically, and dismissing it changes
nothing about how the tool works.

Following the developer halves the long pause between unfollow batches, from eight minutes to
four. Four minutes is the floor the tool was designed around, so supporters are not being pushed
below a safe pace — the eight-minute default is simply the more cautious of two acceptable ones.
Nothing else changes: no limit is raised, no feature is unlocked, and the daily notice, the short
waits and every protection stay exactly the same.

Follow during a pause that is already running and it is re-aimed rather than restarted — the new
total is four minutes and the time already served counts toward it, so following one minute into
an eight-minute pause leaves about three minutes. If more than four minutes have already passed,
the pause is simply over.

Follow state is never stored. Each scan re-derives it from the raw following list before any
filtering, matching handles case-insensitively and accepting `@handle` and full profile URLs alike.
If you already follow the developer, nothing about the developer is shown anywhere.

The developer account is removed from both lists *before* they are compared, so it can never reach
a tab, a count, a filter, a search result, an export, or an unfollow queue. Edit `EXCLUDED_ACCOUNTS`
near the top of `flocky.js` to change that.

---

## Languages

🇹🇷 Türkçe · 🇺🇸 English · 🇪🇸 Español · 🇧🇷 Português · 🇷🇺 Русский · 🇮🇳 हिन्दी · 🇮🇩 Indonesia · 🇨🇳 简体中文 · 🇰🇷 한국어

All strings live in the `STRINGS` object near the top of `flocky.js`. To add a language, copy the
`STRINGS.en` block, translate the values, and add an entry to `LANGUAGES`. Missing keys fall back
to English automatically.

## Development

`flocky.js` is the whole product — one file, no build step, no dependencies. Edit it and reload.

`demo.html` is a development harness that runs the entire interface against generated accounts with
no Instagram session. It is not part of the shipped product and there is no path to it from the
interface: open the file and call `__flocky.demo()` in the console, or load it with `?auto`.

`index.html` is the project page. Its copy button fetches `./flocky.js` at runtime, so it never
carries a stale copy of the code.

---

## Limits

- Reads only what Instagram's web app already exposes to your own session.
- Cannot see accounts that blocked you, and cannot read someone else's lists.
- Private-API endpoints are not a public contract; if Instagram changes them, scanning breaks until
  the URLs in the `IG` config block are updated.
- Unfollowing is not reversible from here.

## Disclaimer

Not affiliated with, endorsed by, or connected to Instagram or Meta. Automating actions on your
account may conflict with Instagram's Terms of Use and can result in restrictions. Nothing here is
a guarantee that your account will not be limited. You are responsible for how you use this — use
it on your own account, at your own risk.

## License

MIT — see [LICENSE](LICENSE).

Inspired by the open-source [InstagramUnfollowers](https://github.com/davidarroyo1234/InstagramUnfollowers)
project; written from scratch with its own scanning approach (both lists compared locally), result
verification, interface, i18n layer and rate-limit handling.
