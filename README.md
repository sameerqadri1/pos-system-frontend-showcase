# 🏬 Enterprise Financial WebApp UI Development

<div align="center">

![React](https://img.shields.io/badge/React-18.2-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2.11-764ABC?style=for-the-badge&logo=redux&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5.2-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Recharts](https://img.shields.io/badge/Recharts-2.8-22C55E?style=for-the-badge&logo=chart.js&logoColor=white)

**A high-performance, modular, and responsive Financial & Point of Sale (POS) Web Application Interface built for Enterprise systems.**

[Key Features](#-key-features) • [Tech Stack & Architecture](#-tech-stack--architecture) • [Project Structure](#-project-structure) • [Getting Started](#-getting-started)

</div>

---

## 💻 Tech Stack & Architecture

This application is engineered as a scalable Single Page Application (SPA) following modern React & Redux architecture patterns:

| Layer | Technologies Used | Description |
| :--- | :--- | :--- |
| **UI Framework** | **React 18** | Functional components, custom hooks, and concurrent features |
| **State Management** | **Redux Toolkit + React Redux** | Centralized global state slices for cart, transactions, sales, and auth |
| **Styling & Design** | **Tailwind CSS + Radix UI** | Modern utility-first design system with accessible UI primitives |
| **Data Visualization** | **Recharts** | Interactive revenue, profit analytics, and stock trend graphs |
| **Build & Tooling** | **Vite 5** | Lightning-fast HMR development and optimized production bundling |
| **Local Storage / Offline**| **Dexie.js (IndexedDB)** | High-speed local database caching for offline terminal operations |
| **Document Export** | **jsPDF + AutoTable + JSBarcode** | Dynamic generation of PDF invoices, thermal receipts, and barcode tags |

---

## 🌟 Key Features

### 🛒 1. Interactive Checkout Terminal & Sales Operations
- **Instant Product Search & Barcode Scanning**: Sub-millisecond item lookup with barcode reader integration (`html5-qrcode` & `jsbarcode`).
- **Real-Time Cart Engine**: Dynamic item pricing, customer-specific discounts, order-level taxes, and instant total calculations managed via **Redux Toolkit**.
- **Multi-Method Payments**: Cash, Card, Electronic Transfer, and Customer Ledger Credit billing.
- **Invoice & Thermal Printing**: Auto-formatting for thermal receipt printers and downloadable PDF invoices.

### 📊 2. Executive Analytics & Financial Dashboard
- **Revenue & Margin Metrics**: Real-time sales volume, gross profit margin breakdown, and daily revenue streams visualized with **Recharts**.
- **Inventory Velocity**: Top-selling products, slow-moving items, and stock reorder indicators.
- **Transaction History**: Searchable sales logs with split payment status and return management.

### 📦 3. Product Catalog & Inventory Operations
- **Variant & Batch Management**: Multi-unit pricing (wholesale vs. retail), batch expiration dates, and SKU tracking.
- **Stock Movement Alerts**: Automated low-stock indicators and reorder notifications.
- **Category Hierarchy**: Tree-structured product categorizations with search filters.

### 👥 4. Customer & Supplier Ledgers
- **Accounts Receivable / Payable**: Detailed customer ledger histories, outstanding credit limits, and settlement records.
- **Supplier Order Management**: Track purchase orders, incoming shipments, and vendor balances.

---

## 📂 Project Structure

```text
financial-webapp-ui-development/
├── src/
│   ├── assets/              # Icons, logos, and static design assets
│   ├── components/          # Reusable UI components (Modals, Tables, Cards, Inputs)
│   ├── features/            # Feature-based domain modules
│   ├── hooks/               # Custom React hooks (UI state, local caching, printing)
│   ├── pages/               # Top-level route views (POS Terminal, Dashboard, Products, Sales, Reports)
│   ├── services/            # Mock API services, PDF generators, and sync utilities
│   ├── store/               # Redux Toolkit store config, RTK Query services, and slices
│   │   ├── slices/          # Global state slices (cartSlice, saleSlice, authSlice, etc.)
│   │   └── store.js         # Redux store initialization
│   └── utils/               # Formatters, calculations, and helper functions
├── public/                  # Static web assets
├── package.json             # Dependencies and script definitions
├── tailwind.config.js       # Custom design system theme tokens
├── vite.config.mjs          # Vite build configuration
└── README.md                # Documentation showcase
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: `v18.0.0` or higher
- **npm** or **pnpm**

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/sameerqadri1/financial-webapp-ui-development.git
   cd financial-webapp-ui-development
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open your browser at `http://localhost:5173` to explore the interactive interface.

4. **Build for production**:
   ```bash
   npm run build
   ```

---

## 📄 License & Showcase Notice

This repository is maintained as a **Frontend UI Showcase** demonstrating React component architecture, Redux Toolkit state management, and modern design systems.
