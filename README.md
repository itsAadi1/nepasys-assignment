# Nepasys Product Explorer

A polished single-page React application that showcases a responsive product listing experience backed by the [DummyJSON products API](https://dummyjson.com/docs/products). The UI implements the full assignment brief, including every required feature, bonus, and optional enhancement.

## ✨ Highlights

- **Dynamic catalogue** – fetches products & categories with pagination and client-side caching.
- **Smart discovery controls** – real-time search, category dropdown, and sorting by price or rating.
- **Infinite scroll** – Intersection Observer loads the next batch just before you reach the end.
- **Responsive + themed UI** – glassmorphism cards, animated skeletons, and a dark/light toggle stored in `localStorage`.
- **Cart preview** – optimistic add-to-cart with subtotals and quantity tracking.

## 🧰 Tech Stack

- React 19 + Vite
- Vanilla CSS with design tokens and glass styling
- Fetch API + Intersection Observer (no extra dependencies)

## 🚀 Getting Started

```bash
# install dependencies
npm install

# start dev server
npm run dev

# lint
npm run lint

# production build
npm run build
```

Vite prints the local dev URL (usually http://localhost:5173). The DummyJSON API needs no API key, so the app works immediately.

## 📁 Project Structure

```
src/
├── App.jsx        # Filters, pagination, cart, theme logic
├── App.css        # Component styles + responsive grid
├── index.css      # Global resets + CSS variables for theming
└── main.jsx       # React entry point
```

## 📸 Demo

- Deploy on Vercel/Netlify or record a Loom walk-through and drop the link here.

## ✅ Possible Enhancements

- Persist cart selections with localStorage.
- Server-side search for the entire catalogue.
- Product detail drawer with image carousel.

---

Clean, simple, and focused on UX parity with the requirements. All core + bonus items ship out-of-the-box.
