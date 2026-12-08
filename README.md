# NEXORA MARKET

**NEXORA MARKET** is a production-ready curated online marketplace connecting shoppers with verified original brands and sellers. Store visitors browse, search, filter, save items to their local wishlist, and click **Buy Now** to complete purchases directly on the original seller's official website.

Only the authorized marketplace owner/admin can add, edit, or delete products, categories, and site settings via the protected Admin Console (`/admin`).

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend & SEO Server**: Node.js + Express (`server.ts`) serving `/api/health`, `/sitemap.xml`, `/robots.txt`, and SPA fallback
- **Database & Auth & Storage**: Firebase Authentication, Cloud Firestore, Firebase Storage, and hardened `firestore.rules` / `storage.rules`

---

## Firestore Database Structure

Defined in `firebase-blueprint.json` and enforced on the server by `firestore.rules`:

- `products/{productId}`: Full product metadata, pricing (`regularPrice`, `salePrice`), image URLs, `sellerUrl` (`http://` or `https://`), `specifications` map, `tags`, `availability`, `featured`, `isTrending`, `isNewArrival`, and server timestamps.
- `categories/{categoryId}`: Editable marketplace categories (`name`, `slug`, `description`, `displayOrder`).
- `siteSettings/global`: Storefront name, tagline, announcement text, support email, currency (`USD` | `EUR` | `GBP`), and promotional hero slides.
- `adminAllowlist/{uid}`: Explicit allowlist of authorized admin accounts (readable and writable only by verified admins).
- `newsletterSubscribers/{subscriberId}`: Write-only public newsletter signups; readable only by verified admins.

---

## Security & Admin Authorization Setup

1. **Server-Side Enforcement**: All write operations on `products`, `categories`, `siteSettings`, and `adminAllowlist` are strictly enforced in `firestore.rules` and `storage.rules` using `request.auth.token.email_verified == true` and allowlist/owner checks.
2. **No Public Admin Registration**: Public visitors cannot sign up as administrators.
3. **Enabling Email/Password Sign-In (Optional alongside Google Sign-In)**:
   - Google Sign-In works immediately out of the box.
   - To also use Email & Password login + Password Reset at `/admin`:
     1. Open [Firebase Console](https://console.firebase.google.com/) and select your project.
     2. Navigate to **Authentication → Sign-in method**.
     3. Enable **Email/Password** and click **Save**.
     4. Under **Authentication → Users**, click **Add user** for your authorized owner email and verify the email address.
4. **Deploying Storage Rules**:
   - Firestore rules are deployed automatically (`firestore.rules`).
   - Deploy `storage.rules` via Firebase CLI (`firebase deploy --only storage`) or copy `storage.rules` into **Firebase Console → Storage → Rules** so product image uploads work in production.

---

## Local Installation & Running

1. Install dependencies:
   ```bash
   npm install
   ```
2. Verify `.env.example` variables if deploying to custom hosting (`APP_URL`, `PORT`).
3. Run unit & security rules tests:
   ```bash
   npx --yes tsx --test src/utils/catalogLogic.test.ts
   npx --yes tsx --test firestore.rules.test.ts
   npx eslint firestore.rules
   ```
4. Start the development server on port `3000`:
   ```bash
   npm run dev
   ```
5. Build for production:
   ```bash
   npm run build
   npm start
   ```

---

## Publishing Checklist

1. Confirm `firebase-applet-config.json` matches your provisioned Firebase project.
2. Sign in at `/admin` with the authorized owner account and click **Sync Starter Catalog to Firestore** (or add your own products and categories directly).
3. Verify `storage.rules` is active in Firebase Console → Storage → Rules.
4. Run `npm run lint` and `npm run build` with zero errors before publishing.
