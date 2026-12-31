# Retro Beats

Reproductor de música para Android hecho con Expo (React Native). Toca la música guardada en el teléfono y le pone temas visuales retro y modernos, letras sincronizadas (con romaji para las canciones japonesas), carátulas, listas y un resumen de escucha.

- La app está en [`mobile/`](mobile/).
- Los APK están en [`apk/`](apk/); el último es `RetroBeats-0.2.9-alpha.apk` (31 de diciembre de 2026).
- El detalle completo de cada cambio y de cada prueba está en [AGENTS.md](AGENTS.md). Este archivo es el resumen para retomar el trabajo en otra sesión.

**Última actualización de este resumen: 31 de diciembre de 2026.**

## Cómo retomar

1. `git pull`, luego `git lfs pull` (las imágenes y los APK van por Git LFS).
2. `cd mobile && npm install`.
3. Para probar cambios de código: `npx expo start` y abrir con Expo Go en el teléfono (ADB inalámbrico, ver «New machine setup» en AGENTS.md).
   - **Sin teléfono:** `npm run web:preview` y abrir http://localhost:8090 en el navegador, mejor con la vista de móvil de las herramientas de desarrollo. Funciona con canciones de ejemplo que suenan, no con tu música ni tus archivos. También sirve `npx expo start --web`, que se recarga al guardar.
4. Antes de cada commit: `npx tsc --noEmit`, `npx eslint .` y `npm test` (pruebas de letras y de la app).
5. Reglas de trabajo: se hace commit local y **solo se sube (push) cuando la persona lo pide**; los APK se agrupan por versión; todo lo que no se probó en el teléfono se anota como no probado.

## Estado de la versión

- Versión: **0.2.9-alpha** (`versionCode` 11). **APK del 31 de diciembre (EAS 3d6c1d5a)** en `apk/RetroBeats-0.2.9-alpha.apk`, con el rediseño de temas: **sin instalar ni probar en el teléfono** (ver «Por probar en el teléfono» abajo).
- Para compilar se usa `CI=1 EAS_NO_VCS=1 EAS_SKIP_AUTO_FINGERPRINT=1 npx eas-cli build --platform android --profile preview --non-interactive --no-wait --json` desde `mobile/`: con `EAS_NO_VCS=1` y el `.easignore` de la raíz solo se sube `mobile/`, sin los APKs viejos (más de 1 GB).
- El flujo de GitHub Actions (`.github/workflows/apk.yml`) está en pausa: el secreto `EXPO_TOKEN` llega vacío.
- **APK del 20 de diciembre (EAS 5f29cd4c)** con todo lo de abajo, instalado y probado en el teléfono: pesa 49 MB (antes 102), abre sin errores, se vieron la barra, Temas, «Canciones quitadas», «Servicios lentos», la búsqueda, y las aperturas y reproductores de Bolsillo y Arcade. Falla menor vista: unas rayitas finas a los lados de la muesca.

## Rediseño de temas (30 y 31 de diciembre de 2026, en el APK del 31)

Hecho con las skills mobile-redesign-app, mobile-taste e impeccable. Revisado con TypeScript, eslint, `npm test` (27 + 10) y la versión web; el diseño completo está en [DESIGN.md](DESIGN.md).

- **Tema Funda** (el principal y el de las instalaciones nuevas): rojo y negro, letras pixel (Jersey 10 y DotGothic16, que también tiene japonés), apertura propia e icono propio.
- **Inicio como funda de recopilatorio** en todos los temas: un bloque del color del tema con el nombre de la sección, el número de canciones en grande y el botón Mix.
- **Listas sin números:** cada fila lleva carátula, título, artista y duración; la canción que suena lleva el ecualizador.
- **Reproductor compacto:** la carátula se ajusta para que los controles, los botones y la letra se vean sin desplazar. El número de pista grande se queda («Agregadas · pista N de M»).
- **7 temas:** Funda, Arcade, Bolsillo, Cinta, Dinámico, Vinilo y Ocaso. Se quitaron Estudio, Terminal Pro y Neón.
- **Dinámico** toma los colores de la carátula real (ya visto en el teléfono con el APK del 30).
- Contraste y tamaños de letra revisados en todos los temas, y la opción del teléfono «Quitar animaciones» se respeta.

## Por probar en el teléfono (APK del 31 de diciembre)

Instalar con `adb install -r apk/RetroBeats-0.2.9-alpha.apk` (se conservan los datos) y revisar:

1. **Listas:** Inicio y las listas de reproducción sin números; la canción que suena muestra el ecualizador.
2. **Temas:** salen 7 tarjetas (01 a 07); probar cada tema en Inicio, el reproductor y Temas.
3. **Reproductor compacto:** controles, botones y tarjeta de letra visibles sin desplazar, en los 7 temas.
4. **Número de pista:** tocar la fila 3 de Agregadas debe decir «pista 3 de …»; el modo aleatorio se queda como estaba; un número de tres cifras no aprieta el título.
5. **Arcade:** funda durazno con esquina carmesí y cifras grandes sin encimarse.
6. **Ocaso:** la apertura dice «OCASO».
7. **Funda:** su icono en el lanzador.
8. **Accesibilidad:** letra del sistema a 1,3x (que nada se corte) y «Quitar animaciones» (aperturas, títulos y disco quietos).
9. **Pendientes de antes:** la letra guardada de «Unmotivated Song», las vibraciones, la barra con un dedo real, el icono de Ocaso, arrastrar para ordenar y la cola en el APK, el corazón de la notificación, «Pegar del portapapeles», los tiempos aproximados de letra.
10. Al terminar, volver a poner el tema **Dinámico** (en el teléfono quedó Funda) y anotar en AGENTS.md qué se probó.

## Después del APK del 20 de diciembre (en el APK del 31)

- **Ordenar canciones arrastrando:** mantén una canción y muévela arriba o abajo, en Inicio › Agregadas y dentro de una lista. La lista se desplaza sola en los bordes. La imagen de una lista es la carátula de su primera canción. Probado en la versión web, no en el teléfono.
- **Muesca de la barra** sin las rayitas a los lados. Visto en la versión web.
- **Cola de reproducción:** también se ordena arrastrando. Probado en la versión web.
- **Versión 0.2.9** y 9 pruebas automáticas nuevas (orden, cola, búsqueda, artistas de etiquetas); `npm test` corre las 36 y EAS las corre antes de compilar.

## Tanda del 27 de noviembre de 2026

Sin compilar y sin probar en el teléfono, porque no estaba conectado. Se comprobó con TypeScript, eslint y 27 pruebas automáticas, y se revisó la versión web en un navegador con tamaño de teléfono.

### Velocidad
- **Búsqueda:** cada lista calcula su índice una sola vez y filtra cuando dejas de escribir (debounce de 180 ms). Además encuentra títulos en japonés, que antes no aparecían nunca.
- **Internet:**
  - Si la misma consulta sale dos veces a la vez, solo se hace una.
  - Las respuestas se guardan 10 minutos en memoria.
  - Las consultas que tardan más de 2,5 s se anotan en «Servicios lentos», dentro de Música del teléfono.
  - Todas tenían ya un límite de 12 s.
- **Carátulas:** se guardan como WebP de 900 px como máximo, también las que ya tenías. Aparecen con un fundido y solo se cargan las que están en pantalla.
- **Skeletons:** filas de relleno mientras carga la biblioteca, en lugar de «Sin canciones».
- **Fuentes:**
  - Están dentro de la app y solo en los grosores que se usan: 1,8 MB en lugar de unos 9,7 MB. Se quitaron 16 dependencias.
  - Las del tema elegido cargan primero.
- **Carga por partes:** Resumen, Rewind, Música del teléfono, el buscador de letras y la sincronización a mano se cargan al abrirlos.
- **Menos redibujos:** la barra inferior ya no se redibuja con cada cambio del reproductor.

### Pendientes resueltos
- **«Canciones quitadas»** en Música del teléfono, para restaurar lo quitado con «Quitar de la app».
- **Etiquetas** de archivos `.m4a`, `.opus`, `.ogg` y `.flac`: título, artista, carátula y letra.
- **Artistas basura** de las etiquetas («… Lyrics», «… TV», descripciones de versión, enlaces) descartados.
- **Pantalla Temas:** tarjetas sin contorno.
- **Barra inferior:**
  - La muesca está dibujada en una sola pieza, así que ya no deja la rayita al deslizarse.
  - En Arcade, el nombre de la pestaña abierta sale en durazno para que se lea.
- **Iconos nuevos** de Arcade y Bolsillo.
- **APK:**
  - Sin las librerías x86 de emulador, unos 20 MB menos.
  - Sin los permisos de fotos y videos.
- **Corregido** un fallo viejo: el filtro de recopilatorios de Apple Music nunca reconocía la palabra «cover».

### Versión web
- Revisadas en el navegador:
  - Inicio con canciones de ejemplo, que suenan;
  - la búsqueda;
  - Temas;
  - la apertura y el reproductor de Bolsillo y de Arcade;
  - el menú, Música del teléfono y Listas.
- Deezer y NetEase no aceptan consultas desde un navegador, así que en la versión web no se usan.

### Decisión
- Whisper queda fuera de la app. Un `.lrc` hecho en el PC sigue funcionando si se pone junto a la canción.

## Últimas actualizaciones (21 y 22 de noviembre de 2026)

Vistas en Expo Go en el teléfono, salvo donde se indica.

### Barra inferior

- Barra flotante en todos los temas, con el icono y el nombre de cada pestaña.
- Debajo de la pestaña abierta, la barra se hunde en una muesca curva y el icono sube a un círculo del color del tema. La muesca y el círculo se deslizan juntos, con los iconos y los nombres desvaneciéndose de uno a otro.
- El botón y la muesca son redondos en todos los temas (antes eran cuadrados en Arcade y Bolsillo).
- **Arreglado:** al salir del reproductor tocando otra pestaña, el círculo regresaba un momento a «Canción». Ahora va directo. Al arrastrar el dedo por la barra, el círculo sigue al dedo.

### Temas

- **Nuevo tema Ocaso:** fondo casi negro con un cielo magenta, coral y ámbar arriba, letra de título con serifa y acento ámbar.
- **Arcade 8-bit modernizado** con la paleta azul noche, carmesí, durazno y vino, un brillo rojizo arriba y movimientos suaves. Conserva las letras pixel y las esquinas escalonadas.
- **Bolsillo LCD modernizado:** diseño plano lima y negro, esquinas redondas y cápsulas negras.
- **Consola de bolsillo gris** en el reproductor de Bolsillo, con «RetroBeats» como marca y las bocinas dentro del cuerpo.
- **Apertura de Bolsillo:** la consola se enciende. Se prende la luz roja, la pantalla pasa de apagada a verde, baja el logo y parpadea.
- Se quitaron los contornos de todos los temas.

### Música y letras

- El índice A–Z pone las canciones japonesas bajo «和» (antes «日»).
- Letras japonesas: el romaji sale debajo de cada línea, también en letras sin tiempos. Las letras que traen japonés y romaji en líneas separadas se juntan, y las que solo traen romaji recuperan el japonés.
- «Datos y letra» permite copiar la letra con sus tiempos para corregirla, y restaurar la anterior.
- **Rewind:** la tarjeta del artista del año cuenta cada artista por separado y muestra su foto y sus canciones más escuchadas.

### Uso general

- Las pestañas ya abiertas se quedan montadas, así que volver a ellas es instantáneo y conserva el desplazamiento.
- Deslizar entre pestañas sigue al dedo.
- Hay vibraciones cortas al cambiar de pestaña, al reproducir y en el corazón de favoritos.
- **Arreglado:** la música ya no se detiene al cambiar de tema. Esto se comprobó en un APK.

## Pruebas hechas

- **En Expo Go:**
  - La barra inferior, con toques y arrastres simulados por ADB. Con un dedo real no se ha probado.
  - Arcade, Ocaso y Bolsillo en Inicio y en el reproductor.
  - La apertura de Bolsillo después de un arranque en frío.
  - Listas, el menú lateral y Resumen.
  - El salto «和» del índice A–Z.
  - La letra de «Unmotivated Song» con su romaji.
- **En el APK del 22 de noviembre (EAS 6c2d4bac):**
  - Abre sin errores con 231 canciones de la persona.
  - La música sigue sonando al cambiar de tema.
  - El Rewind con los datos reales.
  - El deslizamiento rápido entre pestañas.

## Lo que falta

La lista de pruebas del APK nuevo está arriba, en «Por probar en el teléfono».

### Por revisar en pantalla

- Los temas Cinta y Vinilo con la barra nueva.
- Las pantallas Listas y Resumen de Bolsillo. La tarjeta de Bolsillo en Temas ya se vio en la versión web.
- Ya resuelto en código, falta verlo en el teléfono:
  - las tarjetas de Temas sin contorno;
  - la rayita de la muesca;
  - los iconos nuevos de Bolsillo y Arcade.
- En Música del teléfono, Resumen y el menú, la barra marca «Inicio» porque esas pantallas no tienen pestaña propia. Viene de antes.

### Mejoras pendientes

- Probar en el teléfono todo lo de la tanda del 27 de noviembre:
  - la conversión de tus carátulas a WebP;
  - las etiquetas de `.m4a` y `.opus` reales;
  - la lista de canciones quitadas;
  - el tamaño del APK;
  - que no falte ningún permiso necesario.
- Probar:
  - el corazón de la notificación;
  - «Pegar del portapapeles»;
  - los tiempos aproximados de letra;
  - la búsqueda de letras en las páginas de Letras.com y Musixmatch.
- Revisar a mano artistas y carátulas de las listas; los artistas basura que vienen de las etiquetas ahora se descartan solos.
- Elegir los próximos diseños de Claude Design (Horizonte 84, Radio Válvula, Polaroid, Memphis Pop y el laberinto) y qué entra en la 0.3.0.
- Antes de Google Play, declarar el permiso de acceso a todos los archivos en la consola de Google Play. Es un formulario, no código.
