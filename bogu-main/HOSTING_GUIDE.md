# BOGU Staff Dashboard — Hosting & Installation Guide

Your dashboard is now a **Progressive Web App (PWA)** that can be installed on any device — Android, iOS, Windows, Mac, and Linux.

**Your live URLs:**
- **Backend API:** `https://bogu.onrender.com`
- **Frontend:** `https://bogu.netlify.app`

---

## ⚠️ Current Issues & Fixes Applied

### 1. Netlify Build Fix (DONE)
`react-helmet-async` has a peer dependency conflict with React 19. The fix is already committed — a `frontend/.npmrc` file with `legacy-peer-deps=true`. Push to GitHub and Netlify will rebuild automatically.

### 2. Render Backend — Add ALL Required Environment Variables
Your backend requires the following environment variables to be set in Render.

**Steps to fix RIGHT NOW:**
1. Go to [render.com](https://render.com) and log in
2. Click your backend service (the one at `https://bogu.onrender.com`)
3. Click **Environment** in the left menu
4. Add ALL of these environment variables by clicking **Add Environment Variable** for each:

| Key | Value | Notes |
|-----|-------|-------|
| `PORT` | `5000` | Must match |
| `NODE_ENV` | `production` | Enables production mode |
| `MONGODB_URI` | Your MongoDB Atlas URI | e.g., `mongodb+srv://rickybarika:Living57754040@cluster0.ftga2mw.mongodb.net/bogu` |
| `JWT_SECRET` | Any long random string | e.g., `bogu_diagnostics_super_secret_key_2026` |
| `RESEND_API_KEY` | Your Resend API key | **⚠️ CRITICAL: Get from https://resend.com** |
| `RESEND_FROM` | `Bogu Diagnostics <bogu@scopex.org>` | Email sender address |
| `GOOGLE_CLIENT_ID` | Your Google OAuth Client ID | Get from Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | Your Google OAuth Client Secret | Get from Google Cloud Console |
| `TURNSTILE_SECRET_KEY` | Your Cloudflare Turnstile Secret | Get from Cloudflare dashboard |
| `FRONTEND_URL` | `https://boguadmin.netlify.app` | Frontend deployment URL |

5. Click **Save Changes** — Render will automatically redeploy

⚠️ **IMPORTANT - Resend Email Service:**
If you don't set `RESEND_API_KEY`, emails won't be sent but the server will still work. The email service gracefully handles missing API keys. To enable email functionality:
- Sign up at [resend.com](https://resend.com)
- Create a new API key
- Add it as `RESEND_API_KEY` in Render environment variables
- Redeploy

### 3. Frontend Environment Variable (Netlify)
Your frontend needs to know the backend URL.

**Steps:**
1. Go to [netlify.com](https://netlify.com) and log in
2. Click your frontend site
3. Go to **Site configuration → Environment variables**
4. Click **Add a variable**
5. Add:
   - **Key:** `VITE_API_URL`
   - **Value:** `https://bogu.onrender.com/api`
6. Save, then go to **Deploys → Trigger deploy → Deploy site**

---

## Step 1: Deploy the Backend (API Server)

The backend must be live first so the dashboard can talk to it.

### Option A: Render (Recommended — Free Tier)

1. Go to [render.com](https://render.com), sign up / log in
2. Click **New → Web Service**
3. Connect your GitHub repo `barikaricky/bogu`
4. Set:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
5. Add **Environment Variables**:
   - `MONGODB_URI` = your MongoDB Atlas connection string
   - `JWT_SECRET` = a long random secret string
   - Any other env vars your `.env` file has
6. Click **Deploy**
7. Copy the URL Render gives you (e.g. `https://bogu-api.onrender.com`)

### Option B: Railway

1. Go to [railway.app](https://railway.app)
2. New Project → Deploy from GitHub Repo
3. Set root directory to `backend`
4. Add the same environment variables
5. Deploy and copy the URL

---

## Step 2: Deploy the Frontend (Dashboard)

### Option A: Vercel (Recommended)

1. Go to [vercel.com](https://vercel.com), sign up / log in
2. Click **Add New → Project**
3. Import your GitHub repo `barikaricky/bogu`
4. Set:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Add **Environment Variable**:
   - `VITE_API_URL` = `https://your-backend-url.onrender.com/api`
   (Replace with your actual backend URL from Step 1)
6. Click **Deploy**

**Important — Add SPA Redirect:**
Create a file `frontend/vercel.json`:
```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

### Option B: Netlify

1. Go to [netlify.com](https://netlify.com), sign up / log in
2. Click **Add new site → Import existing project**
3. Connect GitHub repo `barikaricky/bogu`
4. Set:
   - **Base directory**: `frontend`
   - **Build command**: `npm run build`
   - **Publish directory**: `frontend/dist`
5. Add **Environment Variable**:
   - `VITE_API_URL` = `https://your-backend-url.onrender.com/api`
6. Deploy

**Important — Add SPA Redirect:**
Create a file `frontend/public/_redirects`:
```
/*    /index.html   200
```

### Option C: Render Static Site

1. On Render, click **New → Static Site**
2. Connect GitHub → `barikaricky/bogu`
3. Set:
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Publish Directory**: `dist`
4. Add rewrite rule: `/*` → `/index.html` (status 200)
5. Add env var `VITE_API_URL` pointing to your backend

---

## Step 3: Set Your Custom Domain (Optional)

If you have a domain (e.g. `staff.bogudiagnostics.com`):

1. In your hosting dashboard (Vercel/Netlify/Render), go to **Settings → Domains**
2. Add `staff.bogudiagnostics.com`
3. Update your DNS records as instructed (usually a CNAME record)
4. Enable HTTPS (automatic on all platforms)

> **Note:** PWA install prompts ONLY work on HTTPS. All the platforms above provide free HTTPS automatically.

---

## Step 4: Update Backend CORS

After deploying, add your frontend URL to the CORS whitelist in `backend/server.js`:

```js
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:3000',
    'https://bogudiagnostics.com',
    'https://your-frontend-url.vercel.app',  // ← add this
    'https://staff.bogudiagnostics.com',      // ← if using custom domain
  ],
  credentials: true
}));
```

---

## Step 5: Install the App on Devices

Once deployed on HTTPS, staff can install the dashboard as an app:

### Android (Chrome / Edge / Samsung Internet)
1. Open the dashboard URL in Chrome
2. A green **"Install BOGU Staff"** banner appears at the bottom
3. Tap **Install**
4. The app appears on the home screen with the BOGU icon

### iPhone / iPad (Safari)
1. Open the dashboard URL in **Safari**
2. A banner appears with instructions
3. Tap the **Share** button (square with arrow)
4. Scroll down and tap **"Add to Home Screen"**
5. Tap **Add**

### Windows / Mac / Linux (Chrome / Edge)
1. Open the dashboard URL in Chrome or Edge
2. Click the **Install** icon in the address bar (or the banner)
3. Click **Install**
4. The app opens in its own window like a native app

### Alternative: Address Bar Install
On Chrome/Edge desktop, look for the install icon (⊕) in the address bar on the right side.

---

## How It Works

| Feature | Detail |
|---------|--------|
| **Start page** | `/dashboard/login` — the login screen with page loader |
| **Offline support** | Cached app shell with offline fallback page |
| **Auto-updates** | Service worker updates automatically when you deploy |
| **Install banner** | Shows on login page and dashboard, dismissible for 7 days |
| **Runs standalone** | No browser address bar — looks like a native app |

---

## Environment Variables Summary

| Variable | Where | Value |
|----------|-------|-------|
| `MONGODB_URI` | Backend | Your MongoDB Atlas connection string |
| `JWT_SECRET` | Backend | A long random secret |
| `VITE_API_URL` | Frontend | `https://your-backend.onrender.com/api` |

---

## Quick Checklist

- [ ] Backend deployed with MongoDB connected
- [ ] Frontend deployed with `VITE_API_URL` pointing to backend
- [ ] SPA redirect configured (`vercel.json` or `_redirects`)
- [ ] Backend CORS updated with frontend URL
- [ ] HTTPS enabled (automatic on Vercel/Netlify/Render)
- [ ] Open dashboard URL on phone → Install banner appears
- [ ] Test login works
- [ ] Test installing as app on phone
