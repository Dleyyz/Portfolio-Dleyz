# Portfolio Folder Structure Guide

## Recommended Organization

```
Portfolio/
├── index.html              # Main HTML file
├── style.css              # All styles
├── portfolio-client.js    # Main browser JavaScript
├── catalog.js             # Catalog parser
├── catalog.txt            # PROJECT LIST - Edit this to add/change projects
│
├── images/                # Project screenshots and images
│   ├── placeholder.svg
│   ├── blood-donation.png
│   ├── smart-learning.png
│   └── kitly-screenshot.jpg
│
├── assets/                # Optional: Other files
│   ├── resume.pdf
│   ├── project-demos/
│   └── videos/
│
└── demos/                 # Optional: Local demo builds
    ├── blood-donation/
    └── smart-learning/
```

## How to Reference Files in catalog.txt

### Images
```txt
[project]
title: Blood Donation System
image: images/blood-donation.png
alt: Screenshot of Blood Donation app
```

### Source Links
```txt
source: https://github.com/yourusername/project
```

### Local Demo (if hosted on the same domain)
⚠️ Note: Demos must be on a DIFFERENT domain for security. Local demos won't work.
Use GitHub Pages, Netlify, or similar services.

```txt
demo: https://yourusername.github.io/project-demo/
device: browser
```

## Organizing by Project

You can also organize images by project:

```
images/
├── blood-donation/
│   ├── screenshot-1.png
│   ├── screenshot-2.png
│   └── logo.svg
├── smart-learning/
│   └── gameplay.gif
└── kitly/
    └── dashboard.png
```

Then reference them:
```txt
image: images/blood-donation/screenshot-1.png
```

## Best Practices

1. **Keep images optimized**
   - Use WebP or PNG for screenshots
   - Recommended size: 640×400px or 16:10 aspect ratio
   - Keep file size under 500KB

2. **Use descriptive names**
   - ✅ `blood-donation-home-screen.png`
   - ❌ `IMG_1234.png`

3. **Maintain alt text**
   - Always describe what's in the image
   - Example: `"Home screen showing blood donation history and upcoming appointments"`

4. **Demo URLs**
   - Must be hosted externally (GitHub Pages, Netlify, Vercel)
   - Use `device: browser` for websites
   - Use `device: phone` (or omit) for mobile apps

## Example catalog.txt Entry

```txt
[project]
title: Blood Donation Management System
description: Team project (3 people): an Android blood donation management app built with Kotlin and Firebase. It handles appointment booking, blood status tracking, and donation history.
tags: kotlin, firebase, android
image: images/blood-donation/home-screen.png
alt: Home screen showing blood donation history timeline with appointment cards
source: https://github.com/yourusername/blood-donation-app
# demo: https://yourusername.github.io/blood-donation-demo/
# device: browser
# requires: wasm
```

## Quick Commands

### Create a new folder
```powershell
New-Item -ItemType Directory -Path "images/project-name"
```

### Copy image to folder
```powershell
Copy-Item "C:\path\to\screenshot.png" "images/project-name/"
```

### List current structure
```powershell
tree /F
```

## Notes

- All paths in `catalog.txt` are relative to the portfolio root
- The portfolio works as a static site - no server-side code needed
- You can deploy the entire folder to any static hosting service
- Keep `catalog.txt` as your single source of truth for projects
