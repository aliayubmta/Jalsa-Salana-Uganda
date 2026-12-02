# Render deployment

This repository includes a Render Blueprint (`render.yaml`) for the Express app and its PostgreSQL database. The Blueprint uses Render's free plans for a temporary demo: the web service can sleep when idle, and the free database expires after 30 days. Do not use this database for important or long-term production data. Builds use the checked-in Bun lockfile.

## Create the demo

1. Push or merge this configuration to the GitHub branch you want Render to deploy.
2. In Render, choose **New → Blueprint**, connect this repository, and select `render.yaml`.
3. Before launch, add `FIREBASE_SERVICE_ACCOUNT` in the web service's environment settings as a secret containing the Firebase service-account JSON. It is needed for server-side Firebase Authentication. Never commit the JSON or paste it into source control.
4. Optionally add `GEMINI_API_KEY`, `RESEND_API_KEY`, and Cloudinary credentials if those integrations are used. Set `APP_URL` to the deployed URL if you want to override the URL derived from the request.
5. Apply the Blueprint. The start command creates/updates the PostgreSQL schema, then starts the server. Check `/api/health` after the first deploy.

For lasting hosting, upgrade the web service and replace the expiring free database with a paid persistent database before storing real registrations or other important data. Configure `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`, `SQL_ADMIN_USER`, and `SQL_ADMIN_PASSWORD` from that database's secure connection details.
