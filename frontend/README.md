# LabSync Frontend

Modern Next.js 14 dashboard for the LabSync Laboratory Component Management System.

## Tech Stack
- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **React 18**

## Getting Started

### Prerequisites
- Node.js 18+
- Backend server running on `http://localhost:3000`

### Installation
```bash
npm install
```

### Run Dev Server
```bash
npm run dev
```
Visit `http://localhost:3001` (or `3000` if you adjust the port in `.env.local`).

### Environment
Create `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

## Features
- **Dashboard**: Real-time overview of inventory, low-stock alerts, and active schedules
- **Inventory**: View/add components, track availability and QR codes
- **Transactions**: Borrow/return workflows with form validation and status feedback
- **Schedule**: Create/manage equipment schedules with conflict detection
- **Responsive**: Mobile-first design with Tailwind CSS

## Project Structure
```
src/
├── app/           # Next.js App Router pages
├── components/    # Reusable UI components
└── lib/           # API client and type definitions
```

## Build for Production
```bash
npm run build
npm start
```
