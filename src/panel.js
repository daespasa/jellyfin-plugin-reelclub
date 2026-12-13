(() => {
    'use strict';
    if (window.reelClubLoaded) return;
    window.reelClubLoaded = true;

    const node = (tag, text, props = {}) =>
        Object.assign(document.createElement(tag), {textContent: text}, props);
    const link = (text, path) => node('a', text, {
        href: 'https://letterboxd.com/' + path, target: '_blank', rel: 'noopener noreferrer'
    });
    const fold = (label, ...children) => {
        const details = node('details');
        details.append(node('summary', label), ...children);
        return details;
    };
    const css = `
        :host {display:block; margin:1.5em 0; color:#f6f7fa; text-align:left; font-size:1rem}
        section {background:#171c24; padding:clamp(14px,3vw,26px); border-radius:16px; max-width:760px;
            line-height:1.5; overflow-wrap:anywhere; --mint:#89efd1; --gold:#ffd278}
        header, .row {display:flex; align-items:center; flex-wrap:wrap; gap:.7em}
        header {justify-content:space-between}
        h2 {margin:0; font-size:1.35em; letter-spacing:-.03em}
        strong {color:var(--gold)}
        small {color:#c1cada; font-size:.9em}
        article, footer {margin-top:1em; padding-top:1em; border-top:1px solid #49505d}
        p {white-space:pre-wrap; margin:.45em 0}
        button, select, input, textarea {font:inherit; border:1px solid #8896a9; border-radius:8px;
            color:inherit; background:#222b37; padding:.55em .85em; min-height:44px; max-width:100%; box-sizing:border-box}
        textarea {display:block; width:100%; margin:.5em 0; resize:vertical}
        input[type=checkbox] {vertical-align:middle; width:20px; margin:0 .4em 0 0; accent-color:var(--mint)}
        button, select, summary, label {cursor:pointer}
        summary {line-height:2.8; color:var(--mint)}
        a {color:var(--mint); text-underline-offset:.2em}
        button.primary {background:var(--mint); border:none; color:#101c20; font-weight:bold}
        :focus-visible {outline:3px solid var(--gold); outline-offset:3px}
        [role=status]:empty {display:none}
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
                const format = value => value ? '★ ' + value/2 : 'Sin nota';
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
            header.append(node('h2','ReelClub'), node('strong', entries.length ?
                '★ ' + average.toFixed(1) + ' / 5 · ' + entries.length + (entries.length === 1 ? ' voto' : ' votos') :
                'Sé el primero en puntuar'));
            const score = node('select');
            score.setAttribute('aria-label','Tu puntuación');
            score.add(new Option('Puntuar…',''));
            for (let i=10; i>0; i--) score.add(new Option('★ ' + i/2 + ' / 5', String(i)));
            score.value = String(mine?.HalfStars ?? '');
            const text = node('textarea', '', {rows:2, maxLength:2000, value:mine?.Text ?? '',
                placeholder:'¿Qué te ha parecido? (opcional)'});
            text.setAttribute('aria-label','Tu reseña');
            const spoiler = node('input', '', {type:'checkbox', checked:!!mine?.Spoiler});
            const label = node('label');
            label.append(spoiler, 'Contiene spoilers');
            const actions = node('div', '', {className:'row'});
            actions.append(score, label, button(mine ? 'Actualizar' : 'Publicar', () => {
                if (!score.value) {
                    status.textContent = 'Elige una puntuación.';
                    score.focus();
                    return;
                }
                return write('PUT', id, {HalfStars:Number(score.value), Text:text.value.trim(), Spoiler:spoiler.checked});
            }, true));
            if (mine) actions.append(button('Eliminar', () => {
                if (confirm('¿Eliminar tu valoración y reseña?')) return write('DELETE', id);
                status.textContent = '';
            }));
            body.replaceChildren(header, node('small','Visible con tu nombre para quienes tengan acceso a esta película.'), text, actions);
            for (const entry of entries) {
                const card = node('article');
                const line = node('div', '', {className:'row'});
                line.append(node('b', entry.Name), node('strong','★ ' + entry.HalfStars/2),
                    node('small',new Date(entry.Updated).toLocaleDateString('es')));
                if (entry.Handle) line.append(link('@' + entry.Handle, entry.Handle + '/'));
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
                Number(score.value) !== (mine?.HalfStars ?? 0) || spoiler.checked !== !!mine?.Spoiler);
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
