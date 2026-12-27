# EchoGifts

EchoGifts is an AI gift finder for India. It learns what someone likes, then suggests products and experiences that suit them, the occasion and the budget.

- **Live app:** https://gifting-kappa.vercel.app (choose **Continue as a guest** to try it without an account)
- **Demo video:** https://www.loom.com/share/a7168c3f34e34dd189e35d2e3a87c42e
- **Product document:** [PRD.md](PRD.md)

## The problem

People often know the occasion and the budget, but not what the other person would enjoy. Asking them can spoil the surprise.

## What it does

1. **Start with the person.** Add their interests, what to avoid, the occasion and a budget.
2. **Ask without spoiling it.** Share a quick This or That quiz link. They don't need to log in, and they never see the budget or gift ideas.
3. **Get four ideas.** Each has a price range and a reason it suits them.
4. **Refine and remember.** Ask for changes in chat, then log how the gift went.

## How it is built

| File | What it does |
|---|---|
| `index.html`, `site.css` | Homepage |
| `app.html` | The app (React) |
| `login.html`, `auth.js`, `supabase.js` | Accounts, using Supabase |
| `api/suggest.js` | Sends requests to Google Gemini and keeps the API key on the server |
| `api/config.js` | Gives the login page its public settings |

It runs on Vercel with no build step. Settings needed in Vercel: `GEMINI_API_KEY`, `SUPABASE_URL` and `SUPABASE_ANON_KEY`.

## Status

This is a working prototype. The app works in guest mode. Account sign-in is still being set up.
