# Saurab Gautam portfolio

A Next.js portfolio with a Supabase-backed CMS. The original Stitch HTML, screenshots and design guide are in [stitch_executive_marketing_portfolio_website](./stitch_executive_marketing_portfolio_website/). Vercel serves the Next.js routes from the repository root.

## Connect Supabase

1. Open the [Supabase dashboard](https://supabase.com/dashboard), open your portfolio project and click **Connect**. Copy the Project URL and publishable key. In **Project Settings → API Keys**, copy a server-side secret key.
2. Install Node.js 22. Open Terminal in the folder containing this README, then run:

   ```sh
   npm ci
   cp .env.example .env.local
   openssl rand -hex 32
   ```

   Open `.env.local` in your editor and fill in the variables below. Keep this file on your machine.

   | Variable | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL from **Connect** |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key from **Connect** |
   | `SUPABASE_SECRET_KEY` | Server-side secret key from **API Keys**. It is used only on the server for validated inquiries and published file delivery. |
   | `CONTACT_RATE_LIMIT_SECRET` | The random value printed by OpenSSL. Keep the same value across deployments of the same environment. |
   | `SITE_URL` | `https://saurab.connectifisolutions.com.np` for production. Use the preview or local origin when testing separately. |

3. Apply the migrations from the repository root. Replace `YOUR_PROJECT_REF` with the project reference shown in your Supabase dashboard URL. The CLI opens a browser for sign-in. Enter the database password if prompted.

   ```sh
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push
   ```

   The migrations create the database tables, Row Level Security policies, a private storage bucket and the initial site content. Use a dedicated Supabase project for this portfolio. Run migrations through the CLI so Supabase can track which files were applied.

4. Open **Authentication → Sign In / Providers**. Disable **Allow new users to sign up** and **Allow anonymous sign-ins**. Keep Email enabled. Set the Site URL under **Authentication → URL Configuration** to the production domain.
5. In **Authentication → Users**, choose **Add user → Create new user**. Enter the administrator email and set a strong unique password. Confirm the email for this account if the dashboard offers that option. Copy the new user's UUID.
6. Open **SQL Editor → New query**. Replace `PASTE_USER_UUID` with that user's UUID, then run:

   ```sql
   insert into public.admins (user_id)
   values ('PASTE_USER_UUID')
   on conflict do nothing;
   ```

   The UUID identifies the administrator account. To revoke admin access, delete its row from `public.admins` in the SQL Editor. Keep the administrator password in your password manager.

7. Run `npm run dev`. Visit [http://localhost:3000](http://localhost:3000) and sign in at [http://localhost:3000/admin](http://localhost:3000/admin).

## Edit content and review the import

- **Site content** edits Home, Work, Contact, the shared navigation and the footer. Click text, links or images in the live preview to open the corresponding fields. You can also search for a phrase or browse all fields by section. Switch between wide and phone previews and open the published page in a separate tab. Upload or replace an image beside its existing preview, then save the page.
- **Case studies** contains the six original projects. Review each summary and result, then choose **Published** and save. Five projects start with summaries only. Use **Draft** to unpublish or **Archived** to retire a study. Published changes appear on the next request. Use the project form for the showcase image, key stats, details, formatted challenge and solution, galleries, video links, results and testimonial. Open **Original case study sections** or **Original Work listing card** to edit additional content from the import.
- **Media** accepts JPEG, PNG, WebP, GIF and PDF up to 4 MB. Upload files privately, then select **Make public** for files intended for the website. Copy the public URL into the page or case study. Making a file private removes access on the next request. A file already downloaded by a visitor remains in their possession. Keep draft attachments private until ready to publish.
- Upload or replace the résumé under **Site content → Booking and résumé → Résumé PDF**. The links appear after saving a selected PDF. Replace the homepage portrait under **Site content → Home** using the **Homepage portrait** upload field. Inline uploads stay private until published content uses them. The inline Media picker reuses public or pending files. Image fields that use cropping offer crop positioning and wide and phone previews.
- **Booking and résumé** also controls the Cal.com URL. The initial URL is `https://cal.com/saurab-iw2gqe`.
- **Inquiries** lists the submissions recorded by the contact form. Admins can mark them read, archive them or permanently delete them. After a submission is saved in the CMS inbox, the visitor can open a prefilled WhatsApp message and send it to Saurab. The app applies an IP-based submission limit and keeps only a keyed fingerprint for throttling.

The Work and Home designs contain supplied claims. Review the copy and confirm the figures before taking the site public. Use a separate Supabase project for review if you need to test publishing, inquiry deletion or account changes without affecting production.

## Drafts and sections

- Site pages and case-study edits autosave privately while their forms are open. Use the preview toggle to compare with the saved version. Use **Draft and version history** to restore an earlier version into the editor, then publish after checking it.
- In the site preview, open **Page sections** to insert a text section, testimonial, result, or contact call to action. Choose a section to focus its fields. Sections can move within their containing layout, and regular sections can be duplicated or hidden. Sections containing a main heading or functional form/listing are protected from hiding and duplication.
- Apply `20261206000100_cms_history.sql` before deploying this CMS version. It adds private draft and revision history, attaches staged media when content is published, and permits the two new inquiry categories alongside historical ones.

## Vercel deployment

1. In [Vercel](https://vercel.com/new), import `bangerz34/portfolio` from GitHub. Use **Next.js** and the repository root. Select Node.js **22.x**.
2. Under **Environment Variables**, enter the five values above. Choose **Production** for the production Supabase project. Enter staging values for **Preview** if you use previews. Keep the server secret and rate limit secret out of any `NEXT_PUBLIC_` variable.
3. Deploy and open the generated `.vercel.app` URL first. Complete the checklist below with your real Supabase project.
4. When ready to launch, open **Project → Settings → Domains** and add `saurab.connectifisolutions.com.np`. Vercel displays the record to add at the DNS provider for `connectifisolutions.com.np`. Have the DNS administrator add the exact record Vercel provides after approving the change. Existing records for the parent domain should remain in place. Once Vercel verifies the domain and issues HTTPS, check canonical URLs and `/sitemap.xml` on the new domain.

[Supabase migrations](https://supabase.com/docs/guides/deployment/database-migrations) · [Supabase Auth settings](https://supabase.com/docs/guides/auth/general-configuration) · [Vercel settings and custom domains](https://vercel.com/academy/vercel-foundations/vercel-settings)

## Verification and maintenance

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

The automated database test runs the actual SQL migrations in embedded PostgreSQL with test definitions for Supabase-managed Auth and Storage schemas. It exercises anonymous access, non-admin access, publishing and unpublishing, private media, inquiry access and throttling. Use the deployed preview to verify the hosted services and browser flows.

- In a private browser window, open `/admin`. Confirm you are redirected to sign in. With test accounts, check a wrong password, a valid account without an admin row, and a valid administrator sign-in. Confirm public signup is disabled in the hosted Auth settings.
- Publish one test case study. Open Work, its individual URL and `/sitemap.xml` in the private window. Switch the study to Draft and confirm it disappears from Work and the sitemap and returns 404. Repeat for Archived if needed.
- Upload a non-sensitive test PDF. After making it public, open its file URL in the private window. Make it private again and confirm the URL returns 404.
- Submit a labeled test inquiry. Confirm success appears only after the record is saved and that it appears in the signed-in CMS. Verify the anonymous Data API cannot read inquiries. Archive or delete the test record.
- On desktop and mobile, check the Work filters, navigation, images, résumé download and the external Cal.com booking link.

Use new migration files for schema changes after deployment. Edit live content in the CMS. If configuration changes, redeploy so Vercel applies the updated environment variables.
