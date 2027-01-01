# Ecem Artworks — title and biography update

Creator: Ecem Bozkurt.

This revision applies three screenshot-verified original titles and Cuba from the artist’s website. Keys is inferred from the original Etsy URL. See TITLES.md for all seven recovered names, their image matches, and verification status. Previously invented titles have been removed; 25 titles remain to be confirmed.

The homepage introduction and artist bio have been updated. Inquiry links now use the public contact address ecemartworks@gmail.com. The gallery and the exhibition (room-one.html) both read the same data/artworks.json inventory.

## Add or edit a painting

Edit data/artworks.json. Only `id`, `title`, `category` and `image` are needed for a new entry. `year`, `medium`, `dimensions`, `price` and `etsy_url` appear on the site as soon as they are filled in. Use `credit` for a painting based on another artist's work, for example `After Caravaggio`. Set `status` to `Sold` or `No longer available` to show that under a painting and hide its inquiry button. While a title is `Title to confirm`, the site shows the painting without a title.

`image` is the large view and `thumb` the smaller gallery copy. Both are cropped and straightened so that only the painting shows; colors are not changed. The photo they came from is kept and named in `original_image`. An entry with `detail_of` is a close-up of another painting and is left out of the gallery.

## Review locally

Run `python3 -m http.server 8000` from this folder, then open http://localhost:8000. Opening the HTML directly as a file may prevent the artwork inventory from loading.

## Publish

Upload the contents of this folder to the existing independent gallery repository, preserving its root structure. This archive does not change the live Wix site. Keep existing hosting and DNS until the revised copy is reviewed.

Dates, dimensions, media and availability still require the artist's inventory. The original image files and their bytes are unchanged; the site shows cropped copies from assets/img/works and assets/img/thumbs.

Provenance: Original artwork and creative direction by Ecem Bozkurt; portfolio revisions developed with AI assistance. Metadata is in provenance.json; SHA256SUMS records package contents.
