import { getContainer } from '@/composition-root';
import { getCurrentUser } from '../../../_lib/session';

export const dynamic = 'force-dynamic';

/** Descarga todos los datos del usuario en JSON. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: 'No autenticado' }, { status: 401 });
  const doc = await getContainer().backup.exportData.execute(user.userId);
  const filename = `fittrack-${doc.exportedAt.slice(0, 10)}.json`;
  return new Response(JSON.stringify(doc, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
