# Portfolio - Quick Reference Card

## 🚀 Launch Portfolio (Choose One)

| Method | Command | Opens Browser? |
|--------|---------|----------------|
| **Easiest** | Double-click `start-server.bat` | ✅ Yes |
| Python | `python -m http.server 8000` | ❌ Manual |
| Node.js | `node local-server.cjs` | ❌ Manual |

**URL:** http://localhost:8000

---

## 📝 Manage Projects

| Task | File to Edit | Location |
|------|--------------|----------|
| Add/Edit/Remove projects | `catalog.txt` | Root folder |
| Edit personal info | `index.html` | Root folder |
| Change colors/styling | `style.css` | Root folder |

---

## 📂 File Organization

```
Portfolio/
├── 📄 START-HERE.txt       ← Read this first!
├── 📄 start-server.bat     ← Double-click to launch
├── 📝 catalog.txt          ← Manage projects here
├── 🌐 index.html           ← Your personal info
├── 🎨 style.css            ← Design & colors
├── 📁 images/              ← Screenshots go here
│   └── placeholder.svg
└── 📁 assets/              ← PDFs, videos, etc.
```

---

## 📸 Add a Screenshot

**Step 1:** Copy image to `images/` folder
```powershell
Copy-Item "C:\path\to\screenshot.png" "images\blood-donation.png"
```

**Step 2:** Edit `catalog.txt`
```txt
[project]
title: Blood Donation System
image: images/blood-donation.png
alt: Home screen showing donation history
```

**Step 3:** Refresh browser (Ctrl+F5)

---

## ✏️ catalog.txt Syntax

```txt
[project]                                    ← Start each project
title: Project Name                          ← Required
description: What it does                    ← Required
tags: kotlin, firebase, android              ← Optional
image: images/screenshot.png                 ← Optional
alt: Screenshot description                  ← Required if image used
source: https://github.com/user/repo         ← Optional
demo: https://user.github.io/demo/           ← Optional (external only)
device: phone                                ← Optional (phone or browser)
```

---

## 🎨 Customize Colors

Open `style.css` and edit:

```css
:root {
  --c-cart-1: #ff6b6b;    /* Red cartridge */
  --c-cart-2: #4ecdc4;    /* Cyan cartridge */
  --c-cart-3: #ffe66d;    /* Yellow cartridge */
  --c-cart-4: #a78bfa;    /* Purple cartridge */
  --c-led: #ffd93d;       /* LED/accent glow */
  --c-bg: #1a1d29;        /* Background */
}
```

---

## 🐛 Common Issues

| Problem | Solution |
|---------|----------|
| Projects not showing | Use local server (don't open HTML directly) |
| "Python not recognized" | Install Python from python.org |
| Port 8000 in use | Use port 8001: `python -m http.server 8001` |
| Image not loading | Check path in catalog.txt matches actual file |
| New project not appearing | Check [project] header and required fields |

**More help:** See `TROUBLESHOOTING.md`

---

## 📋 Your Current Projects

1. ✅ **Blood Donation Management System**
   - Kotlin, Firebase, Android
   - Team project (3 people)

2. ✅ **Smart Learning Educational Game**
   - Kotlin, Firebase, Android
   - 🏆 1st Best Innovator Award

3. ✅ **Minikepek Ordering System**
   - PHP, Web, MySQL
   - Order simulation system

4. ✅ **Kitly**
   - AI, QR Scanner, Mobile, Firebase
   - Studio operations & inventory

5. ✅ **Trackly**
   - Logistics, UX Design, Research, Figma
   - Bottled water order tracking

---

## 🔄 Workflow

```
Edit catalog.txt → Save → Refresh browser → See changes
```

**OR**

```
Add image to images/ → Update catalog.txt → Refresh browser
```

---

## 📚 Documentation Files

| File | Purpose |
|------|---------|
| `START-HERE.txt` | First-time setup |
| `README.md` | Complete guide |
| `TROUBLESHOOTING.md` | Fix problems |
| `FOLDER-STRUCTURE.md` | Organization guide |
| `QUICK-REFERENCE.md` | This file! |

---

## ⚡ Quick Commands

```powershell
# Start server
python -m http.server 8000

# List all images
ls images/

# Count projects
(Get-Content catalog.txt | Select-String "^\[project\]").Count

# Open in default browser
start http://localhost:8000

# Stop server
Ctrl+C
```

---

## 🎯 Remember

- ✅ Always use a local server
- ✅ Edit only `catalog.txt` for projects
- ✅ Put images in `images/` folder
- ✅ Demo URLs must be external (GitHub Pages, etc.)
- ✅ Refresh browser after changes

---

**Need Help?** Open `TROUBLESHOOTING.md` or check browser console (F12)
