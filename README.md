# TPV Viceman para Android

App que abre el TPV (https://viceente46.github.io/TiendaCaseraTPV/) a pantalla completa
y le deja imprimir tickets y abrir el cajón **directamente** en la impresora del terminal:
por puerto serie, USB o red. No necesita RawBT.

## Compilar (Android Studio)

1. Descarga este proyecto (rama `android`, botón *Code → Download ZIP*) y descomprímelo.
2. Android Studio → *Open* → elige la carpeta descomprimida. Espera a que termine "Gradle sync".
3. Si pide instalar el **NDK** o **CMake**, pulsa el enlace azul *Install…* y acepta.
4. Menú *Build → Build App Bundle(s) / APK(s) → Build APK(s)*.
5. Al terminar, *locate* → `app/build/outputs/apk/debug/app-debug.apk`.

## En la tablet

1. Activa *Ajustes → Seguridad → Orígenes desconocidos*.
2. Copia `app-debug.apk` a la tablet y ábrelo para instalar.
3. Abre **TPV Viceman** → *Ajustes* → **Buscar impresora**.
4. Pulsa *Probar TODOS los puertos*: el puerto bueno es el que salga impreso. Pulsa *Usar esta*.
5. Prueba el cajón (pin 2 o 5).

## Cómo funciona

- `MainActivity`: WebView con el TPV y el puente `window.TPVNative` (`print`, `openDiag`, `saveFile`, `status`).
- `DiagActivity`: pantalla para encontrar la impresora.
- `SerialPort` + `cpp/serial_port.c`: escribe en `/dev/ttyS*` con la velocidad elegida y deja el puerto como estaba.
- `Printer`: envío por serie, USB (bulk) o red (puerto 9100).
