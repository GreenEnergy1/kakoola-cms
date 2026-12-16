# Kakoola CMS API integration

This repository is being prepared for a Cloudflare Workers API. The Worker and domain are not deployed yet, so the admin interface does not make live requests by default.

## Runtime configuration

Set `apiBaseUrl` in `js/config.js` to the Worker origin when it exists. Keep the API origin separate from the future public delivery hosts:

- API: Worker origin initially; later `https://api.kakoolahighschool.ac.ug`
- Documents: later `https://cdn.kakoolahighschool.ac.ug`
- Images: later `https://media.kakoolahighschool.ac.ug`

Do not put secrets or service credentials in this public repository. The CMS is a browser application; authorization must be enforced by the Worker on every protected request.

## Transport conventions

- API prefix: `/api/v1`
- Requests use JSON unless a `FormData` upload is supplied.
- Requests include browser credentials for a future secure session-cookie implementation.
- The Worker must return JSON errors with a useful `message` where possible.
- Configure CORS for the exact CMS origin(s), including preflight handling. Credentialed CORS must return the explicit allowed origin, not `*`.
- Use secure, HttpOnly session cookies. Do not store administrator session tokens in localStorage.
- Mutating requests must be protected against CSRF where cookie authentication is used.
- The Worker must verify permissions server-side; frontend checks are only for presentation.

## Endpoint map (proposed v1 contract)

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/auth/login` | Start administrator session |
| POST | `/auth/logout` | End administrator session |
| GET | `/auth/me` | Current administrator and effective permissions |
| GET, POST | `/blog` | List and create blog posts |
| GET, PATCH, DELETE | `/blog/:blog_id` | Read, edit and remove a blog post |
| POST | `/blog/:blog_id/publish` | Publish a blog post and initiate Netlify build |
| GET, POST | `/events` | List and create homepage event-card records |
| GET, PATCH, DELETE | `/events/:event_id` | Read, edit and remove an event |
| GET, POST | `/gallery` | List gallery records and upload images |
| GET, PATCH, DELETE | `/gallery/:img_id` | Read, edit and remove a gallery image |
| GET, POST | `/downloads` | List resources and upload a document |
| GET, PATCH, DELETE | `/downloads/:file_id` | Read, edit and remove a resource |
| GET | `/applications` | Privileged application listing |
| GET, PATCH | `/applications/:application_id` | Read/update an application |
| GET, POST | `/staff` | List and create staff records |
| GET, PATCH, DELETE | `/staff/:staff_id` | Read, edit and remove a staff record |
| GET, POST | `/administrators` | List and create administrator records |
| GET, PATCH, DELETE | `/administrators/:staff_id` | Read, edit and remove administrator access |
| GET, POST | `/roles` | List and create role definitions |
| GET, PATCH, DELETE | `/roles/:role` | Read, edit and remove a role definition |

These routes are the frontend integration contract, not a claim that the Worker already exists. Confirm request/response field shapes against the implemented Worker before enabling page actions.

## Media response expectations

The gallery upload endpoint should accept multipart form data. The Worker validates the upload, creates thumbnail and full-size AVIF and WebP variants, writes the variants to R2, and only then writes the gallery record to D1. The original upload should be discarded only after all four variants are confirmed stored.

The gallery API should return the media delivery URLs or stable object references for all variants. The future media host is `media.kakoolahighschool.ac.ug`.

The downloads upload endpoint should return the document's metadata and preview/download delivery references. The future document host is `cdn.kakoolahighschool.ac.ug`. Private application reports must never be exposed through public download routes.

## Public-site integration boundaries

- Blog publication triggers a Netlify build so article HTML and SEO metadata are generated.
- Events are records rendered as cards on the homepage; they do not have individual event pages.
- Gallery records and image variants are retrieved live through the Worker/media host.
- Downloads are retrieved live through the Worker; the public downloads page previews supported files and offers a separate download action.
- Applications and administrator data are private and must not be included in public build output.

## Current status

The browser-side transport and resource clients are scaffolding only. No endpoint calls are made until a page invokes a client method, and no endpoint base URL is configured yet.
