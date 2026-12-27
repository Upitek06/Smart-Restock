import { pool } from '../db/pool.js';
import { ApiError, forbidden } from './error.js';

export const USER_QUERY = `SELECT u.id, u.role, u.store_id, s.name AS store_name
  FROM users u LEFT JOIN stores s ON s.id = u.store_id WHERE u.id = $1`;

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
