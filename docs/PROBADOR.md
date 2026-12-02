# Probador virtual · configuración y pruebas

El probador envía a FASHN dos imágenes: la fotografía de la clienta y la
fotografía de la prenda. La de la clienta siempre viaja dentro de la petición,
en base64, y no se guarda en ningún disco. La de la prenda admite dos formas, y
ahí estaba el fallo que se reportó.

## El fallo original

La primera versión componía la dirección de la prenda con
`NEXT_PUBLIC_SITE_URL`, que en desarrollo vale `http://localhost:3000`. FASHN no
recibe el archivo: lo descarga desde sus propios servidores, y `localhost` para
ellos es su propia máquina. La descarga fallaba, FASHN respondía
`ImageLoadError` y la tienda lo traducía a «No pudimos leer la fotografía.
Prueba con un JPG o un PNG», un mensaje que culpaba a la clienta de una
fotografía que estaba bien.

## Los dos modos de enviar la prenda

El modo se decide por `FASHN_PUBLIC_BASE_URL`.

| `FASHN_PUBLIC_BASE_URL` | Qué recibe FASHN | Cuándo usarlo |
| --- | --- | --- |
| vacía | la imagen en base64, leída de `public/images` | por defecto; funciona en local y en producción, sin túnel |
| un origen HTTPS público | la dirección `https://origen/images/...` | cuando se quiera que FASHN descargue la imagen, con túnel en desarrollo o el dominio en producción |

Las direcciones que usa la tienda para mostrar sus fotografías a las visitantes
no cambian en ningún caso: este origen se usa sólo en la llamada al probador.

## Modo túnel (desarrollo)

1. Levanta la tienda: `npm run dev` (o `npm start` tras `npm run build`).
2. Abre un túnel HTTPS al puerto 3000 y **pon su acceso en público**. Con la
   herramienta de Microsoft:

   ```bash
   devtunnel host -p 3000 --allow-anonymous
   ```

   Si el túnel pide inicio de sesión, FASHN recibe la página de login en lugar
   de la imagen y la prueba falla.
3. Copia el dominio que te dé el túnel en `.env.local`, sin barra final:

   ```
   FASHN_PUBLIC_BASE_URL=https://xxxxxxx-3000.use2.devtunnels.ms
   ```

   El dominio cambia cada vez que se recrea el túnel, por eso va en variable de
   entorno y nunca escrito en el código.
4. Comprueba que las dos marcas se descargan:

   ```bash
   npm run fashn:tunel
   ```

   Descarga una fotografía de MORELLY y una de MAK@RENA e informa del código
   HTTP, el tipo de contenido y el tamaño. No llama a FASHN ni gasta créditos.
5. Reinicia el servidor de la tienda para que lea la variable nueva.

**El túnel debe permanecer activo y con acceso público durante todo el tiempo
que se use el probador.** Si se cierra, el probador no genera nada: avisa de un
problema de configuración y no crea ninguna predicción, de modo que no se gasta
crédito en una generación condenada a fallar.

En producción no hace falta túnel: basta poner el dominio real
(`plusmoda.com.co`) o dejar la variable vacía y seguir en base64.

## Qué se rechaza antes de generar

El probador no envía a FASHN ninguna dirección que no sea HTTPS pública. Se
rechazan `http://`, `localhost`, `127.0.0.1`, `0.0.0.0`, `[::1]`, `10.x.x.x`,
`192.168.x.x`, `172.16–31.x.x`, `169.254.x.x`, los nombres de máquina sin punto
y los dominios `.local` y `.internal`. La comprobación está en
`lib/url-publica.ts` y se repite como último filtro dentro de
`crearPrediccion`, para que ningún cambio futuro vuelva a introducir el fallo
sin que salte una prueba.

## Activar el probador

```
FASHN_ENABLED=1
FASHN_API_KEY=tu-clave
FASHN_PUBLIC_BASE_URL=https://tu-tunel-o-dominio   # opcional
```

Con `FASHN_ENABLED=0` el probador no hace ninguna llamada externa: la ficha
muestra el aviso de que no está disponible.

Una prueba real con `tryon-max` en modo `fast` y resolución `1k` cuesta
1 crédito. Las predicciones que fallan no se cobran.

## Pruebas

```bash
npm run check:data   # 135 productos, fotos presentes
npm run lint         # tipos
npm run build        # build de producción
npx playwright test  # suite completa, siempre contra el simulador
npm run fashn:tunel  # descarga real de las dos marcas desde el túnel
npm run fashn:estado <id>…   # consulta el estado de predicciones ya creadas
```

Las pruebas automáticas nunca llaman a `api.fashn.ai`: apuntan a
`tests/fashn-mock.mjs`. El simulador rechaza expresamente una prenda enviada
como `http://` o hacia una dirección privada, así que si el fallo original
volviera, la suite lo detecta.
