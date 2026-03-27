# Market Monitor (Backend: Node.js+TS+MongoDB, Frontend: Next.js TSX)

## 1) Local MongoDB (Docker)

```bash
docker compose up -d
```

## 2) Backend

```bash
cd backend
npm i
npm run dev
```

Backend avtomatik:

- 15 ta default aktivni seed qiladi (metals/energy/agri/fx/index)
- Agar bazada pricepoint bo‘lmasa, Yahoo Finance’dan REAL narxlarni (default: 450 kun) yuklab oladi

## 3) Frontend

```bash
cd ../frontend
npm i
cp .env.local.example .env.local
npm run dev
```

Open: http://localhost:3000

## Manual seed (ixtiyoriy)

Aktivlar seed:

```bash
curl -X POST http://localhost:4000/api/assets/seed
```

Yahoo’dan real data sync:

```bash
curl -X POST "http://localhost:4000/api/provider/yahoo/sync?days=450"
```

Frontend: Headerda Theme (dark/light), Rang (accent) va Til (UZ/RU/EN) bor. Sidebar multiselect checkbox (Select all) bor.

## Free data provider: Yahoo Finance (no API key)

Backend pulls daily prices from Yahoo Finance automatically when database is empty (first run).

Manual sync:

- `POST /api/provider/yahoo/sync?days=60`
- `GET /api/provider/yahoo/status`

Troubleshooting (no data):

- MongoDB ishlayotganini tekshiring (connection log).
- Backend logida `Initial Yahoo sync done` chiqishi kerak.
- Test: `GET http://localhost:4000/api/assets` va `GET http://localhost:4000/api/data/kpi`
