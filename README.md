# Reto 10 juegos 2027

Web para que hasta 13 amigos lleven la cuenta de un reto: completar 10 juegos distintos durante 2027.

- Cada jugador entra con usuario y contraseña propios. No hace falta correo ni otra cuenta.
- Los juegos se marcan como **Por jugar**, **Jugando** o **Completado**, y se pueden cambiar todo el año.
- Cualquiera puede anular un juego de otro con un motivo. El acusado no puede restaurarlo ni borrarlo.
- El **1 de enero de 2028 a las 00:00 (hora de Bogotá)** todo queda en solo lectura. Lo aplica el servidor, no solo la página.

GitHub Pages sirve la página. Firebase (plan gratuito Spark) guarda usuarios, sesiones y datos.

## Puesta en marcha

Solo quien administra el reto necesita una cuenta de Google.

### 1. Firebase

1. En <https://console.firebase.google.com> crea un proyecto. Google Analytics no hace falta.
2. **Authentication > Método de acceso**: activa **Correo electrónico/contraseña**.
3. **Firestore Database**: crea la base de datos en **modo de producción**.
4. En la pestaña **Reglas** de Firestore, reemplaza todo por el contenido de `firestore.rules` y publica.
5. **Configuración del proyecto > Tus apps**: agrega una app web y copia `apiKey`, `authDomain`, `projectId` y `appId` en `src/config.ts`.

Esos cuatro valores son públicos por diseño y pueden ir en el repositorio. Lo que protege los datos es `firestore.rules`.

### 2. GitHub

1. Sube esta carpeta a un repositorio, en la rama `main`.
2. **Settings > Pages > Source**: elige **GitHub Actions**.
3. En **Actions**, ejecuta «Publicar en GitHub Pages» si la primera vez falló por no tener Pages activado.

Desde ahí, cada cambio en `main` prueba, compila y publica solo.

### 3. Usuarios

Abran la página y creen sus usuarios **cuanto antes**: los lugares son de los primeros 13 que se registren. Cada uno puede cambiar su nombre después, tocándolo arriba en la página; el nuevo también sirve para entrar.

## Búsqueda de juegos

El buscador consulta [RAWG](https://rawg.io/apidocs) (más de 500.000 juegos, gratis para uso personal, 20.000 consultas al mes). Sus condiciones piden conservar el enlace a RAWG que aparece bajo la lista. La clave está en `src/config.ts`; si RAWG falla o la clave está vacía, se sigue usando `src/data/catalog.ts`.

Las imágenes también salen de RAWG, que ofrece arte del juego en horizontal y no la carátula de la caja. Se piden solo al verse en pantalla y cada navegador recuerda su dirección. Si un título en español muestra otra imagen, agrega su nombre en inglés en `src/data/coverNames.ts`.

## Desarrollo

Requiere Node 24.12 o superior.

```sh
npm install
npm run dev         # sin configurar Firebase abre el modo demostración
npm test            # lógica del reto
npm run test:rules  # reglas de seguridad, con el emulador (requiere Java 25)
npm run build
```

| Carpeta | Qué tiene |
| --- | --- |
| `src/config.ts` | Fechas, meta, lugares y datos de Firebase |
| `src/domain` | Lógica del reto, sin interfaz ni servidor |
| `src/data/catalog.ts` | Lista inicial de juegos |
| `src/search` | Búsqueda de juegos en RAWG |
| `src/backend` | Contrato con el servidor, versión Firebase y versión demo |
| `src/components` | Interfaz |
| `firestore.rules` | Permisos y cierre que aplica el servidor |

Las fechas y los 13 lugares están en `src/config.ts` **y** en `firestore.rules`. Cambia los dos y vuelve a publicar las reglas en Firebase.

## Problemas comunes

**Alguien olvidó su contraseña.** No se recupera por correo. En la consola de Firebase:
1. En **Authentication**, borra su usuario (aparece como `nombre@reto10.local`, con el nombre que usó al registrarse).
2. En **Firestore > slots**, borra su lugar (de `p1` a `p13`).
3. Que cree su usuario otra vez. Toma el lugar libre y conserva sus juegos.

**Un desconocido ocupó un lugar.** Haz lo mismo con su usuario.

## Límites conocidos

- El máximo de 10 juegos por repisa lo controla la página, no el servidor. Pasarse no da ventaja.
- La fecha de completado la escribe cada uno. El servidor exige que sea de 2027, pero solo la página impide poner una fecha futura.
