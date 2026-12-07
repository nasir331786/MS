import crypto from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { db } from "./db.ts";

// Ephemeral fallback secret per process if SESSION_SECRET is unset (per security guidelines)
const SESSION_SIGNING_KEY = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

export interface AdminPrincipal {
  email: string;
  role: "super_admin" | "atelier_manager" | "client_concierge";
  exp: number;
}

export interface CustomerPrincipal {
  id: number;
  email: string;
  name: string;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function signToken(payload: object, ttlSeconds = 60 * 60 * 12): string {
  const body = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const encoded = Buffer.from(JSON.stringify(body), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SIGNING_KEY).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyToken<T>(token: string): T | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto.createHmac("sha256", SESSION_SIGNING_KEY).update(encoded).digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    const decoded = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T & { exp?: number };
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function isAdminConfigured(): { hasEnvPassword: boolean; hasClaimedPassword: boolean } {
  const hasEnvPassword = Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
  const row = db.prepare("SELECT id FROM admin_credentials WHERE id = 1").get() as { id: number } | undefined;
  return { hasEnvPassword, hasClaimedPassword: Boolean(row) };
}

export function authenticateAdminPassword(email: string, password: string): AdminPrincipal | null {
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  const normalizedEmail = email.trim().toLowerCase();

  // Configured ADMIN_PASSWORD always takes precedence as master super_admin
  if (envPass) {
    const a = Buffer.from(password, "utf8");
    const b = Buffer.from(envPass, "utf8");
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return { email: normalizedEmail || "atelier@maisonshamima.com", role: "super_admin", exp: 0 };
    }
  }

  // Check primary claimed admin credential
  const primary = db.prepare("SELECT email, role, password_hash FROM admin_credentials WHERE id = 1").get() as
    | { email: string; role: AdminPrincipal["role"]; password_hash: string }
    | undefined;
  if (primary && verifyPassword(password, primary.password_hash)) {
    if (!normalizedEmail || normalizedEmail === primary.email.toLowerCase()) {
      return { email: primary.email, role: primary.role, exp: 0 };
    }
  }

  // Check staff accounts
  if (normalizedEmail) {
    const staff = db.prepare("SELECT email, role, password_hash, active FROM admin_staff WHERE lower(email) = ?").get(normalizedEmail) as
      | { email: string; role: AdminPrincipal["role"]; password_hash: string; active: number }
      | undefined;
    if (staff && staff.active === 1 && verifyPassword(password, staff.password_hash)) {
      return { email: staff.email, role: staff.role, exp: 0 };
    }
  }

  return null;
}

export function requireAdmin(allowedRoles?: AdminPrincipal["role"][]) {
  return (req: Request & { admin?: AdminPrincipal }, res: Response, next: NextFunction) => {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith("Bearer ")) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }
    const token = auth.slice(7).trim();
    const principal = verifyToken<AdminPrincipal>(token);
    if (!principal || !principal.role) {
      res.status(401).json({ error: "Invalid or expired session." });
      return;
    }
    if (allowedRoles && !allowedRoles.includes(principal.role)) {
      res.status(403).json({ error: "Insufficient role permissions." });
      return;
    }
    req.admin = principal;
    next();
  };
}

export interface WholesalePrincipal {
  leadId: number;
  email: string;
  companyName: string;
  scope: "wholesale_partner";
  exp: number;
}

export function requireCustomer(req: Request & { customer?: CustomerPrincipal }, res: Response, next: NextFunction) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) {
    res.status(401).json({ error: "Sign-in required." });
    return;
  }
  const principal = verifyToken<CustomerPrincipal>(auth.slice(7).trim());
  if (!principal || !principal.id) {
    res.status(401).json({ error: "Invalid or expired customer session." });
    return;
  }
  req.customer = principal;
  next();
}

export function requireWholesaleOrAdmin(
  req: Request & { wholesale?: WholesalePrincipal; admin?: AdminPrincipal },
  res: Response,
  next: NextFunction
) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) {
    res.status(401).json({ error: "Wholesale partner or administrator sign-in required." });
    return;
  }
  const token = auth.slice(7).trim();
  const decoded = verifyToken<WholesalePrincipal & AdminPrincipal>(token);
  if (!decoded) {
    res.status(401).json({ error: "Invalid or expired session." });
    return;
  }
  if (decoded.scope === "wholesale_partner" && decoded.leadId) {
    req.wholesale = decoded;
    next();
    return;
  }
  if (decoded.role && ["super_admin", "atelier_manager", "client_concierge"].includes(decoded.role)) {
    req.admin = decoded;
    next();
    return;
  }
  res.status(403).json({ error: "Approved B2B partner credentials required." });
}
