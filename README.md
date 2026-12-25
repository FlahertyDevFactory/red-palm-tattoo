# red-palm-tattoo

Static site, no build step. Preview with `python3 -m http.server` and open http://localhost:8000.

- **Photos:** put the image in `images/` and add a line to `gallery.json` (newest first). `caption` and `link` (Instagram post URL) are optional.
- **Contact form:** sent by [Web3Forms](https://web3forms.com) to the address its access key was created for. To change the recipient, change it in Web3Forms or replace `access_key` in `index.html`.
- **Colors:** `admin.html` edits `theme.css`. Its "admin key" is a GitHub fine-grained token limited to this repository with *Contents: read and write*. Never commit the key; revoke it on GitHub if it leaks.
