# Admin Console Guide (`shoply-admin`)

## Key Pages & Backend Endpoints

All live requests go through `src/lib/api.ts` using Bearer JWT authentication (account must have `role === "admin"`).

| Page | Purpose | Endpoints Used |
| --- | --- | --- |
| `DashboardPage` | Revenue, order count, status breakdown, low stock | `GET /admin/analytics` |
| `OrdersPage` | Filter/search orders, expire stale unpaid orders | `GET /admin/orders`, `POST /admin/orders/expire-stale` |
| `OrderDetailPage` | Update status & notify customer, assign rider & generate 4-digit PIN | `PATCH /admin/orders/:id/status`, `POST /admin/orders/:id/assign-rider`, `GET /admin/riders` |
| `ProductsPage` / `ProductEditorPage` | Create/edit/delete products, variation stock, presigned uploads | `GET /products`, `POST /admin/products`, `PATCH /admin/products/:id`, `DELETE /admin/products/:id`, `PATCH /admin/products/:id/stock`, `POST /admin/uploads/presign` |
| `CategoriesPage` | Manage product categories | `GET /admin/categories`, `POST /admin/categories` |
| `PromosPage` | Create/update promo codes | `GET /admin/promos`, `POST /admin/promos` |
| `BannersPage` | Manage home promo carousel banners | `GET/POST /admin/banners`, `PATCH/DELETE /admin/banners/:id` |
| `CustomersPage` | View customer directory | `GET /admin/customers` |
| `RidersPage` | Live Mapbox fleet map, approve/reject/suspend riders, inspect KYC docs, reassign deliveries, audit payouts | `GET /admin/riders`, `PATCH /admin/riders/:id/verification`, `GET /admin/riders/:id/documents`, `GET /admin/deliveries`, `POST /admin/deliveries/:id/reassign`, `GET /admin/rider-payouts` |
| `SettingsPage` | Create admin staff accounts, ping `/api/health`, manage session | `GET/POST /admin/staff`, `GET /health` |

## Interactive Demo Mode

Click **Launch Interactive Demo Mode** on `/login` to explore the console with an in-memory store (`src/lib/demoData.ts`) — no live API calls or admin credentials are required.
