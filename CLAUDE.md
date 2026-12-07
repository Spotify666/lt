# Project workflow

- When a change is ready, always merge it into `main` and push `main`. Vercel project `mouryaila` deploys `main` to production automatically.
- After pushing, confirm the production deployment is live and give the user the link: https://mouryaila.vercel.app
- Content and views live in a private Vercel Blob store (`portfolio/site.json`); never commit secrets. `ADMIN_PASSWORD` is set in Vercel by the owner.
