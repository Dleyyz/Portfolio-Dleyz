# Adly Zaffrey Anif Edrusli - Portfolio

A personal portfolio for an Android developer, presented in a neo-retro arcade style. It brings together selected projects, education, experience, and certificates, with a small interactive console to explore the work.

## What you'll find

- An interactive project console and cartridge-inspired project cards
- Project summaries, technology tags, and detail views
- Certificate and award previews
- A retro photo archive and a small Pixel Catch game
- Responsive layouts for desktop and mobile

## Selected work

- **Blood Donation Management System** - An Android team project for appointment booking, blood status tracking, and donation history, built with Kotlin and Firebase.
- **Smart Learning Educational Game** - An Android educational game built with Kotlin and Firebase; it received the 1st Best Innovator award in the Diploma category.
- **Minikepek Ordering System** - A PHP ordering website with MySQL.
- **Kitly** - An AI-powered studio operations and inventory app for managing equipment, room availability, QR check-in and check-out, and audit records.
- **Trackly** - A proposed ordering, inventory, and order-status tracking experience for AMDK Abuwu. It is currently a design concept.

Project content is maintained in [`catalog.txt`](catalog.txt).

## Built with

- HTML
- CSS
- JavaScript modules
- A plain-text project catalog, with no database required by the portfolio itself

## Run locally

From the project folder, start a local server:

```powershell
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). Keep the terminal open while browsing; press `Ctrl+C` to stop the server.

On Windows, you can also run `start-server.bat`.

## Publish with GitHub Pages

The portfolio is a static site. To publish it, push the repository to GitHub, then open **Settings > Pages** and choose **Deploy from a branch**, branch `main`, folder `/(root)`. GitHub Pages on the free plan requires a public repository.

## Add a project

Add a new entry to `catalog.txt`:

```text
[project]
title: Project name
description: What the project does and your role
tags: kotlin, firebase, android
image: images/project-screenshot.png
alt: A short description of the screenshot
source: https://github.com/your-name/project
```

Keep `image`, `alt`, and `source` only when you have real values for them. For a hosted browser demo, add a `demo: https://...` line and `device: browser`.
