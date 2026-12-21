'use client';

import { useRouter } from 'next/navigation';
import { SelectField } from '@/ui/Field';

export function ExerciseSelect({
  exercises,
  selected,
  range,
}: {
  exercises: Array<{ id: string; name: string }>;
  selected: string;
  range: string;
}) {
  const router = useRouter();
  return (
    <SelectField
      label="Ejercicio"
      value={selected}
      onChange={(e) =>
        router.push(`/progreso?rango=${range}&ejercicio=${e.target.value}#ejercicio`, {
          scroll: false,
        })
      }
    >
      {exercises.map((e) => (
        <option key={e.id} value={e.id}>
          {e.name}
        </option>
      ))}
    </SelectField>
  );
}
