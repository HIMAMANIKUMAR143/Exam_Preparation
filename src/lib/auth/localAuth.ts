"use client";

/**
 * Lightweight browser-local authentication fallback used ONLY when
 * Supabase environment variables are not configured yet.
 * Passwords are salted and hashed with Web Crypto SHA-256 (never stored in plaintext).
 * Never injects fake user documents or demo analytics.
 */

export interface LocalUser {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
}

interface StoredAccount extends LocalUser {
  salt: string;
  passwordHash: string;
}

const ACCOUNTS_KEY = "studyai-local-accounts";
const SESSION_KEY = "studyai-local-session";

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function randomSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return toHex(bytes.buffer);
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const encoded = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return toHex(digest);
}

function readAccounts(): StoredAccount[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as StoredAccount[]) : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredAccount[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function getLocalSession(): LocalUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as LocalUser) : null;
  } catch {
    return null;
  }
}

export function signOutLocal() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SESSION_KEY);
}

export async function signUpLocal(params: {
  fullName: string;
  email: string;
  password: string;
}): Promise<{ user?: LocalUser; error?: string }> {
  const normalizedEmail = params.email.trim().toLowerCase();
  if (!normalizedEmail || !params.password) {
    return { error: "Please enter both your email and password." };
  }
  if (params.password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  const accounts = readAccounts();
  if (accounts.some((a) => a.email === normalizedEmail)) {
    return { error: "An account with this email already exists. Please sign in instead." };
  }

  const salt = randomSalt();
  const passwordHash = await hashPassword(params.password, salt);
  const newAccount: StoredAccount = {
    id: `local-${crypto.randomUUID()}`,
    email: normalizedEmail,
    fullName: params.fullName.trim() || normalizedEmail.split("@")[0],
    createdAt: new Date().toISOString(),
    salt,
    passwordHash,
  };

  writeAccounts([...accounts, newAccount]);
  const sessionUser: LocalUser = {
    id: newAccount.id,
    email: newAccount.email,
    fullName: newAccount.fullName,
    createdAt: newAccount.createdAt,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
  return { user: sessionUser };
}

export async function signInLocal(params: {
  email: string;
  password: string;
}): Promise<{ user?: LocalUser; error?: string }> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const accounts = readAccounts();
  const found = accounts.find((a) => a.email === normalizedEmail);

  if (!found) {
    return { error: "No account found with this email. Create an account first." };
  }

  const candidateHash = await hashPassword(params.password, found.salt);
  if (candidateHash !== found.passwordHash) {
    return { error: "Incorrect password. Please try again." };
  }

  const sessionUser: LocalUser = {
    id: found.id,
    email: found.email,
    fullName: found.fullName,
    createdAt: found.createdAt,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
  return { user: sessionUser };
}
