import type { RequestHandler } from 'express';
import type { Role } from '../types.ts';

const FORBIDDEN = { error: 'Anda tidak memiliki akses ke sumber ini.' };

/** Middleware 403: hanya peran yang disebut yang boleh lewat. */
export function authorize(...roles: Role[]): RequestHandler {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json(FORBIDDEN);
      return;
    }
    next();
  };
}

/** Middleware 403: hanya pemilik id di URL atau admin yang boleh lewat. */
export function authorizeSelfOrAdmin(param = 'id'): RequestHandler {
  return (req, res, next) => {
    const user = req.user;
    const isSelf = user !== undefined && String(user.id) === req.params[param];
    if (!user || !(isSelf || user.role === 'admin')) {
      res.status(403).json(FORBIDDEN);
      return;
    }
    next();
  };
}
