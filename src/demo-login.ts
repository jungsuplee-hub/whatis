// Public, browser-only demonstration. This is not a security boundary.
const demoDigest = 'ee50ab6064ec26e75a0998df773c8219455815186b2e0dc507583c8e4f5914ce'
export const isDemoAdmin = (user: string) => ['admin', 'infodba'].includes(user.trim().toLowerCase())
export async function matchesDemoPassword(password: string): Promise<boolean> {
  if (!globalThis.crypto?.subtle) return false
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(password))
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('') === demoDigest
}
