# Ecem Artworks — title and biography update

Creator: Ecem Bozkurt.

This revision applies three screenshot-verified original titles and Cuba from the artist’s website. Keys is inferred from the original Etsy URL. See TITLES.md for all seven recovered names, their image matches, and verification status. Previously invented titles have been removed; 25 titles remain to be confirmed.

The homepage introduction and artist bio have been updated. Inquiry links now use the public contact address ecemartworks@gmail.com. The gallery and the exhibition (room-one.html) both read the same data/artworks.json inventory.

## Add or change paintings and videos

Open https://ecembozkurt.github.io/ecems_artpage/manage.html and connect the device once with a GitHub key (the page explains how). Then add a photo, drag the four dots to the corners of the painting, fill in what you know and press Save. The site updates in about two minutes. Every save is a commit, so any change can be undone.

The key must be a fine-grained personal access token for this repository only, with Contents set to read and write. It is stored in that browser and is never part of this repository.

## Edit the data by hand

Edit data/artworks.json. Only `id`, `title`, `category` and `image` are needed for a new entry. `year`, `medium`, `dimensions`, `price` and `etsy_url` appear on the site as soon as they are filled in. Use `credit` for a painting based on another artist's work, for example `After Caravaggio`. `medium` is the material; the Acrylic and Watercolor buttons look for that word in it. `category` is the collection, and decides the exhibition room: `Figures & Portraits`, `Animals`, `Landscapes & Nature`, `Los Angeles` or `Everyday Impressions`. To add or rename a collection, edit `ROOMS` in assets/site.js, the filter buttons in index.html and the list in manage.html. Videos are in data/videos.json. Set `status` to `Sold`, `No longer available` or `Not for sale` to show that under a painting and hide its inquiry button. While a title is `Title to confirm`, the site shows the painting without a title.

`image` is the large view and `thumb` the smaller gallery copy. Both are cropped and straightened so that only the painting shows; colors are not changed. The photo they came from is kept and named in `original_image`. An entry with `detail_of` is a close-up of another painting and is left out of the gallery.

## Review locally

Run `python3 -m http.server 8000` from this folder, then open http://localhost:8000. Opening the HTML directly as a file may prevent the artwork inventory from loading.

## Change the design

After editing a file in assets/, change its `?v=` number in index.html, room-one.html and manage.html, so that browsers load the new file instead of a saved copy. Paintings and videos don't need this.

## Publish

Upload the contents of this folder to the existing independent gallery repository, preserving its root structure. This archive does not change the live Wix site. Keep existing hosting and DNS until the revised copy is reviewed.

Dates, dimensions, media and availability still require the artist's inventory. The original image files and their bytes are unchanged; the site shows cropped copies from assets/img/works and assets/img/thumbs.

Provenance: Original artwork and creative direction by Ecem Bozkurt; portfolio revisions developed with AI assistance. Metadata is in provenance.json; SHA256SUMS records package contents.
