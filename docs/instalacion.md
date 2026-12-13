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

## Valoraciones en la cabecera · versión preliminar 2

Descarga el ZIP de la [versión preliminar 2](https://github.com/daespasa/jellyfin-plugin-reelclub/releases/tag/v0.2.0-preview.2) y verifica su suma SHA-256 con el archivo `SHA256SUMS`. El catálogo estable sigue en 0.1. Si ya tienes la primera versión preliminar, detén Jellyfin, guarda una copia de la DLL fuera de la carpeta de plugins y sustitúyela por la del nuevo ZIP. Ambas versiones preliminares muestran `0.2.0.0`. Reinicia Jellyfin y recarga el cliente web.

Pulsa la estrella **Valoraciones** junto a la lupa de la cabecera. Para volver a la pantalla anterior, cierra el panel con la cruz o pulsa Escape. **Todas** muestra las últimas notas y reseñas del servidor y **Las mías** filtra las tuyas. Pulsa una carátula o un título para abrir la ficha y puntuar. Las reseñas con spoilers se mantienen ocultas hasta que pulses **Mostrar spoiler**.

La sección solo solicita datos al abrirse. Carga doce valoraciones por página y comprueba que tanto el autor como el lector tengan acceso a la película. Usa **Ver más** para continuar.

## Privacidad y retirada

Las notas se comparten dentro del servidor. El enlace de perfil es público y no acredita la titularidad. Para desvincularlo, borra el nombre y pulsa **Guardar perfil**. Para retirar una reseña, pulsa **Eliminar** en su ficha.

Para desinstalar, retira primero el montaje o restaura el HTML original. Desinstala el plugin y reinicia. Conserva una copia del archivo `reelclub/reviews.json` del directorio de datos de Jellyfin si quieres recuperar las notas más adelante.

## Conexión individual con Letterboxd en la versión preliminar 0.2

El catálogo estable 0.1 solo ofrece enlace y CSV. La versión preliminar necesita [aprobación de Letterboxd](https://letterboxd.com/api-beta/access/) y las [cuatro variables de servidor](letterboxd.md). Usa HTTPS y el mismo origen registrado para el retorno de OAuth. No compartas contraseñas ni cookies con el servidor.

En una película, abre **Letterboxd**, pulsa **Conectar mi cuenta** y autoriza en el mismo navegador. Vuelve y pulsa **Comprobar conexión**. Comprueba el usuario antes de sincronizar. El nombre del perfil público se gestiona por separado.

Guarda primero tus cambios y pulsa **Comparar notas**. Elige la dirección y confirma. Enviar una nota también marca la película como vista. Al traer una nota se comparte con los usuarios que pueden ver la película. Activa **Incluir la reseña** solo si quieres trasladar también el texto y su aviso de spoilers en esa operación. Una reseña privada puede quedar visible en el destino. Se puede perder el formato. No se sincronizan borrados ni se publica en segundo plano.

Si falla el envío, comprueba los dos sitios antes de repetirlo. La nota puede haberse guardado aunque la reseña haya fallado. **Desconectar** elimina el permiso guardado localmente. Retira también la autorización desde Letterboxd.
