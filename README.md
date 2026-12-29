<div align="center">

# 🎙️ VyaparVoice

### **Unified B2B Wholesale E-Commerce & Multilingual AI Voice Billing Platform**

[![MERN Stack](https://img.shields.io/badge/Stack-MERN-orange?style=for-the-badge)](https://www.mongodb.com/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Express 5](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-Real--Time-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io/)

**VyaparVoice** unifies a full-scale **B2B Wholesale Storefront** with a **Multilingual AI Voice Billing POS** (Marathi, Hindi, English) on a single **MongoDB Atlas + Express + React + Node.js** architecture—built for retail shopkeepers, counter billing operators, and store administrators.

</div>

---

## ✨ Key Highlights

- **Three Dedicated Role-Based Portals**:
  1. **Citizen / Retailer Storefront** (`customer`): Browse wholesale catalog, search in English/Marathi/Hindi, MOQ-enforced cart drawer, UPI checkout & payment proof upload, live Socket.IO order tracking, and self-service order cancellation.
  2. **Counter Voice Billing POS** (`billing`): Hands-free continuous speech recognition in **Marathi (`mr-IN`)**, **Hindi (`hi-IN`)**, and **English (`en-IN`)**, custom Levenshtein fuzzy matcher, interactive disambiguation cards, automated unit conversions (`bag`, `tin`, `dozen`, `packet`, `gram ↔ kg`), 42-column thermal receipt preview, and POS bill history with delete/reprint.
  3. **Admin Control Center** (`admin`): Unified Web + POS revenue dashboard, inventory & multilingual alias management, drag-and-drop **Bulk CSV/JSON Import**, B2B order & UPI payment verification, POS bill management, Voice NLP transcript analytics, staff/user management, and store/GST/UPI settings.
- **Dual Theme System**: Built-in **Light** (Warm Alabaster & Deep Slate) and **Dark** (Midnight Navy-Slate & Warm Amber) themes with a persistent top-right toggle.
- **Zero-Friction Auto-Seeding**: Automatically seeds default Admin, Billing Staff, and Citizen accounts, **30 multilingual wholesale products**, and store settings on first startup.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    subgraph Client ["React 19 + Vite + Tailwind (client/)"]
        A["Citizen Storefront\n(/shop, /orders, /checkout)"]
        B["Voice Billing POS\n(/voice-billing, /voice-bills)"]
        C["Admin Console\n(/admin/*)"]
        NLP["Voice NLP Engine\n(Web Speech API + Levenshtein)"]
        B --> NLP
    end

    subgraph Server ["Express 5 + Socket.IO API (server/)"]
        API["REST API (/api/*)\nJWT Auth + Role Guards"]
        WS["Socket.IO\n(Live Orders & POS Alerts)"]
        PRINT["42-Col Thermal\nReceipt Formatter"]
    end

    DB[("MongoDB Atlas\n6 Mongoose Models")]
    CDN["Cloudinary\n(Image Upload)"]

    A <--> API
    B <--> API
    C <--> API
    Client <--> WS
    API <--> DB
    API --> PRINT
    API --> CDN
```

---

## 🎙️ Multilingual Voice NLP Pipeline

VyaparVoice's client-side NLP engine (`client/src/utils/voiceParser.js`) processes spoken transcripts in real time:

1. **Voice Command Detection** (Marathi, Hindi, English + Devanagari):
   - `cancel last` / `mageel kaadh` / `मागचा काढ` → removes the last line item
   - `remove [item]` / `kaadh [item]` / `हटाओ [item]` → removes a specific item
   - `clear bill` / `navi bill` / `बिल क्लिअर` → resets the active bill
2. **Multilingual Number & Unit Parsing**:
   - Supports English, Marathi, Hindi, and Devanagari numbers (`ek`/`एक` → `1`, `shambhar`/`शंभर` → `100`, `ardha`/`अर्धा` → `0.5`, `dhed`/`दीड` → `1.5`).
   - Maps units (`kilo`/`किलो` → `kg`, `darjan`/`डझन` → `dozen`, `bora`/`पोतं` → `bag`, `tin`, `packet`) and converts to each product's base unit.
3. **Levenshtein Fuzzy Matching & Disambiguation**:
   - Matches spoken queries against product canonical names and multilingual aliases (Devanagari + Romanized) with substring boosting and a `0.45` similarity threshold.
   - When top candidates are close in confidence, presents an interactive **Disambiguation Card** with confidence bars.
4. **Transcript Analytics**:
   - Logs every utterance (matched/unmatched, confidence, language) to MongoDB (`TranscriptLog`) for admin review.

---

## 📁 Monorepo Structure

```text
vyaparvoice/
├── package.json                  # Root monorepo scripts (dev:server, dev:client, build:client, seed)
├── .gitignore
├── README.md
├── server/                       # Express 5 + Mongoose 9 + Socket.IO Backend
│   ├── server.js                 # App entry point, middleware, Socket.IO & auto-seed
│   ├── .env.example              # Environment template
│   └── src/
│       ├── config/               # db.js (MongoDB Atlas), cloudinary.js, socket.js
│       ├── controllers/          # auth, product, order, bill, log, admin, upload
│       ├── middleware/           # authenticateToken, requireRole, rateLimiter, upload
│       ├── models/               # User, Product, Order, Bill, TranscriptLog, Settings
│       ├── routes/               # REST API route modules
│       └── scripts/              # seedAll.js (users, 30 products, settings)
└── client/                       # React 19 + Vite + Tailwind + Zustand Frontend
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── api/                  # Axios instance with JWT refresh interceptor
        ├── components/           # admin/, common/, layout/, shop/, voice/
        ├── hooks/                # useVoice.js (Web Speech API), useBill.js
        ├── pages/                # 13 storefront/POS/auth pages + 9 admin/ pages
        ├── store/                # authStore.js, cartStore.js, themeStore.js
        └── utils/                # voiceParser.js, formatPrice.js, constants.js
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** v18+
- **MongoDB Atlas** cluster URI

### 1. Install Dependencies
```powershell
npm run install:all
```

### 2. Configure Environment Variables
Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`:

```env
# server/.env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/wholesale_db?retryWrites=true&w=majority
JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret
CLIENT_URL=http://localhost:5173
```

### 3. Run Locally
Open two terminals from the repository root:

```powershell
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:server

# Terminal 2 — Frontend App (http://localhost:5173)
npm run dev:client
```

---

## 🔐 Demo Credentials

Use the **Quick Demo Login** cards on `/login` or sign in manually:

| Portal / Role | Identifier | Password | Landing Route |
| :--- | :--- | :--- | :--- |
| **Admin Console** | `admin@mystore.com` or `admin` | `Admin@123456` | `/admin/dashboard` |
| **Counter Voice POS** | `billing@mystore.com` or `billing` | `bill123` | `/voice-billing` |
| **Citizen / Retailer** | `customer@mystore.com` | `cust123` | `/shop` |

---

## 📡 API Reference Overview

| Module | Base Path | Key Endpoints |
| :--- | :--- | :--- |
| **Auth** | `/api/auth` | `POST /register`, `POST /login`, `POST /refresh-token`, `POST /logout`, `GET /me` |
| **Products** | `/api/products` | `GET /`, `GET /voice-catalog`, `GET /slug/:slug`, `POST /`, `POST /bulk`, `PUT /:id`, `DELETE /:id` |
| **Orders** | `/api/orders` | `POST /`, `GET /my-orders`, `PUT /:id/cancel`, `POST /:id/payment-proof`, `GET /admin/all`, `PUT /:id/status`, `PUT /:id/verify-payment`, `DELETE /:id` |
| **Voice Bills** | `/api/bills` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `POST /:id/print`, `DELETE /:id` |
| **Voice Logs** | `/api/logs` | `POST /`, `GET /` (with match-rate & language analytics) |
| **Admin** | `/api/admin` | `GET /dashboard`, `GET /users`, `POST /users`, `PUT /users/:id/toggle`, `DELETE /users/:id`, `GET/PUT /settings` |
| **Uploads** | `/api/upload` | `POST /` (Cloudinary with base64 fallback) |

---

<div align="center">
Built with ❤️ using the MERN Stack • <strong>VyaparVoice</strong>
</div>
