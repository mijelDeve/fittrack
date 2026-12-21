# FitTrack

Aplicación web autoalojada para registrar **entrenamientos**, **nutrición** y **peso corporal**, y ver el **progreso** con gráficas. Pensada para el móvil (instalable como PWA) y cómoda en escritorio.

- Next.js 16 (App Router, Server Actions) con el backend y el frontend en el mismo proyecto.
- PostgreSQL 16 con Drizzle ORM; las migraciones se aplican solas al arrancar.
- Arquitectura limpia por módulos (`identity`, `training`, `nutrition`, `body-metrics`, `progress`, `backup`); el lint falla si una capa importa lo que no debe.
- Docker Compose levanta la app y la base de datos.

La especificación completa está en [`FITTRACK-SPEC.md`](FITTRACK-SPEC.md).

---

## Instalación en un servidor (Docker)

Requisitos: Docker con el plugin Compose.

```bash
git clone <tu-repositorio> fittrack && cd fittrack
cp .env.example .env
```

Edita `.env`:

| Variable             | Para qué sirve                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------ |
| `SESSION_SECRET`     | **Obligatoria.** Secreto aleatorio de 32+ caracteres: `openssl rand -base64 48`            |
| `POSTGRES_PASSWORD`  | Contraseña de PostgreSQL dentro de Compose. Cámbiala antes del primer arranque             |
| `COOKIE_SECURE`      | `true` cuando sirvas la app por HTTPS (lo normal en producción)                            |
| `ALLOW_REGISTRATION` | `false` por defecto: solo se registra el primer usuario. Pon `true` para abrir el registro |
| `PORT`               | Puerto HTTP de la app (3200)                                                               |
| `APP_BIND`           | Interfaz en la que publica Compose el puerto. Detrás de un reverse proxy usa `127.0.0.1`   |
| `TZ`                 | Zona horaria que decide qué día es «hoy» (`America/Lima`)                                  |

`DATABASE_URL` no hace falta con Compose: se construye con `POSTGRES_PASSWORD`.

```bash
docker compose up -d --build
docker compose logs -f app     # «Migraciones aplicadas» y el servidor escuchando
curl http://localhost:3200/api/health
```

Abre `http://<servidor>:3200`: la primera vez te lleva a **crear la cuenta**. Ese primer usuario siempre puede registrarse; después el registro queda cerrado salvo `ALLOW_REGISTRATION=true`.

PostgreSQL solo se publica en `127.0.0.1:5472` del propio servidor (para `pg_dump` y mantenimiento), nunca hacia fuera.

### Instalarla en el móvil

Con la app servida por HTTPS, ábrela en el navegador del móvil y usa «Añadir a pantalla de inicio» (Safari) o «Instalar aplicación» (Chrome). El service worker solo guarda en caché los recursos estáticos: las respuestas de la API y las páginas con tus datos **nunca** se cachean. Sin conexión se muestra un aviso.

---

## Reverse proxy con HTTPS

Publica la app solo en local (`APP_BIND=127.0.0.1` en `.env`), pon `COOKIE_SECURE=true` y vuelve a levantarla con `docker compose up -d`.

> El rate limit del login usa la última IP de `X-Forwarded-For`, que es la que añade el proxy. Sin proxy delante, un cliente podría falsearla, así que en producción la app debe quedar siempre detrás del proxy.

### Caddy (certificado automático)

`/etc/caddy/Caddyfile`:

```caddy
fittrack.midominio.com {
	encode zstd gzip
	header Strict-Transport-Security "max-age=31536000; includeSubDomains"
	reverse_proxy 127.0.0.1:3200
}
```

```bash
sudo systemctl reload caddy
```

### Nginx (con certbot)

`/etc/nginx/sites-available/fittrack`:

```nginx
server {
    listen 80;
    server_name fittrack.midominio.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    http2 on;
    server_name fittrack.midominio.com;

    ssl_certificate     /etc/letsencrypt/live/fittrack.midominio.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/fittrack.midominio.com/privkey.pem;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Los respaldos JSON pueden pesar varios MB
    client_max_body_size 20m;

    location / {
        proxy_pass http://127.0.0.1:3200;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/fittrack /etc/nginx/sites-enabled/
sudo certbot --nginx -d fittrack.midominio.com
sudo nginx -t && sudo systemctl reload nginx
```

---

## Copias de seguridad

Hay dos niveles, y conviene usar ambos:

1. **Respaldo de la base de datos completa** con `pg_dump` (todos los usuarios, para el administrador del servidor).
2. **Exportación por usuario** desde _Ajustes → Copia de seguridad_: un JSON con entrenos, comidas, pesos, ejercicios, alimentos y objetivos. Al importarlo se **reemplazan** los datos de ese usuario, tras confirmarlo.

### `pg_dump` diario con cron

Script `/opt/fittrack/backup.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
cd /ruta/a/fittrack                      # carpeta con docker-compose.yml
DEST=/var/backups/fittrack
mkdir -p "$DEST"
docker compose exec -T db pg_dump -U fittrack -d fittrack --format=custom \
  > "$DEST/fittrack-$(date +%F).dump"
# Conserva los últimos 30 días
find "$DEST" -name 'fittrack-*.dump' -mtime +30 -delete
```

```bash
chmod +x /opt/fittrack/backup.sh
sudo crontab -e
# Todos los días a las 03:30
30 3 * * * /opt/fittrack/backup.sh >> /var/log/fittrack-backup.log 2>&1
```

Copia también `/var/backups/fittrack` fuera del servidor (rsync, rclone, etc.).

### Restaurar

```bash
docker compose stop app
docker compose exec -T db pg_restore -U fittrack -d fittrack --clean --if-exists \
  < /var/backups/fittrack/fittrack-AAAA-MM-DD.dump
docker compose start app
```

---

## Actualizar a una nueva versión

```bash
/opt/fittrack/backup.sh              # copia de seguridad antes de actualizar
git pull
docker compose up -d --build         # reconstruye; las migraciones se aplican al arrancar
docker compose logs -f app
docker image prune -f                # opcional: borra las imágenes antiguas
```

Si algo sale mal, vuelve al commit anterior (`git checkout <commit>`), reconstruye y, si la migración ya cambió el esquema, restaura el último `.dump`.

---

## Desarrollo

Requisitos: Node 22+ y Docker (para PostgreSQL).

```bash
npm install
cp .env.example .env                 # y define SESSION_SECRET
docker compose up -d db              # PostgreSQL en localhost:5472
npm run db:migrate
npm run dev                          # http://localhost:3200
```

| Script                     | Qué hace                                                                            |
| -------------------------- | ----------------------------------------------------------------------------------- |
| `npm run lint`             | ESLint, incluidas las reglas de dependencias entre capas                            |
| `npm run typecheck`        | TypeScript estricto                                                                 |
| `npm test`                 | Tests unitarios de dominio y casos de uso (adaptadores en memoria)                  |
| `npm run test:integration` | Repositorios y consultas contra PostgreSQL (crea la base `fittrack_test`)           |
| `npm run build`            | Build de producción standalone y bundle del migrador                                |
| `npm start`                | Arranca el build standalone (lee `.env`)                                            |
| `npm run test:e2e`         | Playwright en iPhone 14 y escritorio (necesita `npm run build`; usa `fittrack_e2e`) |
| `npm run db:generate`      | Genera una migración a partir de los esquemas de Drizzle                            |
| `npm run icons`            | Regenera los iconos PNG de la PWA desde `public/icons/icon.svg`                     |

### Estructura

```
src/
  modules/<módulo>/
    domain/          entidades y reglas, TypeScript puro
    application/     casos de uso, DTOs y puertos
    infrastructure/  Drizzle, SQL, criptografía
    index.ts         API pública del módulo (solo DTOs y constantes)
  shared/            kernel compartido (Result, DateOnly, reloj, base de datos)
  composition-root/  ensambla los módulos (único sitio que ve la infraestructura)
  app/               rutas de Next.js, Server Actions y Route Handlers
  ui/                componentes de presentación y gráficas
```

### Seguridad

- Contraseñas con scrypt (mínimo 8 caracteres). El login tarda lo mismo exista o no el usuario.
- Sesiones con un token aleatorio en una cookie `httpOnly` y `SameSite=Lax`; en la base de datos solo se guarda su HMAC.
- Rate limit del login: 10 intentos fallidos cada 15 minutos por IP.
- Las Server Actions validan el origen; los Route Handlers que mutan (`/api/backup/import`) comprueban `Origin` también.
- Todas las consultas filtran por usuario y hay tests que lo verifican.
- CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, COOP/CORP y `noindex`.
