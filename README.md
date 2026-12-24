# Caosímetro

App de escritorio para registrar tu historial de **ARAM: Caos** en League of Legends. Se conecta al cliente de LoL para guardar cada partida automáticamente y mostrar estadísticas, en español.

Hasta la versión 1.17 se llamaba Mayhem Tracker (español). Está basado en [Mayhem Tracker](https://github.com/Yhprum/mayhem-tracker) de Yhprum (licencia MIT), con la interfaz y los datos del juego en español y funciones propias.

## Funciones

- Detecta las partidas automáticamente a través del cliente de League
- Historial con el detalle de cada partida, marcador en vivo y resumen al terminar
- **Nota de maestría (S+, S, A…) de cada partida**, tuya y de tus premades
- **Rango de cada jugador** desde la pantalla de carga, promedio de cada equipo y porcentaje de victorias según el nivel de los rivales. Es el rango actual de la Grieta, como guía aproximada: ARAM no tiene uno público
- Estadísticas de campeones, aumentos y amigos, con porcentaje de victorias
- **Comparación de los 10 jugadores** al terminar: daño, curación, daño recibido, mitigado y control. La app pasa sola a En vivo cuando carga una partida y avisa con una ventanita cuando están los resultados (se puede apagar)
- **Tarjeta de cualquier partida**, con la comparación de los 10, para ver o copiar como imagen, y **ficha de cada campeón** con un clic en su nombre desde el historial
- **Cómo terminaste** cada partida (daño de ataque, penetración, letalidad, poder de habilidad, vida...) y **tus máximos** de cada estadística, con la partida en que los lograste. El juego solo da estos datos mientras se juega, así que hace falta tener la app abierta
- **Perfil de los jugadores que te cruzas seguido** (3 partidas o más, contigo o en contra): clic en su nombre
- Temas con colores, imagen de fondo y formas propias, que se pueden crear y compartir (ver [Temas](#temas))
- Resúmenes de temporada y partidas exportables como imagen PNG
- Base de datos local SQLite con copias de seguridad automáticas

## Descarga

Descarga `Caosimetro.exe` de la [última versión](https://github.com/Couchraver/mayhem-tracker-es/releases/latest) y ejecútalo. Es portable: no se instala y puede estar en cualquier carpeta. La app avisa cuando hay una versión nueva y se actualiza sola.

### Si Windows muestra "Windows protegió tu PC"

Es normal: el `.exe` no tiene firma digital (un certificado cuesta cientos de dólares por año), y Windows SmartScreen avisa así con cualquier programa sin firmar que todavía tiene pocas descargas. No significa que se haya detectado nada.

1. Haz clic en **Más información**.
2. Haz clic en **Ejecutar de todas formas**.

Solo pasa la primera vez que lo abres.

Para comprobar que el archivo es el original, compara su SHA256 con el que figura en las notas de la versión. En PowerShell:

```powershell
Get-FileHash .\Caosimetro.exe
```

El código es público, y el `.exe` lo compila GitHub Actions directamente desde este repositorio ([`release.yml`](.github/workflows/release.yml)).

## Uso

1. Abre el cliente de League e inicia sesión. La app usa la API local del cliente, así que el cliente tiene que estar abierto para detectar tu cuenta, importar el historial o guardar partidas nuevas.
2. Abre Caosímetro. Arriba a la derecha se ve el estado de la conexión.
3. La primera vez que se conecta una cuenta, importa tus partidas anteriores de Mayhem. Riot solo guarda las últimas 1000 partidas de cada cuenta (de todas las colas), así que la importación llega hasta ahí.
4. Después guarda cada partida al terminarla: déjala abierta mientras juegas.

Las partidas se guardan en `%APPDATA%\mayhem-tracker\data` (la carpeta conserva el nombre anterior para no perder el historial), con copias de seguridad automáticas al lado.

## Actualizaciones automáticas

- **Cada parche de LoL:** campeones, objetos, aumentos e íconos se descargan solos al abrir la app. Las descripciones de los aumentos vienen incluidas en la app, así que una Action ([`patch-update.yml`](.github/workflows/patch-update.yml)) revisa cada 6 horas si salió un parche nuevo. Si cambiaron, las regenera en español y publica una versión nueva.
- **Versiones a mano:** `npm version patch` (o `minor`) y `git push --follow-tags`. La Action [`release.yml`](.github/workflows/release.yml) compila y publica.

## Temas

En Configuración hay seis temas, y se pueden agregar más con **Agregar tema**. Un tema es un archivo `.json` que solo lleva colores, formas y una imagen: no tiene código, así que usar el de otra persona es seguro.

Para crear uno, elige el que más se parezca a lo que quieres, toca **Guardar una copia** y edita el archivo con el Bloc de notas. Solo son obligatorios `fondo`, `tarjeta`, `acento` y `texto`; lo demás se completa solo.

```json
{
  "nombre": "Mi tema",
  "autor": "Tu nombre",
  "colores": {
    "fondo": "#080818",
    "tarjeta": "#0e0f26",
    "acento": "#ffb27a",
    "texto": "#c9c4dc"
  },
  "formas": {
    "esquinas": "cortadas",
    "botones": "flecha",
    "relleno": "lleno",
    "barras": "cristal",
    "brillos": false
  },
  "opacidad": 0.72,
  "imagen": { "archivo": "fondo.jpg", "oscurecer": 0.6, "desenfocar": 0 }
}
```

| Qué                          | Opciones                                                                                                                                                 |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Otros colores                | `tarjetaActiva`, `borde`, `acentoClaro`, `detalle`, `textoFuerte`, `victoria`, `derrota`, `aliados`, `rivales`, `daño`, `recibido`, `curación`, `brillo` |
| `esquinas`                   | `redondas`, `rectas`, `cortadas`                                                                                                                         |
| `botones`                    | `redondos`, `rectos`, `cortados`, `pastilla`, `flecha`                                                                                                   |
| `relleno` (de los botones)   | `suave`, `lleno`                                                                                                                                         |
| `barras`                     | `simples`, `cristal`                                                                                                                                     |
| `opacidad` (de las tarjetas) | de `0.35` a `1`                                                                                                                                          |
| `imagen`                     | PNG, JPG o WebP de hasta 8 MB, en la misma carpeta que el archivo. `oscurecer` va de `0` a `1` y `desenfocar` de `0` a `30`                              |

Al agregarlo, la imagen queda guardada dentro del archivo. Con **Abrir carpeta** lo encuentras para compartirlo.

## Traducción

Los componentes escriben sus textos en inglés y [`src/renderer/i18n/runtime.ts`](src/renderer/i18n/runtime.ts) los reemplaza en pantalla con [`es.json`](src/renderer/i18n/es.json). Al agregar textos nuevos:

```bash
cd i18n && npm ci
node extract.mjs                          # junta los textos del código en strings.json
ANTHROPIC_API_KEY=... node translate.mjs  # traduce con Claude los que falten en es.json
```

También se pueden agregar a mano en `es.json`.

## Desarrollo

```bash
npm ci --ignore-scripts
node node_modules/electron/install.js
npm run dev
```

Antes de publicar (la Action también lo revisa):

```bash
npm run typecheck
npm run lint
npm run format
```

Para compilar el ejecutable portable de Windows: `npm run dist`.

## Aviso

Caosímetro se creó bajo la política "Legal Jibber Jabber" de Riot Games usando recursos de Riot Games. Riot Games no respalda ni patrocina este proyecto.
