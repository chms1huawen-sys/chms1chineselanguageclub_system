# Public Website Audit, 2026-10-30

## Scope and evidence

- Cloudflare public home, article and about pages: Edge headless, 1440x1000 and 390x844.
- Vercel member login: same two viewport sizes. No real account or finance records used as test data.
- Baseline: no horizontal overflow, broken loaded images or JavaScript errors on sampled pages.
- Privacy preferences exist after JavaScript loads. Their absence from static HTML does not mean they are missing from the working page.
- Desktop category controls were still 28x34 before publishing the queued 44x44 fix.
- Sharing metadata was incorrectly localized by a global public-media URL replacement.
- Article metadata without a manual summary used the generic club introduction.
- Static article return links always went to activities, regardless of content type.
- Static footer omitted the copyright line already present in the interactive footer.

## Changes

- Localize browser image src attributes only; retain absolute social and structured-data image URLs.
- Add image alternative text and large-image Twitter card metadata.
- Use the manual summary first, otherwise a bounded plain-text excerpt of the article. Homepage introduction remains unchanged.
- Return articles to their appropriate content section.
- Include the existing club copyright line in static HTML.
- Finish the queued owner-only leave deletion policies and role-change permission-reset release.

## Drafts requiring owner confirmation, not published

Suggested copyright wording:

> Copyright 2026, CHMS1 Chinese Language Club. Articles and photographs belong to their respective rights holders.

Suggested content-use page topics:

- Sharing original links is welcome.
- Obtain the relevant rights holder's permission before reproducing or adapting material.
- Identify the author and source when permission is granted.
- Contact chms1huawen@gmail.com for attribution corrections, image removal requests or rights concerns.

Privacy-policy content must accurately distinguish optional public visit statistics, essential browser storage, membership authentication and the infrastructure providers' own processing. Do not promise that the entire website never processes IP addresses merely because the optional statistics feature does not store them.

## Remaining limits

- WhatsApp preview caching and the actual WhatsApp client must be checked by the owner after release; HTTP success alone does not prove a preview refreshed.
- Homepage carousel contains multiple h1 elements. This is a semantic cleanup candidate, not evidence of a ranking penalty; preserve its established appearance when adjusting it.
- A complete signed-in role matrix is not validated by the public/login smoke test. Database fixture tests cover role reset, leave ownership and finance isolation.
- Social account ownership, publication/photo consent and copyright ownership require the club's confirmation.
