# TPV Tienda Casera

Programa de caja **táctil** para una tienda de comidas caseras que vende **por peso**:
se pone el precio del kilo y, al pesar, el programa calcula lo que vale (12 €/kg × 250 g = 3,00 €).
Funciona **sin internet**, sin cuotas, y los datos se quedan en el propio ordenador.

## Qué hace

| Pantalla | Para qué |
|---|---|
| **Vender** | Productos por categorías. Los de **⚖ peso** abren el teclado de gramos (atajos 100 g… 1 kg, o los kilos con coma como en la báscula: `0,250`). El precio del kilo se puede cambiar en el momento. También vale "**dame 5 € de croquetas**": se escribe el importe y calcula los gramos. Los de **unidad** (pan, bebidas, tortillas) suman con un toque. **Otro importe** para algo que no esté dado de alta. |
| Cobro | **Efectivo** (un toque en el billete con el que paga = cobrado, y sale el cambio en grande) o **Tarjeta**. Después pregunta: **Sin ticket / Ticket / Factura**. |
| **Ventas** | Tickets del día: ver, reimprimir, facturar después o anular con motivo. Facturas del año en PDF. |
| **Cierre** | Lo vendido (efectivo, tarjeta, nº de tickets), el dinero con el que se empezó, cuánto hay ahora en el cajón → **"✔ La caja cuadra"** o **"Faltan / Sobran X €"**. Botón opcional para **contar billetes y monedas**. Imprime el resumen. |
| **Clientes** | Sólo para hacer facturas (nombre y NIF/CIF). |
| **Productos** | Alta y edición: a peso (precio del kilo) o por unidad, IVA de cada uno. |
| **Cajón** | Se abre solo al cobrar en efectivo (o siempre, o nunca: se elige en Ajustes). Botón **💰 Abrir cajón** en la barra lateral para dar cambio. |
| **Ajustes** | Datos de la tienda, impresora, cajón, preguntar/imprimir siempre/nunca el ticket, abrir al encender el ordenador, copias de seguridad y mantenimiento. |

## Pensado para no fallar en pleno servicio

- **Cada venta se graba en disco al momento** (SQLite en modo WAL + `synchronous=FULL`): aunque se vaya la luz, lo cobrado no se pierde.
- **El ticket que se está haciendo se guarda en cada toque.** Si el programa se cierra o el ordenador se reinicia, al abrir aparece tal cual.
- **La impresora nunca bloquea una venta.** Si no tiene papel o está apagada, avisa a los 20 s y se reimprime desde *Ventas*.
- **Si la pantalla se cuelga, se recarga sola** (o con **F5**) sin perder nada.
- **Copias de seguridad automáticas**: al abrir, cada 20 minutos si hay ventas nuevas, al hacer el cierre y al salir (se guardan las 80 últimas). Se puede añadir una **segunda carpeta** (pendrive, OneDrive…).
- **Autoreparación**: al arrancar comprueba los datos; si estuvieran dañados, recupera solo la última copia buena y avisa.
- **Registro de errores** en `Documentos\TiendaCasera\Registro` para saber qué pasó y arreglarlo.
- **Actualizaciones automáticas** desde GitHub: se descargan en segundo plano y se instalan **al cerrar** el programa, nunca a mitad de una venta.
- Doble toque en *Cobrar* no cobra dos veces; las ventas fallidas no dejan rastro (transacciones).
- Probado con 3.000 ventas seguidas y cierre (pruebas automáticas en `test/`).

## Instalar en el ordenador de la tienda

1. Descarga `TPV-Tienda-Casera-Setup-x.y.z.exe` de **Releases** y ejecútalo (si Windows avisa: *Más información → Ejecutar de todas formas*).
2. **Ajustes**: nombre de la tienda, CIF, dirección; elige la impresora de tickets y pulsa **Probar impresora**. Marca *Abrir al encender el ordenador*.
3. **Productos**: cambia los de ejemplo por los reales (precio del **kilo** en los de peso).
4. Recomendado: en *Copias de seguridad → Elegir carpeta*, un pendrive que se quede puesto o la carpeta de OneDrive.

La impresora térmica (80 o 58 mm) se instala en Windows con su driver normal y se elige por su nombre.

**Cajón portamonedas:** se enchufa a la impresora (clavija RJ11/RJ12 marcada «DK» o «Drawer»), no al ordenador. En **Ajustes → Cajón portamonedas** pulsa **Probar cajón**; si no se abre, cambia a «Segundo conector (pin 5)». El programa manda a la impresora el comando ESC/POS de apertura en modo RAW, así que no hay que activar nada en el driver. Si el cajón falla, la venta se guarda igual y sale un aviso.

## Arreglar fallos y sacar versiones nuevas

1. Cambia el código, sube `version` en `package.json` (p. ej. `1.0.1`) y haz commit.
2. `git tag v1.0.1 && git push --tags`
3. GitHub Actions pasa las pruebas, compila el instalador y lo publica en *Releases*.
   El ordenador de la tienda lo descarga solo y se actualiza la próxima vez que cierren el programa.

Si algo va mal en la tienda: **Ajustes → Abrir registro de errores** y mándame el archivo `registro-AAAA-MM.log`.
Para volver atrás: **Ajustes → Recuperar una copia…** (antes guarda una copia de lo actual).

## Para desarrollar

Requisitos: Node.js 22 o superior.

```bash
npm install        # instala Electron y recompila SQLite para Electron
npm start          # abre el programa
npm test           # pruebas de la lógica (peso, IVA, ventas, facturas, cierres, rendimiento)
npm run dist       # instalador .exe en dist/ (en Windows)
```

```
main.js            proceso principal: ventana, impresión, PDF, copias, registro, autoreparación, actualizaciones
preload.js         puente seguro entre la pantalla y el proceso principal
src/db.js          esquema SQLite, migraciones y productos de ejemplo
src/store.js       lógica de negocio (céntimos y gramos enteros: sin errores de redondeo)
src/receipts.js    ticket, factura A4 e informe de cierre
renderer/          pantalla (HTML + CSS + JS sin frameworks)
test/              pruebas automáticas
```

Para cambiar la base de datos en una versión futura no se toca el esquema: se añade una función a `MIGRATIONS` en `src/db.js`, así los datos de la tienda se conservan.

## Avisos

- **Verifactu**: deja la base técnica (numeración correlativa, huellas encadenadas) pero **no es software certificado** ni envía nada a la AEAT. Confirmad con la gestoría qué necesita la tienda y para cuándo.
- **IVA**: los ejemplos llevan 10 % (comida preparada), 4 % (pan) y 21 % (alcohol). Que la gestoría confirme cada tipo.
- **Báscula**: de momento el peso se teclea. Si la báscula tiene salida USB/serie, se puede conectar en una versión siguiente para que el peso entre solo.
