// ===================== GENERACIÓN SEGURA DE BYTES ALEATORIOS =====================

function randomBytes(length: number): Uint8Array {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return array;
}

function base64UrlEncode(input: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < input.length; i++) {
    binary += String.fromCharCode(input[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

// ===================== PKCE =====================

/**
 * Genera un code_verifier aleatorio seguro.
 * RFC 7636: debe ser entre 43 y 128 caracteres base64url.
 */
export function generateCodeVerifier(): string {
  return base64UrlEncode(randomBytes(64));
}

/**
 * Genera el code_challenge S256 a partir del code_verifier.
 * SHA-256(ASCII(code_verifier)) codificado en base64url.
 */
export async function generateCodeChallenge(verifier: string): Promise<string> {
  const encoded = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return base64UrlEncode(new Uint8Array(digest));
}

// ===================== STATE Y NONCE =====================

/** Genera un valor de state aleatorio para protección CSRF. */
export function generateState(): string {
  return base64UrlEncode(randomBytes(32));
}

/** Genera un nonce aleatorio para replay protection. */
export function generateNonce(): string {
  return base64UrlEncode(randomBytes(32));
}

// ===================== VALIDACIÓN =====================

/**
 * Compara el state recibido en el callback con el almacenado antes de redirigir.
 * Devuelve false si storedState es null (sesión perdida o manipulada).
 */
export function validateState(received: string, stored: string | null): boolean {
  if (!stored || !received) return false;
  return received === stored;
}
