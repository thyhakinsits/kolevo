KOLEVO logo, favicon and Supabase email template assets

Changes:
- Restored the existing inline KOLEVO brand mark as reusable SVG/PNG assets.
- Added favicon.svg, favicon.ico, 16px/32px PNG favicons and 180px Apple touch icon.
- Updated favicon references in index.html, app.html, login.html and register.html.
- Added three ready-to-paste Supabase HTML email templates under supabase/email-templates/.

Important deployment order:
1. Commit and deploy these project files to the existing KOLEVO Vercel project.
2. Confirm https://kolevo.vercel.app/assets/brand/kolevo-logo.png opens publicly.
3. Only then paste the HTML bodies (not the Subject: line) into the matching Supabase Auth email templates.
4. Supabase templates are configured in the Supabase dashboard; changing project files does not automatically update those dashboard templates.

The current archive did not contain a separate official logo file or the referenced assets/brand favicon files.
The favicon/email logo were therefore generated from the existing inline KOLEVO brand-mark SVG already present in index.html. No new symbol was invented.
