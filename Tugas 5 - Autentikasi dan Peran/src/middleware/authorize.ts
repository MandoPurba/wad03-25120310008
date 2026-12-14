// Otorisasi: Anda sudah dikenal (authenticate), tetapi berhakkah?
// Gagal -> 403. Selalu dipasang SETELAH authenticate, jadi 401 berarti
// "belum dikenal" dan 403 berarti "dikenal, tetapi tidak berhak".
import type { RequestHandler } from 'express';
import type { Role } from '../types.ts';

const FORBIDDEN = { error: 'Anda tidak memiliki akses ke sumber ini.' };

/** Hanya peran yang disebut yang boleh lewat. Dipasang setelah authenticate. */
export function authorize(...roles: Role[]): RequestHandler {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json(FORBIDDEN);
      return;
    }
    next();
  };
}

/**
 * Hanya pemilik data (`:param` sama dengan id pengguna yang masuk) atau admin
 * yang boleh lewat. Dipasang setelah authenticate.
 *
 * Keputusannya diambil dari id di URL saja, SEBELUM basis data dibaca. Jadi
 * pengguna biasa mendapat 403 yang sama untuk id milik orang lain maupun id
 * yang tidak ada, dan tidak bisa memakai endpoint ini untuk menebak id mana
 * yang terdaftar.
 */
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
