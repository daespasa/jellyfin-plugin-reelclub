# Instalación en Jellyfin Web

Usa Jellyfin 12.4 con el cliente web clásico. Haz copia de la configuración y del archivo de entrada web antes de empezar. En otra versión, prueba primero en una instancia aislada.

1. Abre el panel de administración, entra en Plugins y añade un repositorio llamado ReelClub con la dirección siguiente.

   ```text
   https://raw.githubusercontent.com/daespasa/jellyfin-plugin-reelclub/main/manifest.json
   ```

2. Instala ReelClub desde el catálogo y reinicia Jellyfin. Como alternativa manual, detén el servidor y extrae el ZIP de la versión en una carpeta escribible `plugins/ReelClub/`. Arranca el servidor y comprueba que aparezca ReelClub en la lista de plugins.
3. En la imagen oficial de Docker, copia el archivo de entrada desde el contenedor. Sustituye JELLYFIN por el nombre del contenedor. Usa un directorio de trabajo vacío.

   ```sh
   docker cp JELLYFIN:/jellyfin/jellyfin-web/index.html ./index.original.html
   sed 's|</body>|<script src="../ReelClub/panel.js"></script></body>|' index.original.html > index.reelclub.html
   grep -o 'ReelClub/panel.js' index.reelclub.html
   ```

4. Comprueba que el resultado anterior aparece una vez. Añade el siguiente montaje a los volúmenes del servicio en Compose, conservando los existentes. La ruta relativa parte del directorio del archivo Compose.

   ```yaml
   - ./index.reelclub.html:/jellyfin/jellyfin-web/index.html:ro
   ```

5. Recrea solo el servicio Jellyfin. Recarga el navegador sin caché y abre una película con una cuenta normal. Publica una nota y comprueba su visibilidad desde otra cuenta con acceso a la misma biblioteca.

En instalaciones sin Docker, inserta la misma etiqueta antes de `</body>` en el archivo servido por Jellyfin Web. Después de cada actualización del cliente, parte del archivo original de la versión nueva, sin el montaje anterior.

## Privacidad y retirada

Las notas se comparten dentro del servidor. El enlace de perfil es público y no acredita la titularidad. Para desvincularlo, borra el nombre y pulsa **Guardar perfil**. Para retirar una reseña, pulsa **Eliminar** en su ficha.

Para desinstalar, retira primero el montaje o restaura el HTML original. Desinstala el plugin y reinicia. Conserva una copia del archivo `reelclub/reviews.json` del directorio de datos de Jellyfin si quieres recuperar las notas más adelante.
