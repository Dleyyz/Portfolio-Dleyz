# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
The owner is an Android developer who built this portfolio for themselves, to promote their work and show their skills.
Visitors are recruiters and interviewers. They scan quickly to judge fit: who the owner is, which skills and what experience they have, and whether the apps really work. They want proof they can touch (live demos) and a clear way to make contact.

## Product Purpose
A personal portfolio that presents the owner's Android projects and lets visitors try each app live in the browser, without installing anything. Success: a recruiter or interviewer leaves with a clear picture of the owner's skills and experience, backed by apps they actually used, and knows how to get in touch.

## Positioning
Not stated yet (skipped by the owner). The one fact that sets it apart in code is the in-browser live demo of Android apps in a phone frame.

## Capabilities and Constraints
- Static site, no build step: index.html, style.css, portfolio-client.js, catalog.js, catalog.txt. Deploy by publishing the root.
- catalog.txt is the only file edited to add or change projects (title, description, tags, source, optional demo and requires).
- Live demo viewer (Restart, Close, Fullscreen, retry, error states) is behavior owned by the android-app-live-demos spec and must not change.
- Content Security Policy in index.html: default-src 'self'; img-src 'self' data:; frame-src https:.
- Sections: hero, projects with live demos, About (introduction, skills, experience), contact. All About and contact content is placeholder until the owner supplies it.
- Pages must be accessible and responsive.

## Brand Commitments
None confirmed. The owner's name, bio and brand are not decided in the repository.

## Evidence on Hand
The owner has real material (name, bio, projects, links) but is not supplying it yet. Everything owner-specific stays as `[Placeholder]` text. Do not invent names, bios, project descriptions, links, testimonials or metrics.

## Product Principles
- The apps are the proof; the page exists to get a visitor into a running demo.
- Owner details are placeholders until supplied, and must be trivial to swap in (index.html for name and bio, catalog.txt for projects).
- Keep it minimal: flat files, no build step, no dependencies unless the owner agrees.

## Accessibility & Inclusion
Semantic HTML, keyboard navigation, visible focus, sufficient contrast, responsive from 320 px, honors reduced motion.
