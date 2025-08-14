# Route Proxy (Vercel) — Google Maps ⇄ ChatGPT Actions

This small proxy lets ChatGPT call **real Google Maps distances/ETAs** safely via your server.
It exposes two HTTP endpoints:

- `POST /api/route` → Calls **Routes v2** (traffic-aware) to get total distance, duration, legs, and an overview polyline.
- `POST /api/matrix` → Calls **Distance Matrix** (traffic-aware) to get pairwise distances/durations.

## 1) Deploy to Vercel (recommended)

1. **Fork or upload** these files to a new Git repo.
2. Go to **Vercel → New Project** and import your repo.
3. In *Project Settings → Environment Variables*, add:
   - `GOOGLE_MAPS_API_KEY` = **your Google Maps API key**
4. Deploy. Your public base URL will look like `https://your-app.vercel.app`.

Test locally (optional):
```bash
npm i
npm run dev
# or: vercel dev
```

## 2) Endpoints

### POST /api/route
**Body**
```json
{
  "origin": {"lat": 14.06295, "lng": 99.42998},
  "destination": {"lat": 13.76665, "lng": 99.68995},
  "waypoints": [{"lat": 13.87059, "lng": 99.91626}, {"lat": 13.95815, "lng": 99.91516}],
  "departureTime": "now"  // or ISO datetime, optional
}
```

**Response**
```json
{
  "distance_m": 12345,
  "duration_s": 2345,
  "polyline": "encoded_polyline_string",
  "legs": [
    {"distance_m": 1111, "duration_s": 222},
    {"distance_m": 2222, "duration_s": 333}
  ]
}
```

### POST /api/matrix
**Body**
```json
{
  "origins": [{"lat": 14.06295, "lng": 99.42998}],
  "destinations": [{"lat": 13.76665, "lng": 99.68995}],
  "departure_time": "now"
}
```
**Response**
```json
{
  "matrix": [
    [{"distance_m": 12345, "duration_s": 2345}]
  ]
}
```

## 3) OpenAPI for ChatGPT Actions

Use `openapi.yaml` in this repo when adding an Action in ChatGPT.
**Replace** `https://YOUR_VERCEL_URL` in the schema with your actual deployed URL.

## 4) Notes
- Keep your API key in **Vercel Environment Variables** only.
- These endpoints are **server-side only**; never paste the key into prompts.
- Routes v2 requires `X-Goog-FieldMask`; the proxy sets it for you.
