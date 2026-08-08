# 🏪 AI-Powered Voice Billing System

A full-stack wholesale billing application that replaces manual order entry with real-time, multilingual voice recognition — built for a shop handling hundreds of daily-use products across different packings, units, and rates.


![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-B73BFE?style=for-the-badge&logo=vite&logoColor=FFD62E)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![Render](https://img.shields.io/badge/Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)

---

## The Problem

Wholesale shops selling daily-use products often handle a large catalog of items with varying packings and rates. Customers speak orders aloud; staff manually type each item into a billing system — slow, repetitive, and error-prone at scale. This project replaces that manual step with voice, without introducing new risks like misheard rates or accidental data changes.

---

## Key Features

- 🎙️ **Real-time multilingual voice billing** — Marathi, Hindi, and English, powered by the Web Speech API with continuous listening
- 🧠 **Custom NLP voice parser** — Levenshtein distance-based similarity matching resolves spoken product names (including accent variations) against a database of items and their aliases in both Devanagari and Romanized script
- 🎯 **Smart disambiguation** — when a voice match is uncertain, the system shows top candidates instead of guessing, keeping billing accurate
- 🗣️ **Voice commands** — "cancel last item," "remove [item]," "clear bill" supported across all three languages
- 🔐 **Role-based access control** — separate Admin and Billing logins via JWT authentication; billing staff can never alter item rates or inventory, even by voice
- 📦 **Bulk inventory management** — drag-and-drop CSV/JSON import for adding or updating large item catalogs at once
- 🧾 **Thermal print-ready receipts** — formatted bill generation for ESC/POS-style thermal printers
- ⚖️ **Automatic unit conversion** — handles kg ↔ gram and custom multipliers (bag, tin, dozen, packet)
- 📊 **Voice transcript logging** — every recognized (and discarded) voice segment is logged for admin review, so aliases can be refined over time

---

## Why It's Reliable, Not Just "AI-Powered"

Voice recognition alone can't reliably tell a staff member's order apart from background noise or nearby conversation. Rather than relying on the model to be "smart enough," this system is built on three layers of control:

1. **Mic Toggle** — controls *when* audio is captured at all (explicit start/stop, not always-on listening)
2. **Pattern-Match Filtering** — controls *what* captured audio is acted on; only recognizable `item + quantity (+ unit)` patterns are processed, everything else is discarded silently
3. **Live Editable Bill** — controls *what actually gets billed*; every item appears on screen instantly and can be corrected before the final total is confirmed and printed

This layered design keeps the system dependable in a real, noisy shop environment — accuracy comes from the architecture, not just the speech model.

---

## Tech Stack

⚛️ **Frontend:** React 18 (Vite), custom hooks (`useVoice`, `useBill`, `useItems`), context-based auth, protected routes

🟢 **Backend:** Node.js, Express.js REST API, JWT authentication with bcrypt password hashing, role-based middleware

🐘 **Database:** PostgreSQL (Supabase), normalized schema with a dedicated item-aliases table for flexible multilingual matching

🎙️ **Voice:** Web Speech API — continuous listening with auto-restart, multilingual support (`mr-IN`, `hi-IN`, `en-IN`)

☁️ **Deployment:** Frontend on Vercel, backend on Render, database on Supabase

---

## Architecture Highlights

| Area | Detail |
|---|---|
| **Voice Recognition** | Web Speech API with continuous listening and auto-restart, multilingual support (Marathi/Hindi/English) |
| **NLP / Matching** | Custom Levenshtein distance algorithm with substring boosting and a configurable similarity threshold, alias-first matching |
| **Multilingual Parsing** | Understands spoken number words (e.g. शंभर → 100, pach → 5) and Devanagari unit words (किलो → kg) across all three languages |
| **Disambiguation** | When confidence between top matches is close, an interactive card with confidence indicators lets the user pick the right item |
| **Unit Conversions** | Automatic base-unit conversion with custom multipliers (bag, tin, dozen, packet) |
| **Authentication** | JWT-based auth, bcrypt password hashing, role-based middleware separating Admin and Billing access |
| **Admin Panel** | Full CRUD for inventory items, drag-and-drop bulk CSV/JSON import with preview, item activation/deactivation, voice transcript log viewer |
| **Print System** | Server-side receipt generation formatted for thermal printer output, with currency and local date/time formatting |

---

## Roles

**Admin** — manages the full item catalog: add, edit, deactivate items, manage aliases and rates, bulk import, and review voice transcript logs.

**Billing** — takes customer orders via voice or manual search, edits the live bill, and prints receipts. Structurally cannot access or alter pricing/inventory data, even through voice commands — this separation is enforced at the backend, not just hidden in the UI.

---

## Getting Started (Local Development)

```bash
# Clone the repository
git clone https://github.com/yash-raka/ai-powered-voice-billing-system.git
cd ai-powered-voice-billing-system

# Backend setup
cd backend
npm install
# Add a .env file with DATABASE_URL and JWT_SECRET
npm start

# Frontend setup (in a separate terminal)
cd frontend
npm install
npm run dev
```

---

## Roadmap

- [ ] Customer name and running credit ledger per bill
- [ ] Per-customer custom pricing
- [ ] Expanded alias coverage driven by transcript log review

---

## License

This project is available for reference and educational use. Reach out for collaboration or usage inquiries.
