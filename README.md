# La aventura de María


Prototipo gratuito con una pantalla para elegir entre Matemáticas, Lengua, Ciencias Naturales, Ciencias Sociales e Inglés. Las actividades disponibles actualmente son de Matemáticas: multiplicaciones, divisiones, series numéricas y ocho tipos de ejercicio de cuaderno (factor que falta, sumas repetidas, completa la tabla, qué número falta, cadenas de operaciones, operaciones combinadas, por 10 y por 100, y números grandes). Es una aplicación web instalable (PWA), no un APK. No tiene anuncios, cuentas, compras ni servicios de pago.

Las otras materias aparecen como próximas; la pantalla y la navegación ya están preparadas para añadir sus actividades más adelante.

## Probar en este ordenador

Necesitas Node.js. Abre una terminal en esta carpeta y ejecuta:

```powershell
node server.js
```

Abre <http://localhost:3000>. Para detener el servidor, pulsa `Ctrl+C` en la terminal.

## Instalar en Android gratis

Para instalarla en un teléfono o tablet, primero hay que publicar estos archivos en un alojamiento estático con HTTPS, por ejemplo [GitHub Pages](https://docs.github.com/es/pages/getting-started-with-github-pages/creating-a-github-pages-site). GitHub Pages puede usarse gratuitamente con un repositorio público: comprueba las condiciones actuales del proveedor antes de publicar y no subas información privada. Publica el contenido de esta carpeta en la raíz del sitio o en una subcarpeta y abre la dirección HTTPS en Chrome en Android. En el menú del navegador, selecciona **Instalar aplicación** o **Añadir a pantalla de inicio**; el texto puede variar según la versión.

La primera visita requiere conexión. Espera a que termine el aviso de preparación antes de desconectarte; después, la aplicación instalada y los ejercicios deberían funcionar sin internet. `localhost` solo funciona en el propio ordenador: no es una dirección para instalar la app desde otro dispositivo. Para actualizar la app publicada, cambia el nombre de la constante `CACHE` en `service-worker.js` y vuelve a publicar todos los archivos. Cierra y vuelve a abrir la aplicación para activar la actualización; puede ser necesario volver a abrirla una vez más para ver el contenido actualizado.

## Progreso y privacidad

Cada aventura tiene 10 retos y permite reintentar sin límite. La división siempre es exacta. La tabla elegida es el factor en multiplicaciones y el divisor en divisiones; se usan factores del 1 al 10. La tabla elegida también se aplica a «Factor que falta» y «Sumas repetidas».

Al terminar una aventura o un examen, Pipa, una capibara sonriente, aparece en una fiesta interactiva. Al tocarla baila y emite una risa sintética; el globo suena como un silbido juguetón, la estrella como campanillas y la fiesta como una pequeña fanfarria. Los sonidos dependen de que el dispositivo tenga el audio activado; la fiesta no cambia la nota ni los MaryPoints. La animación se desactiva si el dispositivo solicita reducir el movimiento.

La carpeta local `ejercicios/` (fotos y PDF de referencia por materia) está en `.gitignore` y no se publica.

Lengua se organiza por unidades del libro, cada una con tres apartados: **Teoría**, con fichas y un ejercicio de definiciones; **Ejercicios**, para practicar los temas de la unidad; y **Examen**, con 10 preguntas y nota sobre 10. En las definiciones se lee una explicación y se elige el concepto, sin repetir preguntas durante el reto; estas preguntas también aparecen en el examen. La ortografía z/c/qu y g/gu/gü se escribe; el resto se responde eligiendo entre botones. Los ejercicios son originales: se inspiran en los temas del libro, no copian sus textos.

Las series muestran cinco números entre 0 y 100, con un hueco en una posición variable. Son ascendentes o descendentes, con un salto constante del 1 al 10. La selección de tabla no afecta a las series ni las incluye en «Un poco de todo».

Las actividades se inspiran en el enfoque concreto-pictórico-abstracto del método Singapur: las operaciones se acompañan de círculos, cuadrados o triángulos organizados en grupos iguales y de un modelo de barras. En Matemáticas, la respuesta aparece antes de estos apoyos visuales. En las divisiones, las figuras ya aparecen repartidas para poder contarlas. Las series muestran los números en casillas para ayudar a observar sus relaciones. Para reforzar la fase concreta, se pueden usar objetos reales, como fichas o legumbres, junto con la pantalla. Es una primera aproximación visual, no un currículo completo del método.

Las tarjetas muestran las veces que se ha completado cada actividad de 10 preguntas y cada examen, junto con sus MaryPoints acumulados. Una actividad completada suma hasta 10 MaryPoints, o hasta 20 si es de definiciones. Por cada respuesta fallida se resta 1 punto de la recompensa de la actividad, o 2 en definiciones, con un mínimo de 0; abandonar antes de terminar no modifica los puntos. Un examen de 10 preguntas solo cuenta como completado si la nota es mayor que 6; entonces suma la nota multiplicada por 10 MaryPoints, sin aplicar esas penalizaciones. El total aparece en la cabecera y cada materia muestra sus propios puntos. Los puntos conseguidos antes de incorporar el contador por aventura se conservan en el total y en su materia si ya estaban asignados, pero no se pueden repartir retroactivamente por aventura. El progreso y los recuentos anteriores se conservan. La pantalla **Para adultos** muestra también los recuentos por actividad, además de retos resueltos, aciertos al primer intento y el total previo de aventuras completas. Los retos resueltos se guardan aunque se salga antes de terminar la aventura. La operación para acceder es solo una barrera sencilla, no seguridad parental ni una contraseña.

El progreso se guarda localmente en el navegador o aplicación de cada dispositivo: no se sincroniza ni se envía a ningún servidor. Si borras los datos del navegador o desinstalas la aplicación, puedes perderlo. La pantalla para adultos permite borrarlo con confirmación. Si el almacenamiento no está disponible, aparece un aviso y se puede seguir jugando, pero el progreso puede perderse.

## Pruebas

Con Node.js 18 o posterior, ejecuta `node --test`. No se necesita instalar paquetes.
