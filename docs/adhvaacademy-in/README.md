# Redirecting adhvaacademy.in → adhvaacademy.com

The **Blog**, **Current affairs** and **Resources** sections now live on this
store (adhvaacademy.com). The rest of adhvaacademy.in (home, courses,
mentorship, about, contact, policies, videos, admin) stays where it is.

adhvaacademy.in is a separate project: a React single-page app built with
Emergent, deployed on Vercel (its API ran on Render at
`adhvaacaddemy-in-1.onrender.com`). Its code is not in this repository, so
the two changes below must be made **in the .in project**.

## Which links move

| adhvaacademy.in | goes to adhvaacademy.com |
| --- | --- |
| `/blog`, `/blog/<slug>` | `/blog`, `/blog/<slug>` |
| `/current-affairs` | `/current-affairs` |
| `/adhva-monthly-current-affairs` | `/current-affairs` |
| `/resources` | `/resources` |
| `/resources/current-affairs` | `/current-affairs` |
| `/resources/mcqs`, `/mcqs` | `/resources/mcqs` |
| `/resources/pyqs`, `/pyqs` | `/resources/pyqs` |
| `/resources/scert-notes`, `/scert-notes` | `/resources/scert-notes` |
| `/resources/strategy`, `/strategy` | `/resources/strategy` |

Not moved (still on .in): `/current-affairs-test`, `/ncert-mastery`, `/videos`,
course pages, `/mentorship`, `/about-us`, `/contact-us`, policies, `/auth`,
`/admin/*`. Add them later if they should move too.

The .com site also accepts the old path names on its own (see
`legacyInPaths` in `next.config.ts`), so a plain "same path on .com" rule
works for every row above.

## Change 1 — server redirects (`vercel.json`)

Covers links opened directly: Google results, WhatsApp/Telegram shares,
bookmarks. Merge the `redirects` array from
[`vercel.json`](./vercel.json) into the `vercel.json` at the root of the .in
project (keep any existing `rewrites`; Vercel applies redirects first), then
redeploy.

They start as temporary (`"permanent": false`). Once the .com pages are
checked, change each to `true` so Google moves the ranking to .com.

## Change 2 — links inside the .in app

The .in site is a single-page app. Clicking its own menu links changes the
page in the browser **without asking the server**, so the redirects above do
not fire for in-site clicks. The menu, footer and buttons that point to the
paths above must link straight to `https://adhvaacademy.com/...` instead.

Prompt to give Emergent (or any developer) for the .in project:

> Move the Blog, Current Affairs and Resources sections to
> https://adhvaacademy.com. Keep every other page as it is.
>
> 1. Add these redirects to vercel.json at the project root (keep the
>    existing rewrites): *(paste the contents of vercel.json)*
> 2. Change every navbar, footer, homepage and button link that points to
>    /blog, /blog/:slug, /current-affairs, /adhva-monthly-current-affairs,
>    /resources, /resources/*, /mcqs, /pyqs, /scert-notes or /strategy into a
>    normal `<a href>` to the same path on https://adhvaacademy.com (for
>    /adhva-monthly-current-affairs use /current-affairs; for /mcqs, /pyqs,
>    /scert-notes, /strategy use /resources/<name>).
> 3. In the React Router routes, replace the elements for those paths with a
>    component that runs
>    `window.location.replace("https://adhvaacademy.com" + mappedPath)`,
>    so any link missed in step 2 still ends up on .com.
> 4. Do not change any other page.

## Before switching it on

1. **Connect the domain.** adhvaacademy.com does not resolve yet. In the
   Vercel project for this store: Settings → Domains → add
   `adhvaacademy.com` (and `www.adhvaacademy.com`), then add the DNS records
   Vercel shows at the domain registrar. Set `APP_URL` to
   `https://adhvaacademy.com` and redeploy.
2. **Move the articles.** Old .in article links only work on .com if an
   article with the same slug exists there. Recreate them in Admin →
   Articles, choosing the section and keeping the slug from the old URL
   (for example `.in/blog/kas-strategy` → slug `kas-strategy`, section Blog).
   The .in API on Render is currently suspended, so the old article text
   could not be exported automatically.
3. Apply changes 1 and 2 on .in and redeploy it.
