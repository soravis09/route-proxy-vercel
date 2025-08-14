// Serverless function (Node.js) for Vercel
// Calls Google Routes v2 with traffic awareness and returns simplified result.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'method_not_allowed' });
  }
  try {
    const GOOGLE_KEY = process.env.GOOGLE_MAPS_API_KEY;
    if (!GOOGLE_KEY) {
      return res.status(500).json({ error: 'missing_google_api_key' });
    }
    const { origin, destination, waypoints = [], departureTime } = req.body || {};

    if (!origin || !destination || typeof origin.lat !== 'number' || typeof destination.lat !== 'number') {
      return res.status(400).json({ error: 'invalid_body', hint: 'Provide origin/destination with lat,lng' });
    }

    const routesBody = {
      origin: { location: { latLng: { latitude: origin.lat, longitude: origin.lng } } },
      destination: { location: { latLng: { latitude: destination.lat, longitude: destination.lng } } },
      travelMode: "DRIVE",
      routingPreference: "TRAFFIC_AWARE",
      computeAlternativeRoutes: false,
      routeModifiers: { avoidTolls: false, avoidHighways: false, avoidFerries: false },
      polylineQuality: "OVERVIEW",
      ...(Array.isArray(waypoints) && waypoints.length > 0
        ? { intermediates: waypoints.map(w => ({ location: { latLng: { latitude: w.lat, longitude: w.lng } } })) }
        : {}),
      ...(departureTime ? { departureTime } : {})
    };

    const r = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": GOOGLE_KEY,
        "X-Goog-FieldMask": "routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline,routes.legs.distanceMeters,routes.legs.duration"
      },
      body: JSON.stringify(routesBody)
    });

    if (!r.ok) {
      const errText = await r.text();
      return res.status(500).json({ error: "routes_api_error", detail: errText });
    }
    const data = await r.json();
    const route = data?.routes?.[0];
    if (!route) return res.status(404).json({ error: "no_route_found" });

    const toSeconds = (iso) => {
      if (!iso) return null;
      if (/^\d+s$/.test(iso)) return Number(iso.slice(0, -1));
      const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso);
      if (!m) return null;
      const h = Number(m[1] || 0), min = Number(m[2] || 0), s = Number(m[3] || 0);
      return h * 3600 + min * 60 + s;
    };

    const result = {
      distance_m: route.distanceMeters ?? null,
      duration_s: toSeconds(route.duration),
      polyline: route.polyline?.encodedPolyline ?? null,
      legs: Array.isArray(route.legs) ? route.legs.map(l => ({
        distance_m: l.distanceMeters ?? null,
        duration_s: toSeconds(l.duration)
      })) : []
    };

    return res.status(200).json(result);
  } catch (e) {
    return res.status(500).json({ error: "proxy_error", detail: String(e) });
  }
}
