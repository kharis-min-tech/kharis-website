# Branches

The Branches page holds every Kharis branch. It is the source for the branch pages on kharis.org, the KP2 locations, and the branch list in the app. Super admins see every branch. Workspace admins see the branches belonging to the websites they run. Branch admins see the branches they've been given.

<Screenshot name="branches" alt="Branches page showing a card for each branch with its hero photo and an Active badge" />

## Branch cards

Each branch is shown as a card with:

- The hero photo, or a church icon if there isn't one yet
- Branch name and subtitle
- An **Active** or **Inactive** badge

Use the **Active**, **Inactive**, and **All** tabs above the list to switch between live branches and deactivated ones, and the search box to find a branch by name.

## Opening a branch

Click a card to open the editor. It works in five steps, listed across the top: **Basics**, **Pastor**, **Venues & times**, **Photos & video**, and **Contact & giving**. Move between them with **Back** and **Next**, or click a step to jump straight to it. Nothing is saved until you press **Save changes** (or **Save branch** on a new one), and that button saves every step at once, not just the one you are on.

Each step says how it is doing: **Looks good** when there is nothing to fix, **Done** when it is filled in, or **2 to check** when something is missing or wrong. A panel on the right shows where each thing you fill in appears on the branch page, so you can see what you are changing.

<Screenshot name="branch-editor" alt="The branch editor on step one, showing the five steps across the top and a preview of the branch page beside the form" />

### Step 1: Basics

| Field                                       | Required | Notes                                                                                |
| ------------------------------------------- | -------- | ------------------------------------------------------------------------------------ |
| Which site is this branch on?               | Yes      | **Kharis Church** lists it on kharis.org/locations. **KP2** lists it on the KP2 site |
| Branch name                                 | Yes      | The web address fills itself in from the name until you edit it                      |
| Country                                     | No       | Shown with the branch, and used to group the locations list                          |
| Web address                                 | Yes      | The last part of the address, for example `london` in kharis.org/locations/london    |
| Short description                           | No       | The one-liner on cards and lists                                                     |
| Welcome text                                | No       | The longer introduction on the branch page                                           |
| Show on the websites as soon as it is saved | No       | Off keeps the branch hidden until you are ready                                      |
| List position                               | No       | Lower numbers appear first                                                           |

### Step 2: Pastor

**Name**, **Role** (Pastor or Branch Lead), **Bio**, and **Pastor photo**. The preview shows exactly how the page will introduce them.

### Step 3: Venues & times

A branch can meet in more than one place. Each venue has a **Venue name**, **Town or city**, **Street address**, **Postcode**, **Parking**, **Public transport** notes, and a **Venue photo**. Addresses live on venues rather than on the branch, because that is what the websites show.

Under the fields, place the venue on the map. Type a name into **Search for a venue** and press **Search**, or fill in the address and press **Look up address**, then choose the right result. The address, postcode, town and coordinates fill in for you, and a map preview appears. The pin is what puts the venue on the websites' maps and directions.

Press **Add venue** for another one. A saved venue can be deactivated rather than removed. When any are inactive, a **Show inactive** link appears beside the heading so you can see and reinstate them.

Service times sit underneath. Each has a **Day**, a **Time**, an optional **Name** (for example "Sunday Service"), and the **Venue** it happens at. Press **Add service** for another. Saved services are deactivated and reinstated the same way as venues.

::: warning Deactivating a venue that is still in use
If you deactivate a venue that active services still meet at, the studio tells you how many. Move those services to another venue, otherwise their address will not show on the websites.
:::

### Step 4: Photos & video

The **Main photo** is the large picture at the top of the branch page, and the one on the branch card. The **Branch video** fills the "A look at ..." section. Underneath, drop several photos at once into the **Gallery**; they appear on the branch page in the order shown. See [Images & Video](/guides/images-and-video) for sizes and formats.

### Step 5: Contact & giving

**Email**, **Phone**, **Instagram**, and **Giving link**. These feed the "Get in touch" block on the branch page.

## Adding a branch

Super admins see **New branch** at the top of the list. On a new branch, **Branch template** fills in a starting set of venues, service times, and the usual parking and transport wording, which you then edit to match the branch. For the full walk-through, see [Adding a Branch](/guides/adding-a-branch).

::: tip Photos before the first save
You can choose photos for a branch that hasn't been saved yet. They're held until you press **Save branch**, then they upload with the rest of the details.
:::

## Deactivating a branch

Open the branch and press **Deactivate branch** at the top right (super admins only). The studio asks first. Deactivating hides the branch from the websites and app, but keeps its venues, services, photos, events, and messages. Open it from the **Inactive** tab and press **Reinstate branch** to bring it back.

Branch admins can't deactivate or reinstate a branch, or create a new one. They edit the branches they've been given. Workspace admins can create a branch on a website they run, but only a super admin can deactivate or reinstate one.

## If part of a save fails

Saving a branch does several things in order: the details, each new photo, the gallery, the venue photos, the video, and finally tidying up images that are no longer used. If one of the later steps fails, the branch itself is still saved and the message says which part didn't go through, for example **Branch saved, but the gallery was not**. Open the branch and save again.
