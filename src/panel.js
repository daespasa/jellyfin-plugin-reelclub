(() => {
    'use strict';
    if (window.reelClubLoaded) return;
    window.reelClubLoaded = true;

    const node = (tag, text, props = {}) =>
        Object.assign(document.createElement(tag), {textContent: text}, props);
    const link = (text, path) => node('a', text, {
        href: 'https://letterboxd.com/' + path, target: '_blank', rel: 'noopener noreferrer'
    });
    const stars = halfStars => String(halfStars / 2).replace('.', ',');
    const fold = (label, ...children) => {
        const details = node('details');
        details.append(node('summary', label), ...children);
        return details;
    };
    const css = `
        :host {display:block; margin:1.5em 0; color:#fff; text-align:left; font-size:1rem}
        * {box-sizing:border-box; min-width:0}
        section,.activity {
            --mint:#e7ebef; --gold:#ffcc59; --muted:#bfc3c8; --edge:#ffffff38;
            background:#15171a; border-radius:12px;
            padding:clamp(14px,2vw,26px); max-width:860px; line-height:1.45; overflow-wrap:anywhere;
            container-type:inline-size
        }
        header,.row,.rating,.actions,.stats {display:flex; align-items:center; flex-wrap:wrap; gap:.65em}
        header,.rating {justify-content:space-between}
        header {margin-bottom:1em}
        h2 {margin:0; font-size:1.65em; letter-spacing:-.05em}
        strong {color:var(--gold)}
        small {color:var(--muted); font-size:.88em}
        .avatar,button {background:#232629; border:1px solid var(--edge); border-radius:8px}
        .stats {gap:.6em}
        .stats strong {font-size:1.25em}
        .editor {padding:12px 0 0; border-top:1px solid var(--edge)}
        .dial {display:flex; padding:2px 4px; max-width:100%; margin:0}
        .dial input {appearance:none; width:24px; height:44px; margin:0; cursor:pointer; background:none}
        .dial input::before {content:""; display:block; width:100%; height:100%;
            background:var(--gold); clip-path:polygon(100% 5%,100% 81%,49% 96%,59% 61%,17% 36%,75% 31%)}
        .dial input:nth-child(even) {transform:scaleX(-1)}
        .dial input:checked ~ input::before,.dial.empty input::before {background:#a2abbc}
        .dial:focus-within,:focus-visible {outline:3px solid var(--mint); outline-offset:3px}
        .rating b {font-weight:600}
        button.step {display:none; width:44px; height:44px; padding:0; font-size:1.2em}
        @container (max-width:275px) {
            .rating b {width:100%; text-align:center}
            button.step {display:block}
            .dial {width:100%; justify-content:center}
        }
        .sr {position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%)}
        .rating b span {color:var(--gold); margin-left:.55em}
        article,footer {margin-top:1em; padding-top:1em; border-top:1px solid var(--edge)}
        .avatar {display:grid; place-items:center; width:38px; height:38px; color:var(--mint); font-weight:bold}
        article strong {margin-left:auto}
        article p {margin-left:49px}
        p {white-space:pre-wrap; margin:.45em 0}
        button,input:not([type]),textarea {font:inherit; color:inherit; padding:.55em 1em;
            min-height:44px; max-width:100%; border-color:#99a5bc}
        textarea,input:not([type]) {background:#101112; border:1px solid #8794ab; border-radius:6px}
        textarea {display:block; width:100%; margin:.85em 0; resize:vertical}
        ::placeholder {color:#bac6d8; opacity:1}
        input[type=checkbox] {appearance:none; vertical-align:middle; width:40px; flex:none; height:24px;
            margin:0 .55em 0 0; padding:2px; border:1px solid #aeb8c9; border-radius:20px; cursor:pointer; background:#37393b}
        input[type=checkbox]::before {content:""; display:block; width:18px; height:18px; background:white;
            border-radius:50%}
        input[type=checkbox]:checked {background:var(--mint)}
        input[type=checkbox]:checked::before {transform:translateX(16px); background:#142235}
        @media (prefers-reduced-motion:no-preference) {
            input[type=checkbox]::before {transition:transform .15s ease-out}

        }
        @media (forced-colors:active) {
            input[type=checkbox] {appearance:auto}
            input[type=checkbox]::before {display:none}
        }
        .actions label {margin-right:auto; display:flex; align-items:center; min-height:44px}
        .editor small {display:block; margin-top:.7em}
        button,summary,label {cursor:pointer}
        summary {padding:.65em 0; min-height:44px; color:var(--mint)}
        footer>details>summary {color:white; font-weight:bold}
        a {color:var(--mint); text-underline-offset:.2em}
        button.primary {background:#f0f1f2; border-color:#f0f1f2; color:#131518; font-weight:bold}
        button:hover {border-color:white}
        button:active {opacity:.85}
        [role=status]:empty {display:none}
        @container (max-width:480px) {
            .editor {padding-top:10px}
            .dial input::before {height:min(44px,16cqw); margin:auto}
            .dial input {display:grid; align-items:center}
            .rating {justify-content:center}
            .actions label {width:100%}
            .actions button {flex:auto}
            article p {margin-left:0}
            .stats {font-size:.92em}
        }
        @media (forced-colors:active) {
            .dial input::before {forced-color-adjust:none; background:Highlight}
            .dial input:checked ~ input::before,.dial.empty input::before {background:GrayText}
        }
        :host(.shortcut) {margin:0; flex:0 0 44px; align-self:center; --mint:#e7ebef}
        button.icon {padding:0; width:44px; height:44px; display:grid; place-items:center;
            background:transparent; color:inherit; border:0; border-radius:50%; font-size:26px; line-height:1}
        button.icon:hover {background:#ffffff18}
        button.icon:focus-visible {outline-offset:-3px}
        .activity {position:fixed; inset:58px 16px auto auto; margin:0; color:#f5f5f5;
            width:min(480px,calc(100vw - 32px)); max-width:none; padding:0 18px 16px;
            max-height:calc(100vh - 76px); max-height:calc(100dvh - 76px); overflow:auto;
            border:1px solid var(--edge); overscroll-behavior:contain}
        .activity::backdrop {background:#0007}
        .bar {position:sticky; top:0; z-index:1; background:#15171a; padding-top:6px; border-bottom:1px solid var(--edge)}
        .bar header {margin:0; flex-wrap:nowrap}
        .bar h2 {font-size:1.28em; letter-spacing:normal}
        .bar .row {gap:20px}
        .bar button[aria-pressed] {padding:8px 0; border:0; border-bottom:3px solid transparent;
            color:var(--muted); border-radius:0; background:none}
        .bar button[aria-pressed=true] {border-color:var(--gold); color:white; font-weight:bold}
        .feed article:first-child {border-top:0}
        .feed a, .feed summary {scroll-margin-top:110px}
        @media (max-width:540px) {
            .activity {inset:54px 8px auto; width:calc(100vw - 16px); padding-inline:14px}
        }
        @media (max-height:420px) {
            .activity {top:6px; max-height:calc(100dvh - 12px)}
            .bar {position:static}
        }
        .feed {display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr)); gap:0 32px}
        .feed article {position:relative; padding:16px 0 16px 106px; min-height:167px; margin:0}
        .feed a {color:white; font-size:1.15em; text-decoration:none; display:block}
        .feed a:hover b {text-decoration:underline}
        .feed small {font-weight:400; font-size:.82em}
        .feed .row {gap:4px 10px; margin-top:5px}
        .feed strong {margin:0}
        .stars {display:inline-flex; gap:3px; align-items:center}
        .stars i {display:block; position:relative; width:15px; height:15px; background:#83878b;
            clip-path:polygon(50% 0,65% 32%,100% 37%,74% 63%,80% 100%,50% 82%,20% 100%,26% 63%,0 37%,35% 32%)}
        .stars i.full {background:var(--gold)}
        .stars i.half:before {content:""; position:absolute; inset:0 50% 0 0; background:var(--gold)}
        .feed p {margin:.5em 0; max-width:64ch}
        .poster {position:absolute; left:0; top:16px; width:90px; height:135px; background:#252729;
            border-radius:5px; display:grid; place-items:center; overflow:hidden}
        .poster:before {content:"▶"; color:#94989e}
        .poster img {position:absolute; width:100%; height:100%; object-fit:cover}
        @container (max-width:340px) {
            .feed article {padding-left:80px; min-height:131px}
            .poster {width:66px; height:99px}
        }
    `;

    async function panel(host, api, id) {
        const root = host.attachShadow({mode:'open'});
        const section = node('section');
        section.lang = 'es';
        section.setAttribute('aria-label', 'Valoraciones');
        const status = node('p', 'Cargando valoraciones…', {role:'status'});
        const body = node('div');
        section.append(body, status);
        root.append(node('style', css), section);
        const url = path => api.getUrl('ReelClub/' + path);
        const get = path => api.getJSON(url(path));
        let busy = false;

        function button(label, action, primary = false) {
            return node('button', label, {
                type:'button', className:primary ? 'primary' : '',
                onclick:async () => {
                    if (busy) return;
                    busy = true;
                    status.textContent = 'Un momento…';
                    try {
                        await action();
                    } catch {
                        status.textContent = 'No se pudo completar la operación. Comprueba tu conexión y tus permisos.';
                    } finally {
                        busy = false;
                    }
                }
            });
        }

        async function write(type, path, data) {
            await api.ajax({type, url:url(path), contentType:'application/json', data:JSON.stringify(data)});
            try {
                await refresh();
                status.textContent = 'Cambios guardados.';
            } catch {
                status.textContent = 'Cambios guardados. Recarga la página para verlos.';
            }
        }

        async function download() {
            const rows = await get('export');
            if (!rows.length) {
                status.textContent = 'Aún no tienes valoraciones con identificador TMDB.';
                return;
            }
            const csv = ['tmdbID,Rating', ...rows.map(r => r.Tmdb + ',' + r.Rating)].join('\r\n');
            const href = URL.createObjectURL(new Blob([csv], {type:'text/csv'}));
            node('a', '', {href, download:'valoraciones.csv'}).click();
            setTimeout(() => URL.revokeObjectURL(href), 10000);
            status.textContent = rows.length + ' películas exportadas.';
        }

        // Load private account data only when the viewer expands Letterboxd.
        function connection(tmdb, mine, dirty) {
            const box = node('div');
            const preview = node('div');
            const include = node('input', '', {type:'checkbox'});
            const label = node('label');
            label.append(include, 'Incluir la reseña y su aviso de spoilers esta vez');
            include.onchange = () => preview.replaceChildren();

            async function call(path, data) {
                try {
                    return await api.ajax({type:'POST', url:url(path), contentType:'application/json',
                        data:JSON.stringify(data), dataType:'json'});
                } catch (error) {
                    const reason = error?.clone ? await error.clone().json().catch(() => null) : null;
                    status.textContent = reason?.Error || 'No se confirmó la operación. Compara de nuevo antes de repetirla.';
                    return null;
                }
            }

            async function compare() {
                preview.replaceChildren();
                if (dirty()) {
                    status.textContent = 'Guarda los cambios locales antes de comparar.';
                    return;
                }
                const review = include.checked;
                const result = await call(id + '/sync', {Direction:'compare', IncludeReview:review});
                if (!result || include.checked !== review) return;
                const remote = result.Letterboxd;
                const format = value => value ? '★ ' + stars(value) : 'Sin nota';
                preview.append(node('p', 'Jellyfin · ' + format(result.Local) + '   /   Letterboxd · ' + format(remote.HalfStars)));
                if (review && remote.Text) preview.append(fold('Ver reseña de Letterboxd', node('p', remote.Text)));
                const row = node('div','',{className:'row'});
                const transfer = async direction => {
                    if (dirty() || include.checked !== review) {
                        status.textContent = 'Vuelve a comparar antes de sincronizar.';
                        return;
                    }
                    const message = direction === 'push'
                        ? 'Se sustituirá tu nota en Letterboxd y la película quedará marcada como vista.'
                        : 'Tu nota de Letterboxd se compartirá con tu nombre en este servidor.';
                    if (!confirm(message + (review ? ' También se publicará o sustituirá la reseña en el destino. Se puede perder el formato.' : '') + ' ¿Continuar?')) {
                        status.textContent = 'Sin cambios.';
                        return;
                    }
                    const saved = await call(id + '/sync', {Direction:direction, IncludeReview:review, Version:result.Version});
                    preview.replaceChildren();
                    include.checked = false;
                    if (!saved) return;
                    try {
                        await refresh();
                        status.textContent = 'Sincronización confirmada.';
                    } catch {
                        status.textContent = 'Sincronización confirmada. Recarga para ver los cambios.';
                    }
                };
                if (result.Local && (!review || mine?.Text)) row.append(button('Enviar a Letterboxd', () => transfer('push')));
                if (remote.HalfStars && (!review || remote.Text)) row.append(button('Traer a Jellyfin', () => transfer('pull')));
                preview.append(row);
                status.textContent = row.childElementCount ? '' : 'Falta una nota o reseña de origen.';
            }

            async function load() {
                const state = await get('oauth');
                box.replaceChildren();
                status.textContent = '';
                preview.replaceChildren();
                include.checked = false;
                if (state.Account || state.Stored) {
                    box.append(node('p', state.Account ? 'Conectado como @' + state.Account :
                        'Conexión ilegible. Desconecta y vuelve a vincular la cuenta.'),
                        button('Desconectar', async () => {
                            await api.ajax({type:'DELETE', url:url('oauth')});
                            await load();
                            status.textContent = 'Conexión local eliminada. Puedes retirar el permiso en Letterboxd.';
                        }));
                }
                if (!state.Configured) {
                    box.append(node('p','Sincronización no disponible. Falta configurar una aplicación aprobada por Letterboxd.'));
                } else if (state.Origin !== location.origin) {
                    box.append(node('p','Para vincular tu cuenta, abre Jellyfin en ' + state.Origin + ' desde el mismo navegador.'));
                } else if (!state.Account) {
                    box.append(button('Conectar mi cuenta', async () => {
                        const result = await call('oauth/start', {});
                        if (!result) return;
                        const target = new URL(result.Url);
                        if (target.origin !== 'https://api.letterboxd.com' || target.pathname !== '/api/v0/auth/authorize')
                            throw new Error('Invalid authorization destination');
                        box.replaceChildren(node('a','Autorizar en Letterboxd ↗',{href:target.href,target:'_blank',rel:'noopener noreferrer'}),
                            node('p','Usa este mismo navegador. El enlace caduca en cinco minutos.'),
                            button('Comprobar conexión', load));
                        status.textContent = '';
                    }));
                } else if (tmdb) {
                    box.append(node('p','Compara tus notas de esta película y elige cuál conservar.'),
                        label, node('br'), button('Comparar notas', compare, true), preview);
                } else {
                    box.append(node('p','Falta el identificador TMDB de esta película.'));
                }
            }
            box.append(button('Comprobar conexión', load));
            return {box, load};
        }

        async function refresh() {
            const {Entries: entries, Profile, Tmdb} = await get(id);
            const mine = entries.find(e => e.Mine);
            const header = node('header');
            const average = entries.reduce((sum,e) => sum + e.HalfStars, 0) / (entries.length * 2);
            const stats = node('div', '', {className:'stats'});
            if (entries.length) {
                stats.append(node('strong', '★ ' + average.toFixed(1).replace('.', ',')),
                    node('small', entries.length + (entries.length === 1 ? ' voto' : ' votos')));
            } else stats.append(node('small', 'Sé el primero en puntuar'));
            header.append(node('h2','Valoraciones'), stats);

            const rating = node('div', '', {className:'rating'});
            const dial = node('div', '', {className:'dial', role:'radiogroup'});
            dial.setAttribute('aria-label','Tu puntuación');
            const title = node('b','Tu puntuación');
            const announcement = node('span', '', {className:'sr'});
            announcement.setAttribute('aria-live','polite');
            const output = node('span');
            title.append(output);
            let score = mine?.HalfStars ?? 0;
            const display = () => {
                dial.classList.toggle('empty', !score);
                output.textContent = score ? stars(score) + ' / 5' : '';
            };
            for (let i=1; i<=10; i++) {
                const radio = node('input', '', {type:'radio', name:'rating', checked:score === i});
                radio.setAttribute('aria-label', stars(i) + ' de 5');
                radio.onchange = () => {
                    announcement.textContent = '';
                    if (status.textContent === 'Elige una puntuación.') status.textContent = '';
                    score = i;
                    display();
                };
                dial.append(radio);
            }
            display();
            const step = delta => {
                const control = node('button', delta < 0 ? '−' : '+', {type:'button', className:'step'});
                control.setAttribute('aria-label', delta < 0 ? 'Restar media estrella' : 'Sumar media estrella');
                control.onclick = () => {
                    if (!score && delta < 0) return;
                    const next = Math.min(10, Math.max(1, score + delta));
                    dial.children[next - 1].click();
                    announcement.textContent = stars(next) + ' de 5';
                };
                return control;
            };
            rating.append(title, dial, step(-1), step(1), announcement);
            const text = node('textarea', '', {rows:2, maxLength:2000, value:mine?.Text ?? '',
                placeholder:'¿Qué te ha parecido? (opcional)'});
            text.setAttribute('aria-label','Tu reseña');
            const spoiler = node('input', '', {type:'checkbox', checked:!!mine?.Spoiler});
            const label = node('label');
            label.append(spoiler, 'Contiene spoilers');
            const actions = node('div', '', {className:'actions'});
            actions.append(label, button(mine ? 'Actualizar' : 'Publicar', () => {
                if (!score) {
                    status.textContent = 'Elige una puntuación.';
                    dial.firstElementChild.focus();
                    return;
                }
                return write('PUT', id, {HalfStars:score, Text:text.value.trim(), Spoiler:spoiler.checked});
            }, true));
            if (mine) actions.append(button('Eliminar', () => {
                if (confirm('¿Eliminar tu valoración y reseña?')) return write('DELETE', id);
                status.textContent = '';
            }));
            const editor = node('div', '', {className:'editor'});
            editor.append(rating, text, actions, node('small','Quienes tengan acceso a la película verán tu nombre y tu valoración.'));
            body.replaceChildren(header, editor);
            for (const entry of entries) {
                const card = node('article');
                const line = node('div', '', {className:'row'});
                const avatar = node('span', Array.from(entry.Name)[0]?.toUpperCase(), {className:'avatar'});
                avatar.setAttribute('aria-hidden','true');
                line.append(avatar, node('b', entry.Name),
                    node('small',new Date(entry.Updated).toLocaleDateString('es')));
                if (entry.Handle) line.append(link('@' + entry.Handle, entry.Handle + '/'));
                line.append(node('strong','★ ' + stars(entry.HalfStars)));
                card.append(line);
                const review = node('p', entry.Text);
                if (entry.Text) card.append(entry.Spoiler ? fold('Mostrar spoiler', review) : review);
                body.append(card);
            }
            const handle = node('input','',{value:Profile ?? '', maxLength:40, placeholder:'Usuario de Letterboxd'});
            handle.setAttribute('aria-label','Usuario de Letterboxd');
            const profile = node('div','',{className:'row'});
            profile.append(handle, button('Guardar perfil', () => write('PUT','profile',{Handle:handle.value.trim()})));
            const footer = node('footer');
            const links = node('div','',{className:'row'});
            links.append(button('Descargar mis notas',download), link('Importar CSV ↗','import/'));
            if (Tmdb) links.append(link('Ver película ↗','tmdb/' + Tmdb + '/'));
            const account = connection(Tmdb, mine, () => text.value !== (mine?.Text ?? '') ||
                score !== (mine?.HalfStars ?? 0) || spoiler.checked !== !!mine?.Spoiler);
            const details = fold('Letterboxd', account.box,
                fold('Perfil público y CSV', node('p','El enlace público es independiente de tu cuenta conectada. Déjalo vacío para quitarlo.'),
                    profile, node('p','El CSV contiene tus notas con ID de TMDB. No incluye reseñas.'), links));
            details.addEventListener('toggle', () => {
                if (details.open) account.load().catch(() => {
                    status.textContent = 'No se pudo consultar la conexión de Letterboxd.';
                });
            });
            footer.append(details);
            body.append(footer);
            status.textContent = '';
        }

        try {
            await refresh();
        } catch {
            status.textContent = 'No se pudieron cargar las valoraciones. Comprueba tus permisos.';
            body.append(button('Reintentar', refresh));
        }
    }

    let shortcut;
    function mountHeader(api, user) {
        // Jellyfin keeps the classic header in the DOM while the React toolbar is active.
        const target = user && [...document.querySelectorAll(
            '.MuiIconButton-root[href="#/search"], .skinHeader .headerRight .headerSearchButton'
        )].find(element => element.offsetWidth);
        if (shortcut && shortcut.user === user && shortcut.target === target && shortcut.host.isConnected) return;
        shortcut?.host.remove();
        shortcut = null;
        if (!target) return;

        const host = node('div', '', {lang:'es', className:'shortcut'});
        const root = host.attachShadow({mode:'open'});
        const trigger = node('button','',{type:'button',className:'icon',title:'Valoraciones'});
        const icon = document.createElementNS('http://www.w3.org/2000/svg','svg');
        icon.setAttribute('viewBox','0 0 24 24');
        icon.setAttribute('width','24');
        icon.setAttribute('height','24');
        icon.setAttribute('aria-hidden','true');
        const star = document.createElementNS(icon.namespaceURI,'path');
        star.setAttribute('d','M12 2.5 15 9l7 .8-5.2 4.9 1.4 7L12 18l-6.2 3.7 1.4-7L2 9.8 9 9Z');
        star.setAttribute('stroke','currentColor');
        star.setAttribute('stroke-width','1.8');
        star.setAttribute('stroke-linejoin','round');
        star.setAttribute('fill','none');
        icon.append(star);
        trigger.append(icon);
        trigger.setAttribute('aria-label','Valoraciones');
        trigger.setAttribute('aria-haspopup','dialog');
        const dialog = node('dialog','',{className:'activity'});
        dialog.setAttribute('aria-labelledby','activity-title');
        const bar = node('div','',{className:'bar'});
        const heading = node('header');
        const close = node('button','×',{type:'button',className:'icon'});
        close.setAttribute('aria-label','Cerrar valoraciones');
        heading.append(node('h2','Valoraciones',{id:'activity-title'}),close);
        const filters = node('div', '', {className:'row'});
        const list = node('div', '', {className:'feed'});
        const status = node('p', '', {role:'status'});
        const more = node('button','Ver más',{type:'button',hidden:true});
        bar.append(heading,filters);
        dialog.append(bar,list,status,more);
        root.append(node('style', css),trigger,dialog);
        target.before(host);
        shortcut = {host,target,user,dialog};
        let mine = false;
        let version = 0;
        let before;
        function card(entry) {
            const article = node('article');
            const movie = node('a','',{href:'#/details?id=' + entry.Movie + '&serverId=' +
                encodeURIComponent(api.serverId())});
            movie.onclick = event => {
                if (!event.ctrlKey && !event.metaKey && !event.shiftKey) dialog.close();
            };
            const poster = node('span','',{className:'poster'});
            poster.setAttribute('aria-hidden','true');
            if (entry.Poster) {
                const img = node('img','',{alt:'', loading:'lazy', decoding:'async',
                    src:api.getUrl('Items/' + entry.Movie + '/Images/Primary', {maxWidth:180})});
                img.onerror = () => img.remove();
                poster.append(img);
            }
            const title = node('b', entry.Title);
            if (entry.Year) title.append(node('small',' ' + entry.Year));
            movie.append(poster, title);
            const byline = node('div','',{className:'row'});
            const scale = node('span','',{className:'stars'});
            scale.setAttribute('aria-hidden','true');
            for (let i=2; i<=10; i+=2) {
                scale.append(node('i','',{className:entry.HalfStars >= i ? 'full' :
                    entry.HalfStars === i - 1 ? 'half' : ''}));
            }
            byline.append(node('b',entry.Name), scale, node('strong',stars(entry.HalfStars) + ' / 5'),
                node('small',new Date(entry.Updated).toLocaleDateString('es')));
            article.append(movie, byline);
            if (entry.Text) {
                const text = node('p',entry.Text);
                article.append(entry.Spoiler ? fold('Mostrar spoiler',text) : text);
            }
            return article;
        }

        async function load(reset) {
            const request = ++version;
            if (reset) {
                dialog.scrollTop = 0;
                list.replaceChildren();
                before = null;
            }
            more.hidden = true;
            status.textContent = 'Cargando valoraciones…';
            const current = () => host.isConnected && dialog.open && request === version &&
                api.getCurrentUserId() === user;
            try {
                const result = await api.getJSON(api.getUrl('ReelClub/activity',
                    {mine:String(mine), ...(before ? {before} : {})}));
                if (!current()) return;
                list.append(...result.Entries.map(card));
                status.textContent = list.childElementCount ? '' : mine ?
                    'Todavía no has puntuado ninguna película.' : 'Todavía no hay valoraciones. Puntúa una película desde su ficha.';
                more.textContent = 'Ver más';
                before = result.Next;
                more.hidden = !before;
            } catch {
                if (!current()) return;
                status.textContent = 'No se pudieron cargar las valoraciones.';
                more.textContent = 'Reintentar';
                more.hidden = false;
            }
        }
        more.onclick = () => load(false);
        for (const [index, label] of ['Todas','Las mías'].entries()) {
            const button = node('button',label,{type:'button'});
            button.setAttribute('aria-pressed',String(index === 0));
            button.onclick = () => {
                if (mine === Boolean(index)) return;
                mine = Boolean(index);
                for (const tab of filters.children) tab.setAttribute('aria-pressed',String(tab === button));
                load(true);
            };
            filters.append(button);
        }
        trigger.onclick = () => {
            if (api.getCurrentUserId() !== user) return;
            dialog.showModal();
            load(true);
        };
        close.onclick = () => dialog.close();
        let pressedOutside = false;
        const outside = event => {
            if (event.target !== dialog) return false;
            const rect = dialog.getBoundingClientRect();
            return event.clientX < rect.left || event.clientX > rect.right ||
                event.clientY < rect.top || event.clientY > rect.bottom;
        };
        dialog.onpointerdown = event => { pressedOutside = outside(event); };
        dialog.onclick = event => {
            if (pressedOutside && outside(event)) dialog.close();
            pressedOutside = false;
        };
        dialog.onclose = () => {
            if (dialog.open) return;
            version++;
            list.replaceChildren();
            status.textContent = '';
        };
    }

    let current;
    // Jellyfin caches detail pages and reuses them across route changes.
    function mount() {
        const api = window.ApiClient;
        const id = location.hash.match(/^#\/details\?.*?\bid=([a-f0-9]{32})\b/i)?.[1];
        const user = api?.getCurrentUserId?.();
        mountHeader(api, user);
        const target = document.querySelector('.itemDetailPage:not(.hide) .detailSectionContent');
        if (current && current.target === target && current.id === id && current.user === user && current.host.isConnected) return;
        current?.host.remove();
        current = null;
        if (!id || !target || !user) return;
        const host = node('div', '', {id:'reelclub'});
        target.after(host);
        current = {id, user, host, target};
        api.getItem(user, id).then(item => {
            if (host.isConnected && item.Type === 'Movie') return panel(host, api, id);
        }).catch(() => { host.textContent = 'Película no disponible.'; });
    }
    window.addEventListener('hashchange', () => {
        shortcut?.dialog.close();
        mount();
    });
    setInterval(mount, 800);
})();
