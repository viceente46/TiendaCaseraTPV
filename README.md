# TPV Alimentación Viceman · versión tablet (Android)

Aplicación web instalable para la tablet de la tienda. Funciona sin internet una vez abierta la primera vez.

- Datos: se guardan en la propia tablet (Ajustes → Copia de seguridad).
- Impresora y cajón: con la app RawBT (Google Play), que recibe los tickets en ESC/POS.

Para publicar una versión nueva: cambia VERSION en sw.js y sube los cambios a esta rama.

## Compatibilidad con tablets antiguas

El código se edita en `src/app.js` y `src/escpos.js`. Después se ejecuta `node build.js`, que genera `app.js` y `escpos.js` en JavaScript antiguo (ES5) para navegadores Android viejos. `polyfills.js` añade las funciones que les faltan. Si algo falla al arrancar, la app muestra el error y la versión del navegador en una franja roja abajo.
