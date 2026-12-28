/**
 * Browser GPS Geolocation & Reverse Geocoding helper for AdiSetu.
 * Detects real coordinates via navigator.geolocation.getCurrentPosition
 * and resolves them to Village/City, District, State, and Country.
 */

export const detectGpsPosition = (options = {}) => {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      const err = new Error('Location detection is not supported by this browser.');
      err.code = 'UNSUPPORTED';
      return reject(err);
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        resolve({
          lat: Number(latitude.toFixed(5)),
          lon: Number(longitude.toFixed(5)),
          accuracy: Math.round(accuracy || 0),
          timestamp: position.timestamp || Date.now(),
        });
      },
      (geoErr) => {
        let message = 'Unable to detect your location. Please select it manually.';
        let code = 'UNKNOWN';
        if (geoErr.code === 1) {
          code = 'PERMISSION_DENIED';
          message = 'Location permission denied. Please allow location access in browser settings or pick your district manually.';
        } else if (geoErr.code === 2) {
          code = 'POSITION_UNAVAILABLE';
          message = 'GPS is disabled or location is unavailable. Please turn on device location or select manually.';
        } else if (geoErr.code === 3) {
          code = 'TIMEOUT';
          message = 'Location request timed out due to weak signal or slow internet. Please retry or select manually.';
        }
        const err = new Error(message);
        err.code = code;
        reject(err);
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 5 * 60 * 1000, // Reuse fix younger than 5 minutes
        ...options,
      }
    );
  });
};

export const reverseGeocodeCoords = async (lat, lon) => {
  // 1. Try server proxy (/api/reverse-geocode)
  try {
    const res = await fetch(
      `/api/reverse-geocode?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`,
      { signal: AbortSignal.timeout(10000) }
    );
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      if (res.ok && data.success && data.location) {
        return data.location;
      }
    }
  } catch {
    // Fall through to BigDataCloud client endpoint
  }

  // 2. Direct client fallback (free, no key required, CORS-enabled)
  const bdcRes = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
      lat
    )}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`,
    { signal: AbortSignal.timeout(10000) }
  );

  if (!bdcRes.ok) {
    throw new Error('Could not convert GPS coordinates into a place name.');
  }

  const data = await bdcRes.json();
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

  return {
    lat,
    lon,
    village,
    city,
    district,
    state,
    country,
    displayName: parts.join(', ') || `${lat.toFixed(3)}, ${lon.toFixed(3)}`,
    source: 'bigdatacloud-client',
  };
};
