# Jasmin Reynoso’s personal site

A dependency-free static website with Working on, Garden, Finds, and About.

## Preview locally

From this directory, run the local preview with Node.js.

```sh
node _tools/preview.mjs
```

Open http://127.0.0.1:8000/. The preview discovers notes and clips when you refresh. It also supports the music widget.

## Edit and verify

Each section is a root-level HTML file. Shared visual rules live in styles.css and enhancements live in script.js. Update the shared navigation and footer in each HTML page if their structure changes. See DESIGN.md, CONTENT.md, and ROADMAP.md before adding content or changing the visual system.

The repository has no install, lint, or test command. GitHub Pages uses its default Jekyll build to generate the content index and no-JavaScript file links. Preview at several widths, check the local links and fragments, and try the rabbit hole, current interests control, and Sid by keyboard. With JavaScript disabled, the rabbit link leads to its index, all obsessions are visible, and Sid remains visible. Old homepage bookmarks jump to the corresponding rooms when JavaScript is enabled and land on links to those rooms otherwise.

## Drop in notes and videos

- **Garden note:** Create a folder such as `notes/my-note/` and put a UTF-8 `notes.txt` inside. The first line becomes the title. Write the entry below it.
- **Clips:** Create a folder such as `clips/my-video/` and drop in `video.mp4` or `video.webm`. Optionally add `notes.txt` for a title and caption, `poster.jpg` (or PNG/WebP) for a thumbnail, and `captions.vtt` for English subtitles.
- **Connections:** Type `[[my-note]]` in a note or video caption to link to that Garden entry. Use `[[clip:my-video|watch the clip]]` to link to a video. Backlinks appear automatically. Folder names use lowercase letters, numbers, and hyphens. Entries sort by folder name in descending order. Prefix names with YYYY-MM-DD if you want newest first.

The normal GitHub Pages Jekyll build discovers these files automatically. No hand-edited index is needed. Keep the default branch-based Jekyll build for automatic discovery.

## GitHub Pages

The root directory is the static publish output. Keep the existing GitHub Pages publishing configuration. In GitHub, verify the source under Settings → Pages before deploying. If using branch-based publishing, the source must point to the approved production branch and its root. Keep project and asset URLs relative so the site works at both a root and a repository path.

Review changes before merging. Deploy only after Jasmin approves publication.

## Add to Finds

Add entries to the array in `finds.json`. A photo can be just `{ "image": "images/example.jpg", "alt": "A short description of the image" }`. Put local media in the repository and refer to it with a path relative to the site root. Use direct HTTPS links for external content. Only publish material you have permission to share.

| Field | Use |
| --- | --- |
| `type` | Main presentation. Choose `clips`, `pics`, `writing`, `music`, `books`, `links`, `inspiration`, or `misc`. Omit it to infer the type from the media or link. |
| `tags` | Additional categories. An outside essay can use `"type": "writing", "tags": ["links"]`. |
| `title`, `description` | Optional heading and short caption or excerpt. |
| `content` | Optional plain-text writing. Separate paragraphs with `\n\n` in JSON. |
| `image`, `alt` | Image or poster and its text alternative. Add cover art to books or music with these fields. |
| `url`, `linkLabel` | Destination for the title or a stand-alone link. Set a label to add a separate link below a titled entry. |
| `video`, `captions` | A direct MP4 or WebM plays in the site’s fullscreen-capable player. Other video links open at their source. Optional captions use a VTT URL. |
| `date` | Optional `YYYY-MM-DD`. Date sorts keep undated entries after dated ones in file order. |
| `size` | Optional `small`, `medium`, `wide`, or `full`. Phones may give an entry more room. |
| `source` | Optional credit text or an object such as `{"label":"Creator or collection","url":"https://example.org/source"}`. |
| `id` | Optional unique lowercase slug for a stable link such as `cabinet.html#find-my-entry`. |
| `archive` | Reuse an existing archive image by its ID with its original alt text and source link. |

Drop-in folders under `clips/` still appear automatically in Finds. To tag or resize one, add an entry such as `{ "clip": "my-video", "tags": ["inspiration"], "size": "wide" }`. Use the folder name and optionally set a date. The existing caption, poster, backlinks, and bookmarked URL still work. The Garden keeps its own interconnected notes. The older Clips, Writing, and Inspiration URLs open their respective Finds filters, and existing `#clip-…` links go to the same video.


## Music playlist

Set `playlistUrl` in `music-config.js` to a SoundCloud playlist URL. Use a playlist that visitors can open and play through SoundCloud’s embedded player. No API key or backend is needed.

On the homepage, **want some music?** starts at a random track with the dock minimized. If the browser blocks that request, use Play in the mini dock. You can also open **good sound burgers**, choose **Load SoundCloud**, and press Play. The dock uses the [official SoundCloud Widget API](https://developers.soundcloud.com/docs/api/html5-widget/) and keeps playing when minimized. Use the mini player’s Play/Pause button to control it. Music pauses when the tab is hidden or when a clip opens. Volume and mute are stored locally. The direct playlist link is available if the embed fails.

After the player loads on HTTP or HTTPS, in-place navigation keeps the same player mounted. A new page load in the same tab can restore the track and position after the listener loads the player and presses Play.

## Search and sharing

The canonical origin is https://jasminreynoso.github.io/. When adding a public page, give it a distinct title and description, absolute canonical URL, and a sitemap entry. Keep the homepage site-name data and About page profile data aligned with the visible name and verified profile links. The secret Sid page and raw file index are excluded from search indexing. Old Clips, Inspiration, and Writing URLs point to the canonical Finds page.

After deployment, verify the URL-prefix property for https://jasminreynoso.github.io/ in Google Search Console, submit `sitemap.xml`, and inspect the homepage, About, and project URLs. Record indexing and query performance there.
