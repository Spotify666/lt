# Project workflow (owner's standing instruction: do this automatically, no need to ask)

When a change is ready:
1. Commit on the working branch, then push it to `main` too: `git push origin HEAD:main`.
2. Make it live: if the push to `main` does not create a **production** deployment on Vercel project
   `mouryaila` (team `team_xU30BE6ZxILV5Lt3LijLRbjy`, project `prj_DTHFevJRguPAOriY2hlNqrNJ4Yeu`),
   trigger one with the Vercel MCP `create_deployment` (target `production`, gitSource github
   `Spotify666/lt` ref `main`).
3. Wait until it is READY, check https://mouryaila.vercel.app responds, and give the owner that link.

Notes
- Content and views live in a private Vercel Blob store (`portfolio/site.json`), not in git.
- The admin code lives only in the Vercel env var `ADMIN_PASSWORD` (sensitive). Never put it in the repo, which is public.
