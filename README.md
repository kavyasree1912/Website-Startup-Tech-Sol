# Startup Tech Solutions

Full-stack web application for **Startup Tech Solutions** (`Transforming Ideas Into Digital Success`), built with React, Vite, TypeScript, Tailwind CSS, Express, and SQLite.

## Key Features

- **Service Catalog (13 Services):** Full-Stack Web Development, Mobile Apps, ERP Systems, AI Solutions, E-Commerce, US LLC Creation, Client Advertising, Review Management, Google Business Profile & Local SEO, Video Editing with Real Human, UGC and Presentation Ads with AI, Human Presentation Video Ads, and Graphic Design & Brand Collaterals.
- **Direct WhatsApp Enquiry Routing:** Service, Pricing, Portfolio, About, and Contact enquiries route directly to WhatsApp (`+91 8688450435`).
- **Careers Portal & Email Applications:** Job listings with resume upload and automated email notifications via Nodemailer (`Startuptechsolution.in@gmail.com`).
- **Portfolio, Blog, Testimonials & Admin Dashboard:** Filterable case studies, engineering insights, client reviews with Google Review link integration, and JWT-protected admin management.
- **Deployment Ready:** Configured for Node.js full-stack hosting (`server.ts`), **Vercel** (`vercel.json` + `api/index.ts`), and **Netlify** (`netlify.toml` + `netlify/functions/api.ts`) with static catalog fallback for static-only hosts.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Lucide Icons
- **Backend:** Express.js, `better-sqlite3`, JWT (`jsonwebtoken`), `bcryptjs`, `nodemailer`
- **Serverless Adapters:** Vercel (`api/index.ts`) and Netlify Functions (`netlify/functions/api.ts`)

---

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Update `.env` values as needed (for example `JWT_SECRET`, `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_PORT`).

3. **Start the development server (port 3000):**
   ```bash
   npm run dev
   ```

4. **Type-check & build for production:**
   ```bash
   npm run lint
   npm run build
   ```

5. **Run the production Node server:**
   ```bash
   NODE_ENV=production npm start
   ```

---

## Push to Git (GitHub / GitLab / Bitbucket)

1. Create a new empty repository on GitHub (or your Git provider).
2. From the project root folder, run:
   ```bash
   git init
   git branch -M main
   git add .
   git commit -m "Initial commit: Startup Tech Solutions web app"
   git remote add origin <YOUR_REPOSITORY_URL>
   git push -u origin main
   ```

---

## Deploy to Vercel

This project includes `vercel.json` and `api/index.ts` so both the frontend (`dist/`) and `/api/*` backend routes work on Vercel.

### Option A: Deploy via Git (Recommended)
1. Push your code to GitHub using the steps above.
2. Go to [vercel.com/new](https://vercel.com/new) and import your repository.
3. Vercel will automatically detect `vercel.json` (`outputDirectory: dist`).
4. Add environment variables in **Project Settings -> Environment Variables** (at minimum `JWT_SECRET`, and optionally `SMTP_*` for live career emails).
5. Click **Deploy**.

### Option B: Deploy via Vercel CLI
```bash
npm install
npx vercel login
npx vercel --prod
```

---

## Deploy to Netlify

This project also includes `netlify.toml` and `netlify/functions/api.ts`:
```bash
npm install
npx netlify-cli login
npx netlify-cli deploy --prod
```
Or connect your Git repository in the Netlify dashboard—Netlify will automatically use `netlify.toml`.

---

## Project Structure

```text
├── api/                  # Vercel serverless Express entrypoint
├── netlify/functions/    # Netlify serverless Express entrypoint
├── public/               # Static images, _redirects, robots.txt, sitemap.xml
├── server/               # Express routes, SQLite schema/seeds, auth, email
├── src/                  # React frontend (components, pages, services, static catalog)
├── netlify.toml          # Netlify build & function routing config
├── vercel.json           # Vercel build & function rewrite config
├── server.ts             # Express + Vite full-stack server entrypoint
└── .env.example          # Environment variable template
```
