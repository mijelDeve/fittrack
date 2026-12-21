import { PageHeader } from '@/ui/PageHeader';
import { requireUser } from '../_lib/session';

export default async function HomePage() {
  const user = await requireUser();
  return (
    <PageHeader title={`Hola, ${user.username}`} subtitle="Tu resumen de hoy llegará pronto" />
  );
}
