import { getContainer } from '@/composition-root';
import { isSameOrigin } from '../../../_lib/same-origin';
import { getCurrentUser } from '../../../_lib/session';
import { backupSchema, MAX_BACKUP_BYTES } from '../schema';

export const dynamic = 'force-dynamic';

const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Reemplaza los datos del usuario por los del respaldo enviado en el cuerpo (JSON). */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail(403, 'Origen no permitido');
  const user = await getCurrentUser();
  if (!user) return fail(401, 'No autenticado');

  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > MAX_BACKUP_BYTES) return fail(413, 'El archivo es demasiado grande');
  const text = await request.text();
  if (text.length > MAX_BACKUP_BYTES) return fail(413, 'El archivo es demasiado grande');

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return fail(400, 'El archivo no es un JSON válido');
  }
  const parsed = backupSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return fail(
      400,
      `El archivo no es un respaldo de FitTrack válido${issue ? ` (${issue.path.join('.') || issue.message})` : ''}`,
    );
  }

  const result = await getContainer().backup.importData.execute(user.userId, parsed.data);
  if (!result.ok) return fail(400, result.error.message);
  return Response.json({ ok: true, summary: result.value });
}
