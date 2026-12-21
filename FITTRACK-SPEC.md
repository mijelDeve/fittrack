# FitTrack: especificación para Claude Code

> **Instrucción para Claude Code:** construye desde cero la aplicación descrita en este documento.
> Usa **Next.js (App Router) + TypeScript**, con **arquitectura hexagonal (puertos y adaptadores)** y **Screaming Architecture**.
> Antes de escribir código, propón la estructura de carpetas y el modelo de dominio y espera mi aprobación. Luego implementa por fases (ver §10) y haz un commit al final de cada fase.

---

## 1. Objetivo

Una aplicación web personal y **autoalojada** (en mi propio servidor) para registrar:

1. **Entrenamiento:** ejercicios, series, repeticiones, peso, RPE.
2. **Nutrición:** calorías y macronutrientes (proteína, carbohidratos, grasa) por comida y por día.
3. **Peso corporal.**
4. **Progreso a largo plazo** con gráficas.

Se diseña **primero para móvil** (se usa en el gimnasio y en la cocina) y debe verse bien en escritorio. Toda la interfaz está en **español**.

---

## 2. Stack técnico

| Área                 | Elección                                                                                                                                                                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework            | Next.js 15+ (App Router, Server Components, Server Actions), TypeScript en modo `strict`                                                                                                                                                  |
| Estilos              | Tailwind CSS (mobile-first), modo claro y oscuro según `prefers-color-scheme`                                                                                                                                                             |
| Base de datos        | PostgreSQL 16 (en Docker)                                                                                                                                                                                                                 |
| ORM / acceso a datos | Drizzle ORM con migraciones versionadas. **Solo dentro de los adaptadores de infraestructura**                                                                                                                                            |
| Validación           | Zod, solo en los bordes (adaptadores de entrada); el dominio valida sus propias invariantes                                                                                                                                               |
| Autenticación        | Usuario y contraseña propios (hash con argon2 o scrypt), sesión en cookie `httpOnly`, `SameSite=Lax`, `Secure` configurable. El primer usuario se registra al arrancar; después el registro queda cerrado salvo `ALLOW_REGISTRATION=true` |
| Gráficas             | Recharts (o Chart.js), siempre encapsulado en componentes de presentación                                                                                                                                                                 |
| Tests                | Vitest para dominio y aplicación; tests de integración de repositorios contra Postgres (Testcontainers o el Postgres del compose); Playwright para e2e en viewport móvil y de escritorio                                                  |
| Calidad              | ESLint + Prettier; reglas de límites entre capas con `eslint-plugin-boundaries` o `dependency-cruiser` (§3.4)                                                                                                                             |
| PWA                  | Manifest, iconos y service worker para instalar en el móvil. Las respuestas de la API **no** se cachean                                                                                                                                   |
| Despliegue           | `Dockerfile` multi-stage (`output: 'standalone'`) + `docker-compose.yml` (app + postgres + volumen persistente)                                                                                                                           |

---

## 3. Arquitectura

### 3.1 Screaming Architecture

La estructura de carpetas de primer nivel debe **gritar el dominio** (entrenamiento, nutrición…), no el framework. Next.js solo vive en `src/app`, que actúa como **adaptador de entrada** fino.

### 3.2 Hexagonal (puertos y adaptadores)

Cada módulo (bounded context) tiene tres capas:

- **`domain/`**: entidades, value objects, servicios de dominio, errores de dominio y eventos. TypeScript puro, **sin imports** de Next, React, Drizzle, Zod ni Node.
- **`application/`**: casos de uso (un archivo por caso de uso, p. ej. `LogWorkout.ts`), DTOs de entrada/salida y **puertos** (interfaces) de salida: repositorios, reloj, generador de IDs, hasher de contraseñas. Depende solo de `domain`.
- **`infrastructure/`**: adaptadores que implementan los puertos (repositorios con Drizzle, hasher argon2, reloj del sistema) y adaptadores en memoria para tests.

Los **adaptadores de entrada** son las páginas, Server Actions y Route Handlers de `src/app`. Su único trabajo es: autenticar, validar la entrada con Zod, llamar al caso de uso y mapear el resultado o el error a la UI/HTTP. **No contienen lógica de negocio.**

### 3.3 Estructura de carpetas propuesta

```
src/
  modules/
    training/                 # entrenamiento
      domain/                 # Exercise, Workout, WorkoutSet, Weight, Reps, Rpe, OneRepMax…
      application/
        ports/                # WorkoutRepository, ExerciseRepository
        use-cases/            # LogWorkout, UpdateWorkout, DeleteWorkout, RepeatWorkout,
                              # CreateExercise, RenameExercise, GetLastPerformance, ListWorkouts
      infrastructure/
        persistence/drizzle/  # DrizzleWorkoutRepository, schema, mappers
        persistence/in-memory/
    nutrition/                # nutrición
      domain/                 # Food, FoodLogEntry, Meal, Macros, NutritionGoals, DailyIntake
      application/            # LogFood, QuickAddEntry, EditEntry, CopyDay, CreateFood, SetGoals…
      infrastructure/
    body-metrics/             # peso corporal
      domain/                 # BodyWeightEntry
      application/            # RecordBodyWeight, ListBodyWeight
      infrastructure/
    progress/                 # lectura y analítica (solo consultas, tipo CQRS-lite)
      application/            # GetExerciseProgress, GetTrainingStats, GetNutritionStats, GetDashboard
      infrastructure/         # query services SQL optimizados
    identity/                 # usuarios y sesiones
      domain/ application/ infrastructure/
    backup/                   # exportar/importar JSON
      application/ infrastructure/
  shared/
    domain/                   # Result/Either, DomainError, UserId, DateOnly (fecha local AAAA-MM-DD), Entity base
    infrastructure/           # cliente Drizzle, config, logger
  composition-root/           # contenedor de dependencias: ensambla casos de uso con sus adaptadores
  app/                        # Next.js: SOLO adaptadores de entrada + UI
    (auth)/login/  (auth)/setup/
    (app)/page.tsx            # Inicio / dashboard
    (app)/entrenos/  (app)/entrenos/[id]/  (app)/entrenos/nuevo/
    (app)/nutricion/
    (app)/progreso/
    (app)/ajustes/
    api/                      # Route Handlers (export/import, healthcheck)
  ui/                         # componentes de presentación compartidos (botones, modales, gráficas)
```

Cada módulo expone una API pública mínima (`index.ts`). Ningún módulo importa las capas internas de otro. Si `progress` necesita datos de `training`, los lee mediante sus propios query services o puertos.

### 3.4 Reglas de dependencia (deben verificarse con lint en CI)

1. `domain` → no importa nada fuera de `domain` y `shared/domain`.
2. `application` → solo `domain` y `shared/domain`.
3. `infrastructure` → `application` y `domain` (implementa puertos).
4. `app/` y `ui/` → solo el `composition-root` y los DTOs públicos de `application`. **Nunca** `infrastructure` ni Drizzle directamente.
5. Prohibidos los imports entre carpetas internas de módulos distintos.

### 3.5 Otras convenciones

- Los casos de uso devuelven `Result<Ok, DomainError>`; no lanzan excepciones por errores esperados.
- Todo dato pertenece a un `userId`; los repositorios siempre filtran por usuario (multiusuario seguro aunque el uso sea personal).
- Las fechas de registros son **fechas locales** (`DateOnly`, `AAAA-MM-DD`), no timestamps, para evitar desfases de zona horaria.
- Los valores nutricionales de una entrada del diario se **guardan como instantánea** al registrarla, para que editar un alimento no altere el histórico.

---

## 4. Modelo de dominio

### Training

- **Exercise**: `id, userId, name (único por usuario, case-insensitive), muscleGroup`. Se cargan ~25 ejercicios por defecto al crear el usuario (press de banca, sentadilla, peso muerto, dominadas, press militar, remo, curl, etc.).
- **Workout** (agregado raíz): `id, userId, date, name?, notes?, sets: WorkoutSet[]`.
- **WorkoutSet**: `exerciseId, position, reps (entero ≥ 0), weight (≥ 0), rpe? (0–10)`.
- Cálculos de dominio:
  - **Volumen** = Σ reps × peso.
  - **1RM estimado (Epley)** = peso × (1 + reps / 30), solo si reps > 0.
  - **Récord personal (PR)**: máximo peso y máximo 1RM estimado por ejercicio. Marcar en la UI cuando una serie nueva bate un PR.

### Nutrition

- **Food**: `id, userId, name, kcal, protein, carbs, fat` (por 100 g), `servingGrams` por defecto. Catálogo inicial de ~25 alimentos comunes (pollo, arroz, huevo, avena, plátano, whey, atún, palta, aceite de oliva, etc.).
- **FoodLogEntry**: `id, userId, date, meal (desayuno | almuerzo | cena | snack), foodId?, name, grams?, kcal, protein, carbs, fat` (instantánea).
- **Entrada rápida**: sin alimento, con kcal/macros escritos a mano.
- **NutritionGoals**: objetivo diario de kcal, proteína, carbohidratos y grasa. Unidad de peso preferida (`kg` | `lb`).

### Body metrics

- **BodyWeightEntry**: `userId, date (única por usuario), weight`. Registrar otra vez el mismo día sobrescribe el valor.

---

## 5. Requisitos funcionales por pantalla

### 5.1 Inicio (dashboard)

- Anillo de kcal de hoy (consumidas / objetivo / restantes) y barras de progreso de los tres macros (se marcan en ámbar si se pasa del objetivo).
- Tira semanal (lunes a domingo) que marca los días entrenados.
- Tarjetas: entrenos esta semana, volumen semanal, último peso corporal con su diferencia respecto al anterior, días de racha.
- Acciones rápidas: «Nuevo entreno», «Añadir comida», «Registrar peso» (modal).

### 5.2 Entrenos

- Lista de entrenos recientes (fecha, nombre, ejercicios, nº de series, volumen) con paginación o scroll infinito.
- **Editor de entreno** (la pantalla más importante en móvil):
  - Fecha, nombre y notas.
  - «Añadir ejercicio» abre un selector con búsqueda, agrupado por grupo muscular y ordenado por uso reciente; si no existe, se crea desde el mismo buscador.
  - Cada ejercicio muestra una tabla de series con columnas `# | kg | reps | RPE | eliminar`, con inputs grandes (`inputmode="decimal"`, aceptar coma decimal).
  - Bajo cada ejercicio aparece la pista **«Última vez: 3×8 @ 80 kg (12 dic)»**, y en cada fila el valor de la serie equivalente anterior como placeholder.
  - «+ Serie» copia los valores de la serie anterior.
  - Reordenar y eliminar ejercicios.
  - **Borrador autoguardado** en `localStorage`, para no perder nada si se cierra el navegador en el gimnasio.
  - Botón «Guardar» fijo encima de la navegación inferior.
- «Repetir entreno»: crea uno nuevo con la fecha de hoy y los mismos ejercicios y series a partir de uno anterior.
- Eliminar con confirmación.

### 5.3 Nutrición

- Navegación por día (anterior / siguiente / selector de fecha; etiquetas «Hoy» y «Ayer»).
- Resumen del día: kcal y macros frente al objetivo.
- Secciones por comida con sus entradas (nombre, gramos, kcal, P/C/G) y subtotal.
- «+ Añadir» en cada comida abre un modal con tres pestañas:
  1. **Buscar alimento**: los más usados primero; al elegir uno se introducen los gramos (por defecto la ración) y se ve una vista previa de kcal y macros en vivo.
  2. **Entrada rápida**: kcal y macros manuales.
  3. **Nuevo alimento**: crearlo y registrarlo en un paso.
- Tocar una entrada permite editar los gramos o eliminarla.
- «Copiar de ayer» (el día entero o una comida).

### 5.4 Progreso (gráficas)

- Selector de rango en una sola fila: **1M · 3M · 6M · 1A · Todo**. Para rangos de más de 120 días, agregar semanalmente.
- Gráficas (cada una en su tarjeta, con una cifra resumen arriba):
  1. **Peso corporal**: puntos diarios más una línea de media móvil de 7 días. Eje temporal real, sin espaciado uniforme.
  2. **Calorías diarias** (barras) con una línea discontinua del objetivo; muestra la media del periodo.
  3. **Macros por día** (barras apiladas P/C/G en gramos) y el reparto medio en %.
  4. **Entrenos por semana** (barras).
  5. **Volumen semanal** (barras).
  6. **Series por grupo muscular** (barras horizontales).
  7. **Progreso por ejercicio**: selector de ejercicio, línea de 1RM estimado y peso máximo por sesión, barras de volumen por sesión y PRs destacados.
- Buenas prácticas de visualización obligatorias:
  - Nunca dos ejes Y en la misma gráfica; si son magnitudes distintas, van en gráficas separadas.
  - Paleta categórica fija y apta para daltonismo, con variantes para claro y oscuro. Por ejemplo, proteína `#257de0`/`#338ced`, carbohidratos `#f47230`/`#e76624`, grasa `#00b894`/`#00a888`. Cada macro conserva siempre su color.
  - Leyenda cuando haya 2 o más series; tooltip al pasar el dedo o el ratón; cuadrícula discreta; textos en colores de texto, no del color de la serie.
  - Cada gráfica incluye un «Ver datos» desplegable con la tabla equivalente (accesibilidad).
  - Estado vacío amable cuando no hay datos.
  - Las consultas de agregación se hacen en SQL dentro de los query services de `progress`, no en el cliente.

### 5.5 Ajustes

- Objetivos de kcal y macros; unidad de peso.
- Gestión de ejercicios (renombrar, cambiar grupo, eliminar con aviso si tiene historial).
- Gestión de alimentos (crear, editar, eliminar).
- **Exportar** todos los datos a JSON e **importar** un respaldo (reemplaza los datos del usuario tras confirmar).
- Cambiar contraseña y cerrar sesión.

---

## 6. UX y diseño

- **Mobile-first**: navegación inferior fija con 5 pestañas (Inicio, Entrenos, Nutrición, Progreso, Ajustes) y respeto de `safe-area-inset`. A partir de ~900 px se convierte en una barra lateral.
- Objetivos táctiles de al menos 44 px; inputs de 16 px o más (evita el zoom en iOS); teclados numéricos adecuados.
- Los modales son _bottom sheets_ en móvil y diálogos centrados en escritorio.
- Toasts para confirmaciones y errores.
- Tema oscuro por defecto según el sistema y tema claro completo.
- Estados de carga (skeletons) y de error en cada vista.
- Accesibilidad: etiquetas en los inputs, foco visible, `aria-live` en los toasts, contraste AA.

---

## 7. Seguridad

- Hash de contraseñas con argon2id o scrypt; mínimo 8 caracteres.
- Rate limit en el login (p. ej. 10 intentos cada 15 min por IP).
- Cookies `httpOnly`, protección CSRF (Server Actions de Next ya validan el origen; los Route Handlers que mutan también deben hacerlo).
- Todas las consultas filtradas por `userId`; tests que verifiquen que un usuario no puede leer ni modificar datos de otro.
- Cabeceras de seguridad básicas (CSP razonable, `X-Content-Type-Options`, `Referrer-Policy`).

---

## 8. Despliegue

- `docker compose up -d` debe levantar todo. Las migraciones se ejecutan automáticamente al arrancar.
- Variables (`.env.example`): `DATABASE_URL`, `SESSION_SECRET`, `ALLOW_REGISTRATION`, `COOKIE_SECURE`, `PORT`.
- Endpoint `GET /api/health` para monitorización.
- README con: instalación, ejemplo de reverse proxy (Caddy o Nginx con HTTPS), copias de seguridad de Postgres (`pg_dump` con cron) y actualización de versión.

---

## 9. Testing y criterios de aceptación

- Tests unitarios del dominio: cálculo de volumen, 1RM, PRs, macros por gramos, invariantes (reps negativas, RPE > 10, nombre duplicado…).
- Tests de casos de uso con adaptadores **en memoria**.
- Tests de integración de cada repositorio Drizzle.
- E2E (Playwright, iPhone 14 y escritorio): primer registro, crear un entreno con 2 ejercicios y 3 series, registrar comidas y ver totales, registrar peso y ver la gráfica.
- `npm run lint` falla si se viola una regla de dependencia de §3.4.
- `npm run typecheck`, `npm test` y `npm run build` pasan sin errores.

---

## 10. Plan de entrega por fases

1. **Esqueleto**: Next.js, Tailwind, Drizzle, Docker Compose, lint de límites, `shared/` y `composition-root`. Módulo `identity` (setup, login, logout).
2. **Training**: dominio, casos de uso, repos y editor de entrenos completo (con «última vez» y borrador).
3. **Nutrition**: catálogo, diario, entrada rápida, objetivos y copiar día.
4. **Body metrics + Dashboard.**
5. **Progress**: query services y todas las gráficas con tabla de datos.
6. **Backup, PWA, ajustes, endurecimiento de seguridad, README y E2E.**

Al terminar cada fase: tests en verde, commit y un resumen breve de lo hecho y lo pendiente.
