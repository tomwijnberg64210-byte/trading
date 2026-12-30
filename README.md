# Trading journal

A phone-friendly trading journal. It is plain HTML, CSS and JavaScript with no build step, hosted on GitHub Pages.

Trades are stored in Supabase behind a login, never in this repository. `config.js` holds only the public Supabase address and publishable key. Never add a secret or service_role key here.

When you change a file, raise `NAME` in `sw.js` so that phones drop the old saved copy.

A view-only link (`#view=<code>`) opens the journal without a login. The code is made and kept in Supabase, never here. The database function `read_share` and the edge function `shared-shot` only read, and only with a code that is switched on.
