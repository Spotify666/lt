# Mouryaila — portfolio with shareable ordered views

Live: https://mouryaila.vercel.app

The Linktree portfolio as a fast, dark, minimal site, plus shareable links that put the work a client cares about first.

- `/` is the main site in the default order.
- `/<keyword>` (for example `/real-estate`) is the same site with the chosen sections and pinned works first; everything else follows.
- `/admin` is password protected: create views, reorder and rename items, hide works, add new ones, sync new links from Linktree, edit the name and role.

## Setup on Vercel

1. Environment variable `ADMIN_PASSWORD` is the admin password.
2. A Vercel Blob store connected to the project provides `BLOB_READ_WRITE_TOKEN`. All content and views are saved there as one private JSON file.

Without Blob (local development) data is saved to `.data/site.json`. The first run starts from `lib/seed.json`, imported from linktr.ee/mouryaila.

## Develop

```bash
npm install
ADMIN_PASSWORD=dev npm run dev
```
