# Release Notes

What's changed in Content Studio, newest first.

## December 2026

### Seasonal Spotlight, Fasting & Interactive Booklet

- New **Spotlight** editor for seasonal campaigns (**Christmas**, **New Year**, **Convention**, and **Custom** themes), up to 4 mixed photos and videos, **Saved themes** that automatically remember your latest copy, media, and **Mochi Christmas hat** toggle per theme (plus **Load default preset** to start fresh), and **General → Spotlight** sync to both Kharis Website and KP2 Website. See [Spotlight](/studio/spotlight).
- New **Fasting** editor to show or hide the Fasting navigation menu, set schedule dates, upload an optional **image or video** schedule cover, attach the booklet PDF, or sync both sites from **General → Fasting**. See [Fasting](/studio/fasting).
- **View Booklet** on `/fasting/schedule` now opens an interactive two-page flipbook reader on `/fasting/booklet` with zoom, page jump, fullscreen, and **Download Booklet (PDF)** underneath.

### "Website admin" is now "Workspace admin"

- The role is unchanged -- same reach, same accounts, nothing to redo. Only the
  name is different. It was misleading for anyone given the **Mobile App**,
  which is a workspace but not a website, so the studio called them a website
  admin for running something that is not a website.
- Older entries on this page still say "website admin". They are a record of
  what shipped at the time, so they have been left as they were.

### The studio no longer calls the API across the public internet

- Signing in could fail on a filtered network -- a school, an office, or a
  home router with a DNS blocker -- with only **We couldn't check your access**
  to go on, even though the password was right. The studio reached its API on a
  shared Cloudflare address that such filters routinely block.
- It now reaches the API through its own address instead, so there is nothing
  left for a filter to object to.

### Reset your own password

- **Forgotten your password?** on the sign-in screen emails you a reset link, so being locked out no longer means waiting for a super admin. They can still send one from [Users](/administration/users). See [Signing In](/getting-started/signing-in#forgotten-your-password).
- An expired or already-used link now offers **Email me a new link** on the spot.

### A quieter studio

- The studio has been redesigned around the thing people actually sign in to do: change a sentence or swap a photo.
- The **overview** is now a short list of what you look after, with a gold badge where pictures are still missing. The counts, the recent-messages panel, the quick actions and the daily verse are gone -- almost nobody signed in to read a number. Messages and visitors are still in the **General** workspace.
- **Site contents** now reads down a page in the order a visitor would, with thumbnails of what is in each spot, a search box, and a filter for just the empty ones. See [Site Contents](/studio/site-contents).
- New sign-in screen, and one typeface throughout.

### Two people can edit pictures at once

- Saving a **Site contents** page now saves that page alone. Before, it wrote back every page you had loaded, so two people working on different pages quietly undid each other's work. Website admins make that likelier, which is why it is fixed now.
- If someone else changed the _same_ page while you had it open, the save still goes through and tells you so, rather than failing or going quiet.

### You only see what you can change

- A branch admin is now shown **only the websites their branches belong to**. Looking after a Kharis branch no longer puts the KP2 website in your sidebar with nothing in it.
- **Website admins can see their branches and events again.** The lists were matching on branch, which a website admin has none of, so both came up empty.
- Overview links now point at a workspace you can actually open, and leave themselves out when there isn't one. Before, some of them bounced you straight back to the overview.
- Signing in with nothing granted now says **No access yet** instead of showing an empty page.

### A role for running one website

- New **Website admin** role. Give someone the Kharis Website, the KP2 Website, or the Mobile App, and they run its site contents, events, announcements and branches -- without reaching the others. See [Roles & Permissions](/getting-started/roles-permissions).
- The **Users** screen now asks which websites a website admin runs, the same way it asks which branches a branch admin looks after.
- Changing someone's role now clears what the old role reached, so nothing is left granted in the background.

### Messages and visitors are super admin only

- **Messages**, **Visitors** and quiz results now open for super admins alone. They carry names, email addresses and phone numbers, so they are no longer shown per branch.
- Branches are still emailed every enquiry and planned visit as it arrives, so nobody stops hearing about their own people.
- Branch admins keep their branches and their branches' events.

## November 2026

### Plans

- New **Mobile App → Plans** screen for multi-day programmes: scriptures only, messages only, or a mix, plus videos, quizzes and info blocks. Author them now for a future app release. See [Plans](/mobile-app/plans).

### Roles

- Every account now has a role: **Super admin** or **Branch admin**. See [Roles & Permissions](/getting-started/roles-permissions).
- Branch admins see only their branches, and the events, messages, and visitors that belong to them.
- New [Users](/administration/users) screen for super admins: invite people, set roles and branches, send password resets, and delete accounts.

### A new look

- Redesigned sign-in screen, with light and dark modes.
- A new overview with counts, quick actions, the next upcoming events, and the latest messages.
- Cards with search and counts on every list.
- Active, Inactive, and All tabs on Branches.

### Uploads

- Photos and videos now upload in the studio, with a progress bar.
- Branch videos and the 24 Department Discovery Quiz videos can be uploaded from the studio.

### Ask Grace

- Grace, the studio guide, answers "where do I…" questions and links you to the right screen. See [Ask Grace](/studio/ask-grace).

## Earlier

- Workspaces for General, Mobile App, Kharis Website, and KP2 Website.
- Events can be shown on any combination of the main site, KP2, and the app.
- Daily Message schedules sermons from the app's sermon catalogue.
