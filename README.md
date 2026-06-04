# LabSync - Smart Laboratory Inventory & Component Management System

A web-based laboratory component management system with three distinct user tiers (Student, Working Student/Staff, Faculty/Admin), real-time hardware integration via ESP32 gateways, QR code tracking, and scheduling capabilities.

## Architecture

```
┌─────────────────────────────┐
│       Next.js App           │
│  (Port 3000 - Single Server)│
│                             │
│  ┌───────────────────────┐  │
│  │  Frontend (Pages)     │  │
│  │  /                    │  │
│  │  /inventory           │  │
│  │  /transactions        │  │
│  │  /schedule            │  │
│  └───────────────────────┘  │
│                             │
│  ┌───────────────────────┐  │
│  │  Backend (API Routes) │  │
│  │  /api/components      │  │
│  │  /api/transactions    │  │
│  │  /api/schedules       │  │
│  └───────────────────────┘  │
└──────────────┬──────────────┘
               │
      ┌────────┴────────┐
      │ Mosquitto MQTT  │
      │ Broker (1883)   │
      └────────┬────────┘
               │
      ┌────────┴────────┐
      │ ESP32 Gateway   │
      │ (Locks, Sensors │
      │  QR, Camera)    │
      └─────────────────┘
```

## Project Structure

| Directory | Description |
|-----------|-------------|
| `frontend/` | Unified Next.js app: frontend pages + backend API routes |
| `esp32_gateway/` | ESP32 firmware skeleton for hardware control |
| `mosquitto/` | MQTT broker configuration |

## Quick Start

### 1. Install
```bash
npm install
```

### 2. Run
```bash
npm run dev
```
Open `http://localhost:3000` — frontend and API work on one server.

### 3. API Endpoints
- `GET /api/components` — List all components
- `POST /api/components` — Add component
- `GET /api/components/:id` — Get component
- `PUT /api/components/:id` — Update component
- `DELETE /api/components/:id` — Delete component
- `POST /api/transactions/borrow` — Borrow item
- `POST /api/transactions/return` — Return item
- `GET /api/schedules` — List schedules
- `POST /api/schedules` — Create schedule
- `PUT /api/schedules/:id` — Update schedule
- `DELETE /api/schedules/:id` — Delete schedule

## Features

| Feature | Status |
|---------|--------|
| Component Inventory CRUD | ✅ |
| Borrow/Return Workflows | ✅ |
| Schedule Management | ✅ |
| QR Code Generation | 🚧 |
| Hardware Integration (ESP32) | 🚧 |
| Role-Based Access Control | 🚧 |
| Real-Time Status Updates | 🚧 |

## Team
Joey Arreglo, Christian Alfanta, Maria Mhikyla Jayno, Dorothy Biatriz B. Capa
