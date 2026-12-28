# Moving tristravels.com to Firebase App Hosting

The site runs unchanged on App Hosting. `apphosting.yaml` (repo root) holds every setting;
secret values go into Cloud Secret Manager with the commands below — never into the file.

Run the commands from the project folder. `npx firebase-tools` works without installing anything.

## 1. Firebase console (once)

1. Open console.firebase.google.com → project **tristravels-b3478**.
2. Upgrade to the **Blaze** plan (Spark → Upgrade). A card is required.
3. Google Cloud console → **Billing → Budgets & alerts** → add a budget (e.g. ₹500/month) so you're emailed before any surprise.

## 2. Log in

```
npx firebase-tools login
```

## 3. Create the backend (connects GitHub)

```
npx firebase-tools apphosting:backends:create --project tristravels-b3478
```

Answer the prompts:
- **Region:** the one closest to India in the list.
- **Repository:** the TrisTravels GitHub repo (it asks you to install the Firebase GitHub app).
- **Root directory:** `/`
- **Live branch:** `main` — every push to `main` then deploys automatically.
- **Backend name:** `tris-web`

The first build may run before the secrets exist; that's fine — step 5 triggers a fresh one.

## 4. Add the secrets

Each command asks for the value — paste it from your `.env` (no quotes) and say **yes** when it
offers to grant access to the `tris-web` backend.

```
npx firebase-tools apphosting:secrets:set FIREBASE_PRIVATE_KEY --project tristravels-b3478
npx firebase-tools apphosting:secrets:set CLOUDINARY_API_SECRET --project tristravels-b3478
npx firebase-tools apphosting:secrets:set RAZORPAY_KEY_SECRET --project tristravels-b3478
npx firebase-tools apphosting:secrets:set GMAIL_APP_PASSWORD --project tristravels-b3478
npx firebase-tools apphosting:secrets:set CRON_SECRET --project tristravels-b3478
```

- `FIREBASE_PRIVATE_KEY`: paste the whole value between the quotes, `\n`s included — the site converts them.
- `GMAIL_APP_PASSWORD`: the **new** App Password.
- `CRON_SECRET`: any long random text, e.g. from `node -e "console.log(require('crypto').randomUUID())"`.
  Keep a copy — step 7 needs it.

If a secret was set before the backend existed:
`npx firebase-tools apphosting:secrets:grantaccess NAME --backend tris-web --project tristravels-b3478`

## 5. Deploy

Push to `main`, or Firebase console → **App Hosting → tris-web → Rollouts → Create rollout**.
The site then answers at its `….hosted.app` address (shown on the backend page).

## 6. Before switching the domain

1. **Authentication → Settings → Authorized domains** → add the `….hosted.app` address, so
   Studio login works on it. (`tristravels.com` should already be listed — check.)
2. Test on the `….hosted.app` address: Studio login, a journey page, the Craft My Journey form
   (an enquiry email should arrive), a test booking, a Studio image upload.

## 7. Daily balance reminders

Vercel used to call `/api/cron/balance-reminders` every day at 03:00 UTC. On Firebase, add a
Cloud Scheduler job (Google Cloud console → **Cloud Scheduler → Create job**):

- **Frequency:** `0 3 * * *` (timezone UTC — same as before)
- **Target:** HTTP, **GET** `https://tristravels.com/api/cron/balance-reminders`
- **Header:** `Authorization: Bearer <your CRON_SECRET>`

## 8. Point the domain

App Hosting → **tris-web → Settings → Domains → Add custom domain** → `tristravels.com`, then
`www.tristravels.com`. Firebase shows the DNS records to add; at your domain registrar,
replace the Vercel records with them. It works within minutes to 48 hours, and Firebase
issues the HTTPS certificate itself.

Razorpay's webhook and Google sign-in keep working, because the domain stays the same.

## 9. After the switch

- Watch **App Hosting → Logs** for errors the first day.
- Remove the Vercel project, or leave it paused — once DNS points at Firebase, Vercel gets no traffic.
- `vercel.json` (the old cron config) can be deleted when you no longer need Vercel.
