# JARVIS Visitor Analytics setup

The JARVIS analytics panel uses Google Analytics 4 (GA4) and the free GA4 Data API. It does not fabricate or estimate visitor counts.

## 1. Create or select a GA4 property

1. Open Google Analytics and create/select the QuickToolBox GA4 property.
2. Add a Web data stream for `https://quicktoolbox-bd.vercel.app`.
3. Copy its Measurement ID (format: `G-XXXXXXXXXX`).
4. Copy the numeric GA4 Property ID from Admin > Property details.

## 2. Enable read-only reporting

1. In Google Cloud Console, select/create a project and enable **Google Analytics Data API**.
2. Create a service account and a JSON key.
3. In GA4 Admin > Property access management, add the service-account email with **Viewer** role.
4. Keep the private key secret. Never commit the JSON key or private key to GitHub.

## 3. Configure Vercel environment variables

Add these variables to the QuickToolBox Vercel project. Use Preview first, then Production only after the PR is approved and merged:

- `NEXT_PUBLIC_GA4_MEASUREMENT_ID`: the Web stream Measurement ID (public).
- `GA4_PROPERTY_ID`: numeric property ID.
- `GA4_SERVICE_ACCOUNT_EMAIL`: service-account email.
- `GA4_SERVICE_ACCOUNT_PRIVATE_KEY`: the complete PEM private key; preserve line breaks or use escaped `\\n`.
- `ADMIN_EMAILS`: comma-separated Supabase account emails allowed to view the analytics API. Include only the site owner/admin.

Do not expose the service-account key in any `NEXT_PUBLIC_*` variable.

## 4. Consent and data

The tracker asks visitors for separate analytics consent. If they decline, no GA4 script or analytics cookies are loaded. The tracker sends page views and a `tool_open` event when a visitor opens a tool route. The dashboard reports GA4 active users, page views, sessions, and the most-opened tool routes for the last 7 or 30 days.

The dashboard API requires an authenticated Supabase user whose email is listed in `ADMIN_EMAILS`. The GA4 service account is read-only. This feature does not write to visitor records or change website content.

## 5. Data delay

GA4 reports may take time to appear after first setup. Historical data before the tracker and consent were enabled cannot be reconstructed by this feature.
