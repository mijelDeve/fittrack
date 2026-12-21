import { NextResponse } from 'next/server';
import { checkHealth } from '@/composition-root';

export const dynamic = 'force-dynamic';

export async function GET() {
  const health = await checkHealth();
  return NextResponse.json(
    { ...health, time: new Date().toISOString() },
    { status: health.status === 'ok' ? 200 : 503, headers: { 'Cache-Control': 'no-store' } },
  );
}
