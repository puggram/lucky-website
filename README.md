# Lucky website

Run `npm start` (Node 22.13 or newer) and open http://127.0.0.1:4391.

- `js/data.js` holds every pack and all the Khmer text. English page text is in `index.html`.
- The form saves to `data/leads.sqlite`. Set `LUCKY_DB_PATH`, `HOST` and `PORT` when you deploy, and serve it over HTTPS.
- Read requests: `sqlite3 -header -column data/leads.sqlite "SELECT * FROM requests ORDER BY received_at DESC"`
- The server does not send email or Telegram alerts yet.
- Videos are listed in `js/data.js` (`VIDEOS`). View counts were copied from Facebook on 22 December 2026 and do not update by themselves.

## GitHub Pages

The live site is https://puggram.github.io/lucky-website/ and updates when `main` changes. Pages can't run `server.mjs`, so on a `github.io` address the form saves nothing. It writes the visitor's message, and they paste it into Messenger at m.me/LuckySausage.

## Folders

- `index.html`, `css/`, `js/`, `img/`: the site
- `server.mjs`: serves the site and saves form requests
- `data/`: customer requests. Created on first run and never committed.
