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
            footer.append(fold('Letterboxd', node('p','Perfil público sin verificar. Déjalo vacío para desvincularlo.'),
                profile, node('p','Exporta tus notas con ID de TMDB. Las reseñas se quedan aquí.'), links));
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
