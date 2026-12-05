# Access Reference

Every section of the studio, by workspace, and who can open it.

A **website admin** only sees the workspaces they were granted. The columns below say what they can do _in a workspace they run_ — a KP2 admin sees nothing at all under Kharis Website.

## General

Never shown to anyone but a super admin. It holds the shared content and the studio accounts themselves.

| Section           | Super admin | Website admin | Branch admin |
| ----------------- | ----------- | ------------- | ------------ |
| Branches          | ✓           |               |              |
| Department Videos | ✓           |               |              |
| Documents         | ✓           |               |              |
| Testimonies       | ✓           |               |              |
| Visitors          | ✓           |               |              |
| Messages          | ✓           |               |              |
| Users             | ✓           |               |              |

## Mobile App

| Section       | Super admin | Website admin | Branch admin              |
| ------------- | ----------- | ------------- | ------------------------- |
| Events        | ✓           | ✓             | Events for their branches |
| Announcements | ✓           | ✓             |                           |
| Daily Reading | ✓           | ✓             |                           |
| Daily Message | ✓           | ✓             |                           |
| Daily Prayers | ✓           |               |                           |
| Plans         | ✓           |               |                           |
| Live          | ✓           |               |                           |

## Kharis Website

| Section       | Super admin | Website admin | Branch admin              |
| ------------- | ----------- | ------------- | ------------------------- |
| Site contents | ✓           | ✓             |                           |
| Branches      | ✓           | Its branches  | Their branches            |
| Events        | ✓           | ✓             | Events for their branches |
| Announcements | ✓           | ✓             |                           |
| Testimonies   | ✓           |               |                           |
| Messages      | ✓           |               |                           |

## KP2 Website

| Section       | Super admin | Website admin | Branch admin              |
| ------------- | ----------- | ------------- | ------------------------- |
| Site contents | ✓           | ✓             |                           |
| Branches      | ✓           | Its branches  | Their branches            |
| Events        | ✓           | ✓             | Events for their branches |
| Announcements | ✓           | ✓             |                           |
| Testimonies   | ✓           |               |                           |
| Messages      | ✓           |               |                           |

## Actions only super admins can take

- Create a branch, or deactivate and reinstate one
- Add an event with no branch, or edit one that spans more than one site
- Read messages, visitors and quiz results
- Edit testimonies, department videos, documents, plans, daily prayers and the live stream
- Invite, edit, reset, and delete studio users

## How it's enforced

Two layers, and the second is the one that counts.

The sidebar, the workspace list, and the overview only show what your role can use, and opening the address of a section your role can't use sends you back to the overview. That is the studio being tidy.

Underneath, the database decides every read and write for itself, from your role and the websites or branches attached to it. A request that got past the screen would still come back refused and empty-handed. See [Roles & Permissions](/getting-started/roles-permissions).
