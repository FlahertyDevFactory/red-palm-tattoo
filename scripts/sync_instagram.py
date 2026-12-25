"""Copy the photos from the Instagram account into the site.

Usage: sync_instagram.py            download photos and update gallery.json
       sync_instagram.py refresh F  extend the token's 60-day life, write the result to file F

Reads the token from INSTAGRAM_TOKEN. Photos go to images/instagram/ and their entries in
gallery.json are marked "instagram": true; entries without that mark are left alone.
"""
import io
import json
import os
import pathlib
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

from PIL import Image, ImageOps

API = "https://graph.instagram.com"
ROOT = pathlib.Path(__file__).resolve().parent.parent
FOLDER = "images/instagram"
FIELDS = "id,caption,media_type,media_url,permalink,children{id,media_type,media_url}"


def get(url):
    # Never print the URL: it contains the token.
    try:
        with urllib.request.urlopen(url, timeout=60) as response:
            return response.read()
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", "replace")[:300]
        raise SystemExit(f"Instagram request failed ({error.code}): {detail}") from None


def api(path, **params):
    params["access_token"] = os.environ["INSTAGRAM_TOKEN"]
    return json.loads(get(f"{API}/{path}?{urllib.parse.urlencode(params)}"))


def posts():
    page = api("me/media", fields=FIELDS, limit=50)
    while True:
        yield from page.get("data", [])
        following = page.get("paging", {}).get("next")
        if not following:
            return
        page = json.loads(get(following))


def photos_in(post):
    """The post's photos. Videos are skipped, as is media Instagram withholds the URL of."""
    items = post.get("children", {}).get("data", []) if post["media_type"] == "CAROUSEL_ALBUM" else [post]
    return [item for item in items if item.get("media_type") == "IMAGE" and item.get("media_url")]


def short_caption(text):
    """First line of the caption that says something once hashtags are removed."""
    for line in (text or "").splitlines():
        line = " ".join(re.sub(r"#\w+", "", line).split())
        if re.search(r"\w", line):
            return line if len(line) <= 140 else line[:139].rstrip() + "…"
    return ""


def save(data, target, thumb):
    with Image.open(io.BytesIO(data)) as original:
        image = ImageOps.exif_transpose(original).convert("RGB")
    image.thumbnail((1080, 1350))
    image.save(target, quality=85, optimize=True, progressive=True)
    ImageOps.fit(image, (112, 112)).save(thumb, quality=80, optimize=True)


def sync():
    folder = ROOT / FOLDER
    folder.mkdir(parents=True, exist_ok=True)
    entries, wanted, added = [], set(), 0
    for post in posts():
        caption = short_caption(post.get("caption"))
        for photo in photos_in(post):
            name = f"{int(photo['id'])}.jpg"
            thumb = f"{int(photo['id'])}-thumb.jpg"
            if not ((folder / name).exists() and (folder / thumb).exists()):
                save(get(photo["media_url"]), folder / name, folder / thumb)
                added += 1
            wanted |= {name, thumb}
            entry = {
                "src": f"{FOLDER}/{name}",
                "thumb": f"{FOLDER}/{thumb}",
                "alt": f"Tattoo: {caption}" if caption else "Tattoo by Red Palm Tattoo",
                "caption": caption,
                "link": post.get("permalink", ""),
                "instagram": True,
            }
            entries.append({key: value for key, value in entry.items() if value})
    if not entries:
        raise SystemExit("Instagram returned no photos; leaving the gallery unchanged.")

    gallery = ROOT / "gallery.json"
    manual = [entry for entry in json.loads(gallery.read_text("utf-8")) if not entry.get("instagram")]
    gallery.write_text(json.dumps(entries + manual, indent=2, ensure_ascii=False) + "\n", "utf-8")
    removed = [file for file in folder.iterdir() if file.name not in wanted]
    for file in removed:
        file.unlink()
    print(f"{len(entries)} Instagram photos, {added} new, {len(removed)} old files removed.")


if __name__ == "__main__":
    if sys.argv[1:2] == ["refresh"]:
        result = api("refresh_access_token", grant_type="ig_refresh_token")
        print(f"::add-mask::{result['access_token']}")
        pathlib.Path(sys.argv[2]).write_text(result["access_token"])
    else:
        sync()
