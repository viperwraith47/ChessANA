const COOKIE_NAME = 'chesscom_username'

function readCookie(name: string): string | null {
  const prefix = `${name}=`
  for (const part of document.cookie.split(';')) {
    const entry = part.trim()
    if (entry.startsWith(prefix)) {
      try {
        return decodeURIComponent(entry.slice(prefix.length))
      } catch {
        return null
      }
    }
  }
  return null
}

/** The Chess.com username typed last in this browser session, if any. */
export function getRememberedChessComUsername(): string {
  if (typeof document === 'undefined') return ''
  return readCookie(COOKIE_NAME) ?? ''
}

/**
 * Session cookie: no Max-Age or Expires, so the browser drops it when it
 * closes instead of keeping the username around indefinitely.
 */
export function rememberChessComUsername(username: string): void {
  if (typeof document === 'undefined') return
  const clean = username.trim()
  if (!clean) {
    document.cookie = `${COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`
    return
  }
  document.cookie = `${COOKIE_NAME}=${encodeURIComponent(clean)}; Path=/; SameSite=Lax`
}
