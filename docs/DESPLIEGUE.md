# PLUS MODA · GitHub, Vercel y dominio

Guía para publicar la tienda. Nada de lo que hay aquí se ha ejecutado: el
proyecto no se ha subido, desplegado ni conectado a ninguna cuenta.

## 1. Variables de entorno

| Variable | Producción (Vercel) | Local (.env.local) | Visible en el navegador |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://plusmoda.com.co` | `http://localhost:3000` | sí |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | `573219776089` | igual | sí |
| `NEXT_PUBLIC_STORE_HOURS` | vacío mientras no se confirme el horario | igual | sí |
| `NEXT_PUBLIC_GA_ID` | opcional | vacío | sí |
| `NEXT_PUBLIC_META_PIXEL_ID` | opcional | vacío | sí |
| `ADMIN_USER` | el que elijas | `admin` | no |
| `ADMIN_PASSWORD` | contraseña nueva | la tuya | no |
| `FASHN_ENABLED` | `0` hasta autorizar el probador | `1` para probar | no |
| `FASHN_API_KEY` | tu clave de FASHN | la tuya | **no, nunca** |
| `FASHN_MODEL` | `tryon-max` | igual | no |
| `FASHN_API_BASE` | `https://api.fashn.ai` | igual | no |
| `FASHN_PUBLIC_BASE_URL` | `https://plusmoda.com.co` | el túnel del momento | no |
| `FASHN_LOOK_MODO` | `look` (o `prenda`, ver docs/SHOP-THE-LOOK.md) | `look` | no |

Ninguna variable del probador lleva el prefijo `NEXT_PUBLIC_`: con ese prefijo
Next las incrusta en el JavaScript que descarga cualquier visitante, y la clave
quedaría pública. `ADMIN_PASSWORD` vacía deja `/admin` respondiendo 404.

El dominio del túnel de Dev Tunnels sólo vive en tu `.env.local`, que no se
sube a GitHub. En producción el origen de las fotografías es el dominio
oficial.

## 2. Subir a GitHub

El proyecto no trae repositorio. Desde la carpeta del proyecto:

```bash
git init -b main
git add .
git status            # comprueba que NO aparezcan .env.local, node_modules ni .next
git commit -m "PLUS MODA: tienda completa"
```

Crea el repositorio **privado** en github.com (sin README ni .gitignore, el
proyecto ya los trae) y conéctalo:

```bash
git remote add origin https://github.com/<tu-usuario>/plus-moda.git
git push -u origin main
```

`.gitignore` ya excluye `node_modules`, `.next`, `.env`, `.env.local`,
`test-results`, `playwright-report`, los `.tsbuildinfo` y los `.backup`. Si
alguna vez subes una clave por error, rótala en FASHN: borrarla del repositorio
no la borra del historial.

## 3. Desplegar en Vercel

1. vercel.com → **Add New… → Project** → importa el repositorio.
2. Framework: **Next.js** (se detecta solo). No cambies los comandos: build
   `next build`, instalación `npm install`.
3. **Environment Variables**: pega las de la tabla de arriba antes del primer
   despliegue. Marca producción y vista previa según corresponda; deja
   `FASHN_ENABLED=0` hasta que decidas abrir el probador.
4. **Deploy**. El primer despliegue queda en una dirección `*.vercel.app`.
5. Comprueba ahí la tienda antes de apuntar el dominio.

Node: el proyecto fija `>=20.9` en `package.json` y trae `.nvmrc`.

## 4. Dominio plusmoda.com.co

1. En el proyecto de Vercel: **Settings → Domains → Add** → `plusmoda.com.co`.
   Añade también `www.plusmoda.com.co` y deja una de las dos como principal con
   redirección de la otra.
2. Vercel muestra en la ficha del dominio los valores exactos que debes crear
   en el panel DNS de donde compraste el dominio:
   - **Apex** (`plusmoda.com.co`): registro **A** con el valor que indique esa
     ficha. Suele ser `76.76.21.21`, aunque los proyectos nuevos reciben otra
     dirección del grupo de Vercel, así que copia la que te muestre a ti y no
     una que encuentres en un tutorial.
   - **www**: registro **CNAME** hacia el destino que indique la misma ficha.
   - Borra registros A o AAAA anteriores del apex, o la verificación falla.
3. El certificado HTTPS lo emite Vercel solo cuando el DNS propaga (de minutos
   a unas horas).
4. Cuando el dominio responda, cambia en Vercel
   `NEXT_PUBLIC_SITE_URL=https://plusmoda.com.co` y
   `FASHN_PUBLIC_BASE_URL=https://plusmoda.com.co`, y vuelve a desplegar para
   que canonical, sitemap, Open Graph y el probador usen el dominio definitivo.

## 5. Lista de verificación antes de abrir al público

- [ ] La portada, las dos colecciones, el catálogo, una ficha, el carrito y
      contacto cargan sin errores de consola.
- [ ] El pedido por WhatsApp abre el chat con el mensaje correcto.
- [ ] `https://plusmoda.com.co/sitemap.xml` y `/robots.txt` muestran el dominio
      oficial, no `localhost` ni `*.vercel.app`.
- [ ] Las fichas antiguas `/producto/<id>` redirigen con 301 a la URL nueva.
- [ ] `/admin` pide usuario y contraseña, y la contraseña es nueva.
- [ ] Las fotografías se ven completas, sin recortes.
- [ ] Con `FASHN_ENABLED=0` el probador avisa de que no está disponible y no
      hace ninguna llamada externa.
- [ ] Antes de abrir el probador: política de privacidad publicada, saldo en la
      cuenta de FASHN y `FASHN_PUBLIC_BASE_URL` apuntando al dominio oficial.
- [ ] Primera prueba real del probador: una sola, y se comprueba el gasto en el
      panel de FASHN.

## 6. Panel de looks en producción

En Vercel el disco del despliegue es de solo lectura, así que `/admin/looks`
no puede guardar allí. Al pulsar «Guardar cambios» el panel lo detecta y
descarga `looks.json` con los cambios: reemplaza `data/looks.json` en el
proyecto, súbelo a GitHub y Vercel publica la tienda con los looks nuevos.
En tu equipo (`npm run dev` o `npm start`) el panel guarda directamente.
