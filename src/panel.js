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
        section {
            --mint:#acffed; --gold:#ffe09a; --muted:#d0dbe7; --edge:#ffffff38;
            --shine:inset 0 1px 1px #ffffff57, inset 0 -1px 2px #ffffff1a, 0 5px 14px #0002;
            background:linear-gradient(128deg,#ffffff12,transparent 28%),radial-gradient(ellipse 75% 290px at 5% -5%,#178f8875,transparent),
                radial-gradient(ellipse 60% 330px at 100% 0%,#8067e779,transparent),#10131df2;
            border:1px solid var(--edge); box-shadow:var(--shine); border-radius:28px;
            padding:clamp(14px,2vw,26px); max-width:860px; line-height:1.45; overflow-wrap:anywhere;
            container-type:inline-size
        }
        header,.row,.rating,.actions,.stats {display:flex; align-items:center; flex-wrap:wrap; gap:.65em}
        header,.rating {justify-content:space-between}
        header {margin-bottom:1em}
        h2 {margin:0; font-size:1.65em; letter-spacing:-.05em}
        strong {color:var(--gold)}
        small {color:var(--muted); font-size:.88em}
        .stats,.avatar,button,.dial {background:linear-gradient(158deg,#ffffff31,#ffffff09 46%,#ffffff18);
            border:1px solid var(--edge); box-shadow:var(--shine); border-radius:99px}
        .stats {padding:.25em .9em; gap:.55em}
        .stats strong {font-size:1.25em}
        .editor {padding:16px; border-radius:20px; background:#0b0e1e66; border:1px solid var(--edge)}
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
        article:nth-child(even) .avatar {color:#eddcff; background:#8067e738}
        article strong {margin-left:auto}
        article p {margin-left:49px}
        p {white-space:pre-wrap; margin:.45em 0}
        button,input:not([type]),textarea {font:inherit; color:inherit; padding:.55em 1em;
            min-height:44px; max-width:100%; border-color:#99a5bc}
        textarea,input:not([type]) {background:#080b1678; border:1px solid #8794ab; border-radius:15px}
        textarea {display:block; width:100%; margin:.85em 0; resize:vertical}
        ::placeholder {color:#bac6d8; opacity:1}
        input[type=checkbox] {appearance:none; vertical-align:middle; width:40px; flex:none; height:24px;
            margin:0 .55em 0 0; padding:2px; border:1px solid #aeb8c9; border-radius:20px; cursor:pointer; background:#374052}
        input[type=checkbox]::before {content:""; display:block; width:18px; height:18px; background:white;
            box-shadow:0 1px 5px #0006; border-radius:50%}
        input[type=checkbox]:checked {background:var(--mint)}
        input[type=checkbox]:checked::before {transform:translateX(16px); background:#142235}
        @media (prefers-reduced-motion:no-preference) {
            input[type=checkbox]::before {transition:transform .15s ease-out}
            button {transition:box-shadow .15s}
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
        footer>details>summary:after {content:""; display:inline-block; width:12px; height:12px; border-radius:50%;
            background:#71e4a4; box-shadow:-10px 0 #ff984d,10px 0 #74bfff; margin-left:20px}
        a {color:var(--mint); text-underline-offset:.2em}
        button.primary {background:linear-gradient(155deg,#edfffb,#87e6db); border-color:white; color:#101c20; font-weight:bold}
        button:hover {border-color:white; box-shadow:var(--shine),0 0 0 2px #ffffff38}
        button:active {box-shadow:inset 0 2px 6px #0005}
        [role=status]:empty {display:none}
        @container (max-width:480px) {
            .editor {padding:10px}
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
    `;

    async function panel(host, api, id) {
        const root = host.attachShadow({mode:'open'});
        const section = node('section');
        section.lang = 'es';
        section.setAttribute('aria-label', 'ReelClub');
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
            node('a', '', {href, download:'reelclub.csv'}).click();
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
            header.append(node('h2','ReelClub'), stats);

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

    let current;
    // Jellyfin caches detail pages and reuses them across route changes.
    function mount() {
        const api = window.ApiClient;
        const id = location.hash.match(/^#\/details\?.*?\bid=([a-f0-9]{32})\b/i)?.[1];
        const user = api?.getCurrentUserId?.();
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
        }).catch(() => { host.textContent = 'ReelClub · Película no disponible.'; });
    }
    window.addEventListener('hashchange', mount);
    setInterval(mount, 800);
})();
