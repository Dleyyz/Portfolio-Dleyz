# Troubleshooting Guide

## ❌ Projects Not Showing / Blank Page

### Problem
You open `index.html` directly and see only the console/header but no projects.

### Why This Happens
Modern JavaScript modules (`import`/`export`) don't work with the `file://` protocol. The browser blocks loading modules for security reasons (CORS policy).

### ✅ Solution
You MUST use a local server. Choose one:

#### Method 1: Double-Click Launcher (Easiest)
1. Double-click `start-server.bat` (or `start-server.ps1`)
2. Browser opens automatically at http://localhost:8000
3. Your projects will now appear!

#### Method 2: Python Server
```powershell
# In the Portfolio folder
python -m http.server 8000
```
Then open: http://localhost:8000

#### Method 3: Node.js Server
```powershell
# In the Portfolio folder
node local-server.cjs
```
Then open: http://localhost:8000

---

## ❌ "Python is not recognized" Error

### Problem
You run `start-server.bat` but get: `'python' is not recognized as an internal or external command`

### Solution
You need to install Python:
1. Go to https://python.org/downloads/
2. Download and install Python
3. ✅ Check "Add Python to PATH" during installation
4. Restart your computer
5. Try again

### Alternative (if you have Node.js)
```powershell
node local-server.cjs
```

---

## ❌ Port 8000 Already in Use

### Problem
Error: `Address already in use` or `Port 8000 is already in use`

### Solution

**Option A: Stop the existing server**
1. Press `Ctrl+C` in the terminal running the old server
2. Close any PowerShell/CMD windows
3. Try again

**Option B: Use a different port**
```powershell
# Python
python -m http.server 8001

# Node.js - edit local-server.cjs and change PORT to 8001
node local-server.cjs
```
Then visit: http://localhost:8001

---

## ❌ Images Not Loading

### Problem
Projects show but images are broken or missing.

### Solution
1. Check the image file exists:
   ```powershell
   ls images/
   ```

2. Verify the path in `catalog.txt`:
   ```txt
   image: images/your-image.png  ← Correct
   image: your-image.png         ← Wrong (missing folder)
   image: /images/your-image.png ← Wrong (don't use /)
   ```

3. Check file name matches exactly (case-sensitive):
   - ✅ `images/blood-donation.png`
   - ❌ `images/Blood-Donation.png` (wrong case)

---

## ❌ Project Not Appearing

### Problem
You added a project to `catalog.txt` but it doesn't show.

### Checklist
1. **Required fields present?**
   ```txt
   [project]
   title: Your Project
   description: What it does
   ```

2. **Proper formatting?**
   - Each project starts with `[project]`
   - Each field: `fieldname: value`
   - No space before the field name
   - Space after the colon

3. **If you have an image, alt text required:**
   ```txt
   image: images/screenshot.png
   alt: Description of the image
   ```

4. **Refresh browser** (Ctrl+F5 for hard refresh)

### Check for Errors
1. Open browser console (F12)
2. Look for red error messages
3. Common errors:
   - Syntax error on line X
   - Missing required field
   - Duplicate key

---

## ❌ Demo Button Not Working

### Problem
Demo URL is set but button doesn't appear or demo won't load.

### Solution
1. **Demo must be external:**
   ```txt
   demo: https://yourusername.github.io/demo/  ← Works
   demo: demos/my-app/index.html               ← Won't work (local)
   ```

2. **Use HTTPS:**
   ```txt
   demo: https://example.com/demo  ← Works
   demo: http://example.com/demo   ← Might not work
   ```

3. **Demo must be on different domain** than your portfolio

---

## 🔧 Browser Console Errors

### How to Check
1. Press `F12` in browser
2. Click "Console" tab
3. Look for red errors

### Common Errors

**"Failed to load module script"**
- **Cause:** Opening file directly
- **Fix:** Use local server

**"CORS policy blocked"**
- **Cause:** Opening file directly or demo on same domain
- **Fix:** Use local server for portfolio, external URL for demos

**"Cannot read properties of undefined"**
- **Cause:** Syntax error in `catalog.txt`
- **Fix:** Check formatting, required fields

---

## ✅ Quick Check

Run this checklist:
- [ ] Using local server (not opening file directly)
- [ ] Browser at http://localhost:8000 (not file:///)
- [ ] `catalog.txt` has [project] blocks with title and description
- [ ] Images in `images/` folder
- [ ] Image paths in catalog.txt match actual files
- [ ] No browser console errors (F12)

---

## Still Having Issues?

1. **Close everything and start fresh:**
   - Close all browser tabs
   - Close all terminals/PowerShell windows
   - Double-click `start-server.bat`

2. **Check browser console** (F12) for specific error messages

3. **Verify files are in place:**
   ```powershell
   ls *.html, *.js, *.txt
   # Should show: index.html, portfolio-client.js, catalog.js, catalog.txt
   ```

4. **Test with minimal project:**
   Remove all projects from `catalog.txt` except one simple one:
   ```txt
   [project]
   title: Test Project
   description: Testing if projects show up
   tags: test
   ```
   
   If this shows, add other projects back one by one.
