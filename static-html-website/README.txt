37th Jalsa Salana Uganda 2027 — Static HTML, CSS & JS Website
================================================================

This folder contains the complete, zero-build static website built with
pure HTML5, CSS3, and modular vanilla JavaScript.

How to Host (Zero Build Tools or Server Config Required):
1. Upload the entire contents of this folder to ANY static web host:
   - cPanel / Shared Hosting (`public_html/`)
   - Netlify Drop (drag & drop this folder onto app.netlify.com/drop)
   - GitHub Pages
   - Cloudflare Pages
   - Firebase Hosting
   - Amazon S3 / Nginx / Apache
2. No Node.js server, no Render config, and no environment variables are needed.

Database & Organizer Access:
- Delegate registrations submit directly to the hosted Firebase Firestore database.
- Verified organizers (`aliayub.mta@gmail.com`) can sign in on the Registration page
  to view live submissions, check in delegates, delete entries, or export CSV.
  (Note: Firebase Auth/Firestore works over `http://` or `https://`, so test locally
  with `npx serve .` or `python3 -m http.server 8080` rather than `file://`.)
