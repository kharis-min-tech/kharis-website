# Fasting

Fasting controls the corporate fasting menu and pages on **kharis.org** and **kharis.org/kp2** — including the **Fasting** dropdown in the navigation bar, the schedule cover photo or video, and the interactive fasting booklet PDF.

It sits under **General**, **Kharis Website**, and **KP2 Website**.

## Visibility & schedule copy

- **Show "Fasting" dropdown in navigation** turns the Fasting menu item and `/fasting/*` pages on or off without any code changes. Switch it off outside fasting season and turn it back on when the next fast begins.
- **Date badge** (for example `1st - 21st June 2026`) appears in the schedule header, the booklet toolbar, and the fallback cover card.
- **Schedule title** sets the main heading on `/fasting/schedule` and `/fasting/booklet`.
- **Download button text** sets the label on the PDF download button underneath the interactive booklet (default: `Download Booklet (PDF)`).

## Schedule cover media (optional)

On `/fasting/schedule`, visitors see a cover card above the **View Booklet** and **Fasting Guide** buttons.

- Drop an **image** (`.jpg`, `.png`, `.webp`, `.gif`, `.avif` up to 8 MB) or a **video** (`.mp4`, `.mov`, `.m4v`, `.webm` up to 95 MB) into the box, or paste a direct URL and press **Use URL**.
- If you paste a video link that doesn't end in `.mp4`, use the **Photo / Video** toggle below the dropzone to tell the site how to display it.
- Fill in **Media description (alt text)** for accessibility.
- Leave the box empty to keep the branded purple **Fasting Schedule** cover card.

::: tip How videos behave on the schedule page
Uploaded cover videos play inline (muted and looping with playback controls), so visitors can watch or unmute the promo right on `/fasting/schedule` and press **View Booklet** underneath to open the booklet. Image and purple cover cards are also clickable links straight to `/fasting/booklet`.
:::

## Fasting booklet PDF & interactive viewer

Upload the fasting booklet PDF (up to 20 MB) under **Fasting booklet PDF**.

- Pressing **View Booklet** on `/fasting/schedule` opens `/fasting/booklet`, where visitors can flip through the PDF like a real two-page booklet on desktop (or swipe page by page on mobile), zoom in, jump to any page number, or switch to fullscreen.
- Right below the interactive booklet sits the **Download Booklet (PDF)** button so visitors can save the file to their device.
- If no PDF is uploaded here, the site falls back to the shared fasting PDF under **General → Documents** (if one is set).

::: warning Upload through Content Studio
For the interactive booklet viewer and download route to serve your PDF securely, upload it directly in Content Studio so it is hosted on `images.kharis.org` (and make sure the PDF is not password-protected).
:::

## Syncing Kharis and KP2 from General

Because Kharis and KP2 usually share the same fasting dates, artwork, and booklet, open **General → Fasting** to update both websites in one step:

- **Sync full Fasting** (default) pushes the visibility switch, date badge, title, download button label, cover photo or video, and booklet PDF to both **Kharis Website** and **KP2 Website**.
- **Sync cover & PDF only** updates only the schedule cover media, alt text, and booklet PDF on both sites while leaving each site's own visibility switch and copy untouched.

You can still open **Kharis Website → Fasting** or **KP2 Website → Fasting** at any time to adjust either site on its own.

## Who can edit it

Super admins, and workspace admins for the websites they were given. **General → Fasting** is super admin only.
