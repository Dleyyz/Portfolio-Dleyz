# Portfolio - Quick Start Guide

## ✨ Your portfolio is ready!

**Modern neo-retro gaming theme** with cartridge-style project cards and a console viewer.

---

## 📝 How to Add/Edit Projects

**Edit ONLY `catalog.txt`** - everything is managed there!

```txt
[project]
title: Your Project Name
description: What the project does and your role
tags: kotlin, firebase, android
image: images/your-screenshot.png
alt: Description of the screenshot
source: https://github.com/username/repo
demo: https://username.github.io/demo/
device: phone
```

---

## 📁 Folder Organization

```
Portfolio/
├── catalog.txt          ← Edit this to add/change projects
├── index.html           ← Edit personal details here
├── style.css            ← All styling
├── images/              ← Put screenshots here
│   └── placeholder.svg  ← Default placeholder
└── assets/              ← Optional: PDFs, videos, etc.
```

**You can organize images by project:**
```
images/
├── blood-donation/
│   ├── screenshot-1.png
│   └── screenshot-2.png
├── smart-learning/
│   └── gameplay.gif
└── kitly/
    └── dashboard.png
```

Then reference: `image: images/blood-donation/screenshot-1.png`

---

## 🚀 To View Your Portfolio

**⚠️ IMPORTANT:** Projects won't show if you open `index.html` directly! You MUST use a local server.

### Option 1: Double-Click to Start (Easiest)
**Windows:**
- Double-click `start-server.bat` or `start-server.ps1`
- Browser opens automatically
- Press Ctrl+C in the terminal to stop

### Option 2: Using Python
```powershell
python -m http.server 8000
```
Then visit: http://localhost:8000

### Option 3: Using Node.js
```powershell
node server.js
```
Then visit: http://localhost:8000

### Why do I need a server?
Your portfolio uses modern JavaScript modules (ES6) which require a server to work. Opening `index.html` directly causes CORS errors and nothing will load.

---

## 📸 Adding Screenshots

1. **Save your screenshot** to the `images/` folder
2. **Edit catalog.txt** and update the `image:` line:
   ```txt
   image: images/my-screenshot.png
   ```
3. **Add alt text** (describe what's in the image):
   ```txt
   alt: Home screen showing user dashboard with statistics
   ```
4. **Refresh** your browser

**Recommended image size:** 640×400px (16:10 ratio)

---

## 🔗 Adding Live Demos

Demos must be hosted externally (GitHub Pages, Netlify, Vercel, etc.)

```txt
demo: https://username.github.io/project-demo/
device: browser    # or "phone" for mobile apps
```

---

## ✏️ Editing Personal Info

Open `index.html` and find these sections:

**Your name:**
```html
<h1>Adly Zaffrey Anif Edrusli</h1>
```

**Your bio:**
```html
<p>Android developer. Try my apps live in your browser.</p>
```

**About section, Skills, Experience, Contact** - all in `index.html`

---

## 🎨 Customizing Colors

Open `style.css` and edit the colors at the top:

```css
:root {
  --c-cart-1: #ff6b6b;    /* Red cartridge */
  --c-cart-2: #4ecdc4;    /* Cyan cartridge */
  --c-cart-3: #ffe66d;    /* Yellow cartridge */
  --c-cart-4: #a78bfa;    /* Purple cartridge */
  --c-led: #ffd93d;       /* LED/accent color */
}
```

---

## 📚 More Help

- **Folder structure details:** See `FOLDER-STRUCTURE.md`
- **Project management:** Everything in `catalog.txt`
- **Styling guide:** Check top of `style.css`

---

## 🐛 Troubleshooting

**Projects not showing?**
- Check `catalog.txt` syntax (each project needs `[project]` header)
- Make sure `title:` and `description:` are filled

**Images not loading?**
- Check file path is correct: `images/filename.png`
- Make sure image file exists in the `images/` folder
- Check image isn't too large (under 1MB recommended)

**Demo button not working?**
- Demo URL must be external (different domain)
- Check URL starts with `https://`
- Use GitHub Pages, Netlify, or similar services

---

**Need help?** Check the comments in `catalog.txt` for detailed field descriptions!
