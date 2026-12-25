# Saad Bouferra — Portfolio workspace

## Local use

Install Node.js 18 or newer, then double-click start-site.cmd. The site opens at http://127.0.0.1:4173/ and the admin workspace at http://127.0.0.1:4173/admin.

Use the Writeups and Portfolio tabs to add, edit or delete entries. Profile controls the display name, introduction, biography and social links. Save changes in the editor to update the local site. When signed in locally, the homepage and article pages also show Edit and Delete controls.

Each writeup opens on its own page. In the writeup editor, add text, headings, images, code, lists or quotes as blocks. Use the buttons under a block to insert content immediately after it, and the arrows to reorder blocks. Image blocks accept uploads up to 3 MB with a caption and image description.

The local server writes content.json and content.js. Uploaded images are stored in media/. The generated content.js and media/ can also be published as a static site.

## View counts

The server counts one view per writeup per network address. It stores a keyed hash of the address rather than the address itself in .data/views.json. Repeated visits from the same address do not add views. Admin browsers are marked after signing in, and local-only mode excludes all local visits. On a public host, sign in to admin on each device you use to browse, or configure OWNER_IPS with your addresses. Shared networks can count as one visitor, and changing addresses can count as new visitors.

## Hosting

GitHub Pages serves static files. It cannot run the admin API or collect server-side view counts. A static deployment can show the portfolio and writeups, but edits must be committed and pushed from the generated files. For a live admin and live counts, host the Node server on a service with persistent storage and HTTPS.

For a public server, set HOST to 0.0.0.0, PORT to the hosting service's port, ADMIN_TOKEN to a long random secret of at least 24 characters, and DATA_DIR to a persistent private directory. Set COOKIE_SECURE=1 behind HTTPS. The admin login uses the token. Configure TRUST_PROXY=1 only if your hosting proxy supplies the client address as the last X-Forwarded-For value. Keep the data directory private and backed up. Public-mode content and uploaded media are stored in DATA_DIR.

Do not commit .data, secrets or environment files. The local server binds to 127.0.0.1 by default.
