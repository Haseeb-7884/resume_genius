import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('Missing JWT_SECRET environment variable — set it in .env.local');
}

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  tier: 'free' | 'standard' | 'premium';
}

export function signToken(payload: SessionPayload): string {
  return jwt.sign(payload, JWT_SECRET as string, { expiresIn: '7d' });
}

export function verifyToken(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET as string) as SessionPayload;
  } catch {
    return null;
  }
}

export const SESSION_COOKIE = 'resume_session';

// Shared helper for API routes that need to know who's making the request —
// avoids repeating the cookie-read + verify pattern in every route file.
export function getSessionFromRequest(req: { cookies: { get: (name: string) => { value: string } | undefined } }): SessionPayload | null {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}