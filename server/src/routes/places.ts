import { Router } from 'express';
import { pgPool } from '../db';
import { asyncHandler } from '../utils/asyncHandler';
import { placeLimiter } from '../middleware/rateLimit';
import { HttpError } from '../middleware/error';

/**
 * Public catalogue endpoints. All public list/detail reads are restricted to
 * published records. User input is passed as query parameters, never SQL text.
 */
export const placesRouter = Router();

placesRouter.use(placeLimiter);

placesRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit ?? '20'), 10) || 20));
    const offset = (page - 1) * limit;

    const search = typeof req.query.q === 'string' ? req.query.q.trim() || null : null;
    const destinationId = typeof req.query.destination_id === 'string' ? req.query.destination_id : null;
    const kind = typeof req.query.kind === 'string' ? req.query.kind : null;
    const city = typeof req.query.city === 'string' ? req.query.city.trim() || null : null;
    const countryCode = typeof req.query.country_code === 'string' ? req.query.country_code.trim().toUpperCase() || null : null;

    if (destinationId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(destinationId)) {
      throw new HttpError(400, 'destination_id must be a valid UUID', 'validation');
    }
    if (countryCode && !/^[A-Z]{2}$/.test(countryCode)) {
      throw new HttpError(400, 'country_code must be a two-letter ISO code', 'validation');
    }

    const filters = [
      "status::text = 'published'",
      '($1::text IS NULL OR name ILIKE $1 OR slug ILIKE $1)',
      '($2::uuid IS NULL OR destination_id = $2::uuid)',
      '($3::text IS NULL OR kind::text = $3)',
      '($4::text IS NULL OR city ILIKE $4)',
      '($5::text IS NULL OR country_code = $5)',
    ].join(' AND ');
    const filterValues = [
      search ? `%${search}%` : null,
      destinationId,
      kind,
      city ? `%${city}%` : null,
      countryCode,
    ];

    const [countResult, listResult] = await Promise.all([
      pgPool.query(
        `SELECT COUNT(*)::int AS total FROM places WHERE ${filters}`,
        filterValues,
      ),
      pgPool.query(
        `SELECT id, slug, name, kind, destination_id, latitude, longitude,
                city, country_code, address_line, description, rating_avg,
                rating_count, price_level, data_source, status, featured,
                opening_hours, created_at
         FROM places
         WHERE ${filters}
         ORDER BY featured DESC, popularity DESC, created_at DESC
         LIMIT $6 OFFSET $7`,
        [...filterValues, limit, offset],
      ),
    ]);

    res.json({
      places: listResult.rows,
      page,
      limit,
      total: countResult.rows[0]?.total ?? 0,
    });
  }),
);

/** GET /api/places/:slug — public detail for a published place. */
placesRouter.get(
  '/:slug',
  asyncHandler(async (req, res) => {
    const { rows: [place] } = await pgPool.query(
      `SELECT id, slug, name, kind, destination_id, latitude, longitude,
              city, country_code, address_line, description, rating_avg,
              rating_count, price_level, currency, data_source, status,
              featured, opening_hours, phone, website, price_note,
              source_place_id, last_synced_at, created_at
       FROM places
       WHERE slug = $1 AND status::text = 'published'`,
      [req.params.slug],
    );

    if (!place) {
      throw new HttpError(404, 'Place not found', 'not_found');
    }

    res.json({ place });
  }),
);

/**
 * GET /api/places/nearby — proximity search requires explicit coordinates.
 * The numeric bounds prevent invalid PostGIS inputs and accidental world-scale scans.
 */
placesRouter.get(
  '/nearby',
  asyncHandler(async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radiusKm = Number(req.query.radius_km ?? 50);
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit ?? '20'), 10) || 20));

    if (!Number.isFinite(lat) || lat < -90 || lat > 90 ||
        !Number.isFinite(lng) || lng < -180 || lng > 180) {
      throw new HttpError(400, 'Valid lat and lng coordinates are required', 'validation');
    }
    if (!Number.isFinite(radiusKm) || radiusKm <= 0 || radiusKm > 500) {
      throw new HttpError(400, 'radius_km must be greater than 0 and no more than 500', 'validation');
    }

    const { rows: results } = await pgPool.query(
      `SELECT * FROM nearby_places(
         $1::float8, $2::float8, $3::float8, $4::int
       ) AS results(id TEXT, slug TEXT, name TEXT, kind TEXT, destination_id UUID,
                    latitude FLOAT8, longitude FLOAT8, city TEXT, country_code CHAR(2),
                    summary TEXT, description TEXT, hero_image_path TEXT, status TEXT,
                    featured BOOLEAN, popularity INT, rating_avg FLOAT, rating_count INT,
                    distance_km FLOAT8)`,
      [lat, lng, radiusKm, limit],
    );

    res.json({ places: results });
  }),
);

export default placesRouter;
