# Retro Beats

Reproductor de música para Android hecho con Expo (React Native). Toca la música guardada en el teléfono y le pone temas visuales retro y modernos, letras sincronizadas (con romaji para las canciones japonesas), carátulas, listas y un resumen de escucha.

- La app está en [`mobile/`](mobile/).
- Los APK están en [`apk/`](apk/); el último es `RetroBeats-0.2.8-alpha.apk`.
- El detalle completo de cada cambio y de cada prueba está en [AGENTS.md](AGENTS.md). Este archivo es el resumen para retomar el trabajo en otra sesión.

**Última actualización de este resumen: 27 de noviembre de 2026.**

## Cómo retomar

1. `git pull`, luego `git lfs pull` (las imágenes y los APK van por Git LFS).
2. `cd mobile && npm install`.
3. Para probar cambios de código: `npx expo start` y abrir con Expo Go en el teléfono (ADB inalámbrico, ver «New machine setup» en AGENTS.md).
4. Antes de cada commit: `npx tsc --noEmit`, `npx eslint .` y `npm run test:lyrics`.
5. Reglas de trabajo: se hace commit local y **solo se sube (push) cuando la persona lo pide**; los APK se agrupan por versión; todo lo que no se probó en el teléfono se anota como no probado.

## Estado de la versión

- Versión: **0.2.8-alpha** (`versionCode` 10).
- **Las compilaciones de EAS están agotadas hasta el 1 de diciembre de 2026** (plan gratuito). Hasta entonces los cambios se prueban solo en Expo Go.
- El flujo de GitHub Actions (`.github/workflows/apk.yml`) está en pausa: el secreto `EXPO_TOKEN` llega vacío.
- Todo lo hecho desde el 22 de noviembre (lista de abajo) **no está en ningún APK todavía**.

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

### Al volver EAS (1 de diciembre)

1. Compilar el APK con todo lo de arriba, instalarlo con `adb install -r` y probar en el teléfono:
   - la letra guardada de «Unmotivated Song»;
   - las vibraciones;
   - la barra con el dedo;
   - la apertura y el icono de Ocaso;
   - la apertura de Bolsillo (el logo en una sola línea todavía no se vio);
   - el reproductor, la tarjeta de letras y la apertura de Arcade con los colores nuevos.
2. Guardar el APK en `apk/` y anotar en AGENTS.md qué se probó.

### Por revisar en pantalla

- Los temas Cinta, Neón, Estudio, Vinilo y Terminal con la barra nueva.
- Las otras pantallas de Bolsillo: Listas, Resumen y la tarjeta en Temas.
- Las tarjetas de la pantalla Temas: todavía dibujan sus propios contornos.
- Una rayita fina en el borde de la muesca mientras el círculo está entre dos pestañas.
- Los iconos de la app: Bolsillo y Arcade aún tienen los colores viejos.

### Mejoras pendientes

- Una lista para recuperar las canciones quitadas con «Quitar de la app»; hoy no se pueden traer de vuelta.
- Revisar artistas y carátulas de las listas. Hay artistas basura que vienen de las etiquetas ID3.
- Leer etiquetas de archivos `.m4a` y `.opus`; hoy solo se leen las de MP3.
- Que la búsqueda de Inicio ignore los acentos («Ultima» no encuentra «Última»).
- Probar:
  - el corazón de la notificación;
  - «Pegar del portapapeles»;
  - los tiempos aproximados de letra;
  - la búsqueda de letras en las páginas de Letras.com y Musixmatch.
- Decidir si Whisper (letras reconocidas del audio) entra en la app o se queda como herramienta de PC.
- Elegir los próximos diseños de Claude Design (Horizonte 84, Radio Válvula, Polaroid, Memphis Pop y el laberinto) y qué entra en la 0.3.0.
- Antes de Google Play:
  - declarar el permiso de acceso a todos los archivos;
  - quitar permisos que no hacen falta;
  - quitar las librerías x86 del APK.
