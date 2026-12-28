/**
 * Serverless Reverse Geocoding Endpoint (/api/reverse-geocode)
 * Converts GPS latitude & longitude into readable village/city, district, state & country.
 * Uses OpenStreetMap Nominatim with BigDataCloud fallback for high reliability.
 */

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const lat = Number(req.query?.lat);
  const lon = Number(req.query?.lon);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return res.status(400).json({
      success: false,
      error: 'Valid latitude and longitude coordinates are required.',
    });
  }

  // 1. Primary: OpenStreetMap Nominatim
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lon)}&zoom=14&addressdetails=1&accept-language=en`;

    const r = await fetch(url, {
      headers: {
        'User-Agent': 'AdiSetu-FarmApp/1.0 (https://adisetu.vercel.app)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (r.ok) {
      const data = await r.json();
      const addr = data.address || {};
      const village =
        addr.village ||
        addr.hamlet ||
        addr.suburb ||
        addr.neighbourhood ||
        addr.locality ||
        '';
      const city = addr.city || addr.town || addr.municipality || '';
      const district = (
        addr.state_district ||
        addr.county ||
        addr.district ||
        city ||
        ''
      )
        .replace(/\s+district$/i, '')
        .trim();
      const state = addr.state || '';
      const country = addr.country || '';

      const parts = [village || city, district !== (village || city) ? district : '', state].filter(
        Boolean
      );
      const displayName = parts.join(', ') || data.display_name || `${lat.toFixed(3)}, ${lon.toFixed(3)}`;

      return res.status(200).json({
        success: true,
        location: {
          lat,
          lon,
          village,
          city,
          district,
          state,
          country,
          displayName,
          source: 'nominatim',
        },
      });
    }
  } catch (err) {
    console.warn('[reverse-geocode] Nominatim failed, trying fallback:', err.message);
  }

  // 2. Fallback: BigDataCloud client-free reverse geocoding
  try {
    const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
      lat
    )}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`;

    const r = await fetch(bdcUrl, { signal: AbortSignal.timeout(8000) });
    if (r.ok) {
      const data = await r.json();
      const village = data.locality || '';
      const city = data.city || '';
      const admin = data.localityInfo?.administrative || [];
      const distEntry =
        admin.find((a) => /district/i.test(a.description || '') || a.adminLevel === 5) || null;
      const district = (distEntry?.name || city || village || '')
        .replace(/\s+district$/i, '')
        .trim();
      const state = data.principalSubdivision || '';
      const country = data.countryName || '';

      const parts = [village || city, district !== (village || city) ? district : '', state].filter(
        Boolean
      );
      const displayName = parts.join(', ') || `${lat.toFixed(3)}, ${lon.toFixed(3)}`;

      return res.status(200).json({
        success: true,
        location: {
          lat,
          lon,
          village,
          city,
          district,
          state,
          country,
          displayName,
          source: 'bigdatacloud',
        },
      });
    }
  } catch (err) {
    console.warn('[reverse-geocode] BigDataCloud fallback failed:', err.message);
  }

  return res.status(502).json({
    success: false,
    error: 'Could not determine place name from GPS coordinates. You can select your district manually.',
  });
}
