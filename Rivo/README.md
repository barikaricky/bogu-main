# RIVO Website

This is the Next.js version of the RIVO website. The original
`Main.dc.html` design mockup remains the source for the page's copy,
inline SVG artwork, and detailed styling; the App Router renders that
content as a pre-rendered Next.js page. On app startup, the animated RIVO
loading screen plays before revealing the current page.

## Getting started

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open <http://localhost:3000> to view the site.

## Paystack checkout

Choosing **Basic**, **Best**, or **Premium** opens checkout with the selected
plan and price. Customers enter and review their business details on RIVO,
then continue to Paystack's hosted checkout to enter payment details. Card
details are never collected or stored by this site. After a verified payment,
customers are redirected to the responsive `/dashboard` frontend. The checkout
name is retained in the current browser tab only to personalize the dashboard
greeting; dashboard metrics and activity are illustrative sample data until
the backend is connected.

In PowerShell, copy the example environment file and add your Paystack test
secret key from the Paystack dashboard:

```powershell
Copy-Item .env.example .env.local
```

Set `PAYSTACK_SECRET_KEY` in `.env.local` to enable test transactions. Keep
the secret server-side; do not use a secret key in a `NEXT_PUBLIC_` variable.
Set the Paystack live secret key in the deployment platform's environment
settings only when the account is ready to accept live payments. The server
verifies each Paystack callback's transaction status, currency, plan, and
amount before redirecting a successful payment to the dashboard. The
confirmation link is signed and
expires after one hour so an unverified or fabricated URL cannot be treated as
a successful payment or redirected to the dashboard through the payment flow.

## Production build

```bash
npm run build
npm start
```

The production server runs at <http://localhost:3000>. The build requires
`Main.dc.html` to remain in the project root.
