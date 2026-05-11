# Conference PWA Starter

This is a very simple static conference website that can also behave like a mobile app through PWA features.

## What is included

- Schedule page
- Abstract search page
- Practical information cards
- News/announcements page
- Mobile-first design
- Add-to-home-screen app mode
- Offline caching after the first visit
- Calendar download buttons for sessions
- Basic local browser notifications

## Folder structure

```text
conference_pwa_starter/
  index.html
  styles.css
  app.js
  sw.js
  manifest.webmanifest
  data/
    config.json
    schedule.csv
    abstracts.csv
    news.csv
  icons/
    icon-192.png
    icon-512.png
```

## Edit the conference information

Open `data/config.json` and change:

- title
- dates
- city
- venue
- contactEmail
- infoCards
- highlights

Keep the quotation marks and commas exactly like the example.

## Edit the schedule

Open `data/schedule.csv` in Excel, Google Sheets, Numbers, or a text editor.
Keep the first row exactly as it is.

Required columns:

```csv
date,time,title,speaker,room,type,track,abstract_id,description
```

Date format must be `YYYY-MM-DD`.
Time format should be `09:00-10:00`.

## Edit abstracts

Open `data/abstracts.csv`.
Keep the first row exactly as it is.

Required columns:

```csv
id,title,authors,affiliations,track,session,keywords,abstract
```

If a field contains commas, keep it inside quotation marks.

## Edit news

Open `data/news.csv`.
Keep the first row exactly as it is.

Priority can be `normal` or `high`.

## Test on your computer

Because the site loads CSV files, do not open `index.html` by double-clicking. Use a small local server.

Easy option with Python installed:

```bash
cd conference_pwa_starter
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## Publish free on GitHub Pages

1. Create a free GitHub account.
2. Create a new public repository, for example `conference-2026`.
3. Upload all files and folders from this starter kit.
4. Go to repository `Settings` > `Pages`.
5. Under `Build and deployment`, choose `Deploy from a branch`.
6. Choose branch `main` and folder `/root`.
7. Save.
8. Your site will appear at a free address like:

```text
https://YOUR-USERNAME.github.io/conference-2026/
```

## Add it to a phone like an app

Android Chrome:

1. Open the website.
2. Tap the browser menu.
3. Tap `Add to Home screen` or `Install app`.

iPhone Safari:

1. Open the website in Safari.
2. Tap the Share button.
3. Tap `Add to Home Screen`.

## About notifications

This starter supports local browser notifications and includes a service worker with a push event handler.

However, true broadcast push notifications require one more component: a push notification service or a small server that stores user subscriptions and sends push messages. For a low-budget conference, the easiest first version is to use the News page plus email, WhatsApp, Slack, or Teams for urgent changes. Add true push later only if needed.
