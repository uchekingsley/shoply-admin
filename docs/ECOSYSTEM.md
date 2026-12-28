# Shoply Ecosystem & Connection Guide

All Shoply apps share a **single REST API backend** (`shoply-api`) hosted on Render. The mobile and web apps never communicate directly with each other — every state change flows through the API and PostgreSQL database.

## Repositories

| Repo | Role | Tech Stack | Production URL |
| --- | --- | --- | --- |
| [`uchekingsley/shoply-api`](https://github.com/uchekingsley/shoply-api) | Single source of truth for auth, catalog, orders, payments, riders, admin & notifications | Flask, SQLAlchemy, PostgreSQL, JWT, Paystack | `https://shoply-api-7wre.onrender.com/api` |
| [`uchekingsley/shoply`](https://github.com/uchekingsley/shoply) | Customer mobile app (browse, cart, checkout, order tracking, view delivery PIN) | Expo Router, React Native, TypeScript, Zustand | EAS Build / Expo Updates (`preview`, `production`) |
| [`uchekingsley/shoply-rider`](https://github.com/uchekingsley/shoply-rider) | Delivery partner app (KYC, accept jobs, pickup/transit status, enter PIN to complete) | Expo Router, React Native, TypeScript | EAS Build / Expo Updates (`preview`, `production`) |
| [`uchekingsley/shoply-admin`](https://github.com/uchekingsley/shoply-admin) | Store operations dashboard (manage catalog, orders, rider approval & assignment) | React, Vite | `https://uchekingsley.github.io/shoply-admin/` |

## Architecture Diagram

```mermaid
flowchart LR
    Customer["Customer App (shoply)"] -->|HTTPS / Bearer JWT| API["Shoply API (shoply-api on Render)"]
    Rider["Rider App (shoply-rider)"] -->|HTTPS / Bearer JWT| API
    Admin["Admin Dashboard (shoply-admin)"] -->|HTTPS / Bearer JWT| API
    API --> DB[(PostgreSQL)]
    API --> Paystack["Paystack (Payments & Transfers)"]
    API --> Supabase["Supabase Storage (KYC & POD Images)"]
```

## How to Connect All Repos

### Live Backend (Default)
- `shoply-admin`: set `VITE_API_URL=https://shoply-api-7wre.onrender.com/api` (configured in `.github/workflows/deploy.yml` and as fallback in `src/lib/api.ts`).
- Ensure `https://uchekingsley.github.io` is listed in `shoply-api`'s `ALLOWED_ORIGINS` env var.
- Mobile apps (`shoply`, `shoply-rider`): set `EXPO_PUBLIC_API_URL=https://shoply-api-7wre.onrender.com/api`.

### Local Backend
1. Run `shoply-api` locally on `http://localhost:5000`.
2. Set `VITE_API_URL=http://localhost:5000/api` in `shoply-admin/.env`.
3. Add Vite's origin (`http://localhost:5173`) to `ALLOWED_ORIGINS` in `shoply-api/.env` if overridden.
4. For mobile apps, use `http://<LAN_IP>:5000/api` (physical phone), `http://10.0.2.2:5000/api` (Android emulator), or `http://localhost:5000/api` (iOS simulator / Web).

## End-to-End Order & Delivery PIN Handover Flow

```mermaid
sequenceDiagram
    participant C as Customer App (shoply)
    participant A as Admin Dashboard
    participant API as Shoply API
    participant R as Rider App (shoply-rider)

    C->>API: POST /api/orders (checkout)
    API-->>C: status="Processing", timelineStep=1
    A->>API: POST /api/admin/orders/:id/assign-rider
    API-->>API: Creates DeliveryAssignment + 4-digit PIN
    C->>API: GET /api/orders/:id/tracking (polls every 15s)
    API-->>C: Shows rider info + 4-digit deliveryPin
    R->>API: POST /api/rider/deliveries/:id/accept
    R->>API: PATCH /api/rider/deliveries/:id/status (picked_up)
    API-->>C: Order status="Shipped", timelineStep=2
    R->>API: PATCH /api/rider/deliveries/:id/status (in_transit)
    API-->>C: Order status="In Transit", timelineStep=3
    Note over C,R: Customer shares 4-digit PIN upon package handover
    R->>API: POST /api/rider/deliveries/:id/complete (pin)
    API-->>C: Order status="Delivered", timelineStep=4 (PIN hidden)
```

## Shared Order Status Mapping

| Backend `status` | `timeline_step` | Customer Timeline Label | Triggered By |
| --- | :---: | --- | --- |
| `Processing` | `1` | Order Confirmed | Order created |
| `Shipped` | `2` | Packed & Shipped | Admin update or Rider `picked_up` |
| `In Transit` | `3` | Out for Delivery | Admin update or Rider `in_transit` |
| `Delivered` | `4` | Delivered | Admin update or Rider PIN completion |
| `Return Requested` | `4` | Delivered / Return Requested | Customer return request |
| `Cancelled` | `1` | Cancelled | Customer or Admin cancellation |

## Shared Input Validation Rules

- **Email:** `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`
- **Nigerian Phone:** strip spaces, `-`, and `()`, then match `/^(\+?234|0)(70|80|81|90|91)\d{8}$/`
- **Password Reset OTP:** exact 6 digits (`/^\d{6}$/`)
- **Delivery Verification PIN:** exact 4 digits (`/^\d{4}$/`)
