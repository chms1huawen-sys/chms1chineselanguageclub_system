# Same-origin member entry

The public hostname remains https://chms1clc.org. Cloudflare continues serving public
pages from R2 and the CMS from D1. Fixed member HTML, member article views, manifest,
Firebase service worker and the public media gateway are fetched from the existing
Vercel source without redirecting the browser to that source.

Member page responses are private/no-store and noindex. No visitor cookies or bearer
credentials are sent to the HTML upstream. Supabase still validates member requests
directly; D1 member/admin APIs retain their bearer checks. This is not an open proxy.

The Supabase secure-upload and send-push-notification functions accept the exact
https://chms1clc.org origin alongside the legacy origin. Authentication, rate limits,
upload validation and recipient authorization are unchanged.

Old installed PWAs remain on their original origin. Their updated member interface
offers a new-site link. On the new domain the install prompt is offered when supported,
with manual Safari/Android instructions otherwise. Sessions and notification consent
are origin-specific: users must sign in on the new domain and enable push there.
Do not remove legacy Vercel domains until installed-app migration is validated.

Acceptance: public home/member entry; new-domain login and logout; member-only article
extras and Drive link; admin permission denial; manifest/service-worker scope; upload
and push preflight; desktop/mobile appearance. Actual sign-in and device push must be
checked with an authorized human session, not claimed from anonymous HTTP results.

Rollback: revert the member route dispatch in cloudflare/public-preview/worker.js and
redeploy the Worker to restore the previous redirects. Keep the original Vercel origin.
No database or R2 content is removed by this migration.
