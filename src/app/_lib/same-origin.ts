/**
 * Protección CSRF para Route Handlers que mutan: el Origin (o Referer) debe coincidir
 * con el host de la petición. Las Server Actions ya lo validan de serie.
 */
export function isSameOrigin(request: Request): boolean {
  const source = request.headers.get('origin') ?? request.headers.get('referer');
  if (!source) return false;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  try {
    return new URL(source).host === host;
  } catch {
    return false;
  }
}
