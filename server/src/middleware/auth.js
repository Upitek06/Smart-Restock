import { pool } from '../db/pool.js';
import { ApiError, forbidden } from './error.js';

export const USER_QUERY = `SELECT u.id, u.email, u.role, u.store_id, s.name AS store_name,
    coalesce(bp.full_name, fp.full_name, u.full_name) AS full_name, fp.business_name,
    u.organization, u.phone AS account_phone, u.address AS account_address,
    s.address AS store_address, s.opening_hours, s.supplier, u.notification_preferences,
    bp.full_name AS buyer_full_name, coalesce(bp.phone, u.phone) AS phone, bp.address, bp.home_lat, bp.home_lon
  FROM users u LEFT JOIN stores s ON s.id = u.store_id
  LEFT JOIN buyer_profiles bp ON bp.user_id = u.id
  LEFT JOIN factory_profiles fp ON fp.user_id = u.id WHERE u.id = $1`;

/** requireAuth() = harus login. requireAuth('PABRIK') = harus login dengan peran itu. */
export function requireAuth(...roles) {
  return async (req, res, next) => {
    const id = req.session.userId;
    const user = id ? (await pool.query(USER_QUERY, [id])).rows[0] : undefined;
    if (!user) throw new ApiError(401, 'UNAUTHENTICATED', 'Belum login');
    if (roles.length && !roles.includes(user.role)) throw forbidden();
    req.user = user;
    next();
  };
}
