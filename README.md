# GoldieDo 🐠

A cheerful, full-stack task management web app with a living goldfish aquarium theme — built with **React**, **TypeScript**, **Node.js**, and **PostgreSQL**.

> 🔗 **Live Demo:** https://goldiedo.vercel.app

## Preview

| Light Mode | Dark Mode |
| :---: | :---: |
| ![GoldieDo Light Mode](docs/screenshots/dashboard-light.png) | ![GoldieDo Dark Mode](docs/screenshots/dashboard-dark.png) |

---

## Features

- **Multiple Views:** Switch effortlessly between **List**, **Kanban** (drag & drop), **Calendar**, and **Gantt** timeline views.
- **Smart Filters & Productivity:** All, Today, Upcoming, Overdue, Completed, quick deadline presets, inline double-click rename, and a built-in **Pomodoro Focus Timer**.
- **Team Collaboration:** Share tasks via assignees, threaded comments, per-task Markdown notes, and authenticated file attachments.
- **Modern UX:** Quick Command Palette (`Ctrl + K`), Dark / Light mode with animated Sun–Moon transition, **English / Vietnamese (VI/EN)** switcher, responsive mobile drawer, and interactive Goldie mascot.
- **Authentication:** Sign in with **Google (OAuth 2.0)** or **Email / Username + Password**.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons *(Vercel)*
- **Backend:** Node.js, Express 5, TypeScript *(Render)*
- **Database:** PostgreSQL 16 *(Neon Cloud)*

## Security

- Password hashing with `bcrypt`, JWT authentication, and per-task access control
- 100% parameterized SQL queries, IP-based rate limiting, CORS origin allowlisting, HTTP security headers, and DNS MX email validation
