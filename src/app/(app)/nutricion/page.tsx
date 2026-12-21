import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getContainer, todayIso } from '@/composition-root';
import { addDaysIso } from '@/ui/format';
import { PageHeader } from '@/ui/PageHeader';
import { requireUser } from '../../_lib/session';
import { DayNav } from './_components/DayNav';
import { NutritionDay } from './_components/NutritionDay';

export const metadata: Metadata = { title: 'Nutrición' };

export default async function NutritionPage({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string }>;
}) {
  const user = await requireUser();
  const today = todayIso();
  const requested = (await searchParams).fecha;
  const date = requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) ? requested : today;
  const { nutrition } = getContainer();
  const [day, foods] = await Promise.all([
    nutrition.getDay.execute(user.userId, date),
    nutrition.listFoods.execute(user.userId),
  ]);
  if (!day.ok) notFound();
  return (
    <>
      <PageHeader title="Nutrición" />
      <DayNav date={date} today={today} basePath="/nutricion" />
      <NutritionDay key={date} day={day.value} foods={foods} yesterday={addDaysIso(date, -1)} />
    </>
  );
}
