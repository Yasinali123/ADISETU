export default async function handler(req, res) {
  const apiKey = process.env.DATA_GOV_API_KEY || '';
  if (!apiKey) {
    return res.status(200).json({ success: false, isLive: false, records: [] });
  }

  try {
    const resourceId = '9ef84268-d588-465a-a308-a864a43d0070';
    const districtParam = req.query?.district
      ? `&filters[district]=${encodeURIComponent(String(req.query.district))}`
      : '';
    const url =
      `https://api.data.gov.in/resource/${resourceId}?api-key=${encodeURIComponent(apiKey)}` +
      `&format=json&limit=12&filters[state]=Jharkhand${districtParam}`;

    const apiRes = await fetch(url);
    if (!apiRes.ok) {
      return res.status(200).json({ success: false, isLive: false, records: [] });
    }

    const data = await apiRes.json();
    const records = Array.isArray(data.records)
      ? data.records
          .map((r) => ({
            crop: r.commodity || 'Crop',
            hi: r.variety || r.grade || 'Local',
            unit: '₹ / Quintal',
            price: Number(r.modal_price || r.max_price || r.min_price || 0),
            change: r.min_price && r.max_price ? `₹${r.min_price}-${r.max_price}` : 'Live',
            trend: 'flat',
            mandi: `${r.market || ''}${r.district ? ` (${r.district})` : ''}`.trim() || 'Jharkhand',
          }))
          .filter((r) => r.price > 0)
      : [];

    return res.status(200).json({ success: true, isLive: records.length > 0, records });
  } catch {
    return res.status(200).json({ success: false, isLive: false, records: [] });
  }
}
