// Serverless function (Node.js) for Vercel
// Calls Distance Matrix API and returns a simplified matrix of distance (m) & duration (s)
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'method_not_allowed' });
  }
  try {
    const GOOGLE_KEY = process.env.GOOGLE_MAPS_API_KEY;
    if (!GOOGLE_KEY) {
      return res.status(500).json({ error: 'missing_google_api_key' });
    }
    const { origins, destinations, departure_time } = req.body || {};
    if (!Array.isArray(origins) || !Array.isArray(destinations) || origins.length === 0 || destinations.length === 0) {
      return res.status(400).json({ error: 'invalid_body', hint: 'Provide non-empty origins[] and destinations[]' });
    }

    const params = new URLSearchParams({
      key: GOOGLE_KEY,
      mode: "driving",
      units: "metric",
      traffic_model: "best_guess",
      departure_time: departure_time || "now"
    });
    params.set("origins", origins.map(o => `${o.lat},${o.lng}`).join("|"));
    params.set("destinations", destinations.map(d => `${d.lat},${d.lng}`).join("|"));

    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?${params.toString()}`;
    const r = await fetch(url);
    if (!r.ok) {
      const errText = await r.text();
      return res.status(500).json({ error: "matrix_api_error", detail: errText });
    }
    const data = await r.json();
    if ((data.status || "OK") !== "OK") {
      return res.status(500).json({ error: "matrix_bad_status", detail: data.status });
    }

    const matrix = (data.rows || []).map(row =>
      (row.elements || []).map(el => ({
        distance_m: el?.distance?.value ?? null,
        duration_s: el?.duration_in_traffic?.value ?? el?.duration?.value ?? null
      }))
    );

    return res.status(200).json({ matrix });
  } catch (e) {
    return res.status(500).json({ error: "proxy_error", detail: String(e) });
  }
}
