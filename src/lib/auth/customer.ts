import jwt from 'jsonwebtoken';

const JWT_SECRET =
  process.env.JWT_SECRET ||
  (process.env.NODE_ENV === 'production' ? '' : 'ishara-dev-jwt-secret-do-not-use-in-production');

export const CUSTOMER_COOKIE_NAME = 'ishara_customer_session';

export interface CustomerJwtPayload {
  id: string;
  email: string;
  phone: string;
  name: string;
  type: 'customer';
}

export function signCustomerToken(payload: Omit<CustomerJwtPayload, 'type'>): string {
  if (!JWT_SECRET) throw new Error('JWT_SECRET is required to sign customer sessions.');
  return jwt.sign({ ...payload, type: 'customer' }, JWT_SECRET, {
    expiresIn: '30d',
  });
}

export function verifyCustomerToken(token: string): CustomerJwtPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as CustomerJwtPayload;
    if (decoded?.type !== 'customer' || !decoded.id) return null;
    return decoded;
  } catch {
    return null;
  }
}

export const CUSTOMER_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: 60 * 60 * 24 * 30, // 30 days
};
