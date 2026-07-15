# Business Growth Finance — client document portal (demo)

A clickable demo of a document-collection portal for Business Growth Finance, **built on
the FlowDash admin template** (its `app.css`, sidebar shell, cards, tables, forms,
modals, badges, progress bars and Dropzone-styled uploader). Clients upload loan
documents; the app "reads" each one and extracts the key fields; the advisor reviews,
corrects, and verifies.

No backend: state lives in `localStorage` and the "AI extraction" is simulated in the
browser. Nothing leaves your machine.

## Open it (easiest)

**Double-click `Open Business Growth Finance Demo.bat`.** It starts a tiny local server
and opens the app in your browser at <http://127.0.0.1:5182/>. Leave the small minimised
window open while you use it; close it to stop.

If you prefer the command line:

```bash
cd ledgerline
node serve.js            # then open http://127.0.0.1:5182/
```

(Use `127.0.0.1`, not `localhost`, if your browser is fussy about IPv6.)

## The demo flow (~90 seconds)

1. **Sign in as "I'm a client"** → send link → **Open secure link** (you're now Jordan Hayes).
2. **Portal** → drag any PDF/JPG/PNG onto **"Bank statements."** Watch the scan animation
   ("Reading your document…"), then it flips to **Ready to review**.
3. Sign out (top-right) → sign back in as **"I'm an advisor"** (Sam).
4. **Dashboard** → your upload sits in **"Ready for your review."** Open it.
5. **Review** — the document sits beside the AI-extracted fields. Low-confidence fields
   glow amber. Click any value to correct it, then **Mark as verified** — or **Send back
   to client** with a note.
6. **Invite client** (sidebar or dashboard) adds a new client with a document checklist.

Reset the demo anytime: open the browser console and run
`LG.reset(); location.href='index.html'`.

## Branding

- Logo: `assets/images/bgf-logo.png`, used on the login, the advisor top bar, and the
  client portal bar.
- Brand colours applied over the template in `assets/css/ledgerline.css`:
  blue `#135E7C`, green `#2BA24C`.

## Pages

```
index.html      Login / choose persona (magic-link mock)
portal.html     Client: checklist + upload + processing
dashboard.html  Advisor: stat tiles + "ready to review" queue + clients
clients.html    Advisor: client table + invite modal
client.html     Advisor: one client's checklist        (?id=)
review.html     Advisor: document vs extracted fields   (?client=&doc=)
serve.js        Tiny local static server (no dependencies)
assets/js/demo.js    state engine + simulated extraction
assets/js/shell.js   injects the FlowDash navbar + sidebar
assets/css/ledgerline.css   demo helpers + brand colours
```

## Note on the "secure sign-in link"

It's a mock. No email is sent; the "Open secure link" button just signs you in locally.
A real version needs a backend that emails a signed, single-use, time-limited link.

## If this becomes the real MVP

The scoped design: Next.js on **Azure (AU East)**, Postgres + Blob Storage, **Azure AI
Document Intelligence + Azure OpenAI** for extraction (keeps all PII in your Azure AU
tenant), magic-link auth for clients and email/password + 2FA for advisors.
