import { Button } from '@/ui/Button';
import { Card, CardTitle } from '@/ui/Card';
import { PageHeader } from '@/ui/PageHeader';
import { logoutAction } from '../../(auth)/actions';

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Ajustes" />
      <Card>
        <CardTitle>Sesión</CardTitle>
        <form action={logoutAction}>
          <Button type="submit" variant="secondary">
            Cerrar sesión
          </Button>
        </form>
      </Card>
    </>
  );
}
