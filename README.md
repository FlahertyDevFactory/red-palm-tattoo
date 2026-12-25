# red-palm-tattoo

Static site, no build step. Preview with `python3 -m http.server` and open http://localhost:8000.

- **Photos:** put the image in `images/` and add a line to `gallery.json` (newest first). `caption` and `link` (Instagram post URL) are optional.
- **Booking form:** sent by [Web3Forms](https://web3forms.com) to the address its access key was created for. To change the recipient, change it in Web3Forms or replace `access_key` in `index.html`.
- **Colors:** `admin.html` edits `theme.css`. Its "admin key" is a GitHub fine-grained token limited to this repository with *Contents: read and write*. Never commit the key; revoke it on GitHub if it leaks.

## Instagram sync

`.github/workflows/instagram.yml` copies the photos from [@red_palm_tattoo](https://www.instagram.com/red_palm_tattoo/) once a day; run it by hand from the Actions tab. Videos are skipped, and photos deleted on Instagram are removed here. Photos added to `gallery.json` by hand are kept, after the Instagram ones.

It needs two repository secrets (Settings > Secrets and variables > Actions):

- `INSTAGRAM_TOKEN`: from a Meta developer app with the Instagram API, under *API setup with Instagram business login > Generate token*, signed in as the account.
- `SECRETS_TOKEN`: a GitHub fine-grained token for this repository only with *Secrets: read and write*, used to store the renewed Instagram token. When it expires, make a new one.
