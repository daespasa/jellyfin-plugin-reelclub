import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright';

assert.match(process.argv[2], /^\d{1,5}$/);
const url = 'http://127.0.0.1:' + process.argv[2] + '/';
const password = 'Disposable-Fixture-123!';
async function request(path, session = '', method = 'GET', body, expected) {
    const response = await fetch(url + path, {
        method,
        headers: {
            'Content-Type': 'application/json',
            Authorization: 'MediaBrowser Client="ReelTest", Device="Browser", DeviceId="reeltest", Version="1"' +
                (session ? ', Token="' + session + '"' : '')
        },
        body: JSON.stringify(body)
    });
    if (expected) return assert.equal(response.status, expected, path);
    assert.ok(response.ok, path + ' returned ' + response.status);
    if (response.status !== 204) return response.json();
}
const login = async Username => (await request('Users/AuthenticateByName', '', 'POST', {Username, Pw:password})).AccessToken;
const info = await request('System/Info/Public');
if (!info.StartupWizardCompleted) {
    await request('Startup/User');
    await request('Startup/User', '', 'POST', {Name:'Ada', Password:password});
    await request('Startup/Complete', '', 'POST');
    const admin = await login('Ada');
    await request('Users/New', admin, 'POST', {Name:'Leo', Password:password});
    await request('Library/VirtualFolders?name=Films&collectionType=movies&paths=/movies&refreshLibrary=true', admin, 'POST', {
        LibraryOptions:{EnableRealtimeMonitor:false,TypeOptions:[{Type:'Movie',MetadataFetchers:[],ImageFetchers:[]}]}
    });
}
const ada = await login('Ada');
const leo = await login('Leo');
let movie, fixtures;
for (let i=0; i<45 && !movie; i++) {
    await delay(1000);
    const movies = (await request('Items?Recursive=true&IncludeItemTypes=Movie', ada)).Items;
    fixtures = movies.filter(m=>m.Name.startsWith('Fixture '));
    if (fixtures.length === 12) movie = movies.find(m=>m.Name === 'Orbit');
}
assert.ok(movie, 'Movie scan timed out');
const path = 'ReelClub/' + movie.Id;
const feed = 'ReelClub/activity';
await request(feed, '', 'GET', undefined, 401);
await request(feed + '?before=invalid', ada, 'GET', undefined, 400);
await request('ReelClub/oauth', '', 'GET', undefined, 401);
await request('ReelClub/oauth/start', ada, 'POST', {}, 400);
await request('ReelClub/oauth/callback?state=fake&code=fake', '', 'GET', undefined, 400);
await request(path + '/sync', leo, 'POST', {Direction:'compare'}, 400);
await request(path, '', 'GET', undefined, 401);
await request(path, ada, 'DELETE');
await request(path, leo, 'DELETE');
await request(path, ada, 'PUT', {HalfStars:11, Text:''}, 400);
await request('ReelClub/profile', ada, 'PUT', {Handle:'../bad'}, 400);
await request('ReelClub/profile', ada, 'PUT', {Handle:'ada_film'});
const draft = {HalfStars:7, Text:'<img src=x> Orbit', Spoiler:true};
await request(path, ada, 'PUT', draft);
await request(path, ada, 'PUT', {...draft, HalfStars:9});
await request(path, leo, 'PUT', draft);
assert.equal((await request(path, ada)).Entries.length, 2);
await request(path, leo, 'DELETE');
await request(path, leo, 'PUT', {HalfStars:4});
assert.equal((await request(path, ada)).Entries.length, 2);
assert.equal((await request(feed, leo)).Entries.length,2);
assert.equal((await request(feed + '?mine=true', leo)).Entries[0].Name,'Leo');
assert.ok(!(await request(feed, ada)).Next);
const account = await request("Users/Me", leo);
const policy = "Users/" + account.Id + "/Policy";
await request(policy, ada, "POST", {...account.Policy, EnableAllFolders:false, EnabledFolders:[]});
assert.deepEqual((await request(feed, leo)).Entries,[]);
assert.deepEqual((await request(feed, ada)).Entries.map(e=>e.Name),['Ada']);
await request(path, leo, "GET", undefined, 404);
await request(path, leo, "PUT", draft, 404);
await request(path + "/sync", leo, "POST", {Direction:"compare"}, 404);
assert.equal((await request(path, ada)).Entries.length, 1);
await request(path, leo, 'DELETE');
await request(policy, ada, "POST", account.Policy);
const result = await request(path, leo);
assert.equal(result.Entries.length, 1);
assert.equal(result.Entries[0].Mine, false);
assert.equal(result.Entries[0].HalfStars, 9);
assert.equal(result.Entries[0].Handle, 'ada_film');
assert.deepEqual(await request('ReelClub/export', leo), []);
assert.deepEqual(await request('ReelClub/export', ada), [{Tmdb:12345, Rating:4.5}]);
console.log('PASS API permissions, validation, upsert, deletion and private export');

for (const fixture of fixtures) await request('ReelClub/' + fixture.Id, ada, 'PUT', {HalfStars:8});
const firstPage = await request(feed, leo);
assert.equal(firstPage.Entries.length,12);
assert.match(firstPage.Next,/^[0-9A-F]{80}$/);
await request('ReelClub/' + fixtures[0].Id, ada, 'DELETE');
const secondPage = await request(feed + '?before=' + firstPage.Next, leo);
assert.deepEqual(secondPage.Entries.map(e=>e.Movie),[movie.Id]);
assert.ok(!secondPage.Next);
await request('ReelClub/' + fixtures[0].Id, ada, 'PUT', {HalfStars:7});
const browser = await chromium.launch();
try {
    const page = await browser.newPage({locale:'es-ES'});
    page.setDefaultTimeout(9000);
    page.on('pageerror', e => console.error(e.message.slice(0,100)));
    page.on('response', r => { if (r.status()>=400) console.warn(r.status(),new URL(r.url()).pathname); });
    let feedRequests = 0;
    page.on('request', r => { if (new URL(r.url()).pathname === '/' + feed) feedRequests++; });
    await page.goto(url + 'web/');
    await page.locator('#txtManualName').fill('Leo');
    await page.locator('#txtManualPassword').fill(password);
    await page.locator('#txtManualPassword').press('Enter');
    await page.waitForURL(/#\/home/);
    const trigger = page.getByRole('button',{name:'Valoraciones',exact:true});
    const hub = page.getByRole('dialog',{name:'Valoraciones'});
    await trigger.waitFor();
    assert.equal(await page.locator('.homeSectionsContainer .activity').count(),0);
    for (const width of [1440,1024,360]) {
        await page.setViewportSize({width,height:800});
        const header = page.locator('.MuiAppBar-root:visible, .skinHeader:visible').first();
        await header.screenshot({path:'dist/header-'+width+'.png'});
        const star = await trigger.boundingBox();
        const search = await page.locator('.MuiIconButton-root[href="#/search"]:visible, .headerSearchButton:visible').first().boundingBox();
        assert.ok(star.width >= 44 && star.height >= 44 && star.x >= 0);
        assert.ok(star.x + star.width <= search.x + 1 && search.x + search.width <= width);
    }
    assert.equal(feedRequests,0);
    await trigger.focus();
    await page.keyboard.press('Enter');
    await hub.getByRole('button',{name:'Ver más'}).click();
    await hub.getByRole('link',{name:/Orbit/}).waitFor();
    assert.equal(await hub.getByText('<img src=x> Orbit').isVisible(), false);
    await hub.getByRole('button',{name:'Las mías'}).click();
    await hub.getByText(/Todavía no has puntuado/).waitFor();
    await hub.getByRole('button',{name:'Todas', exact:true}).click();
    await page.route('**/ReelClub/activity?*before=*', r=>r.fulfill({status:503}), {times:1});
    await hub.getByRole('button',{name:'Ver más'}).click();
    await hub.getByRole('button',{name:'Reintentar'}).click();
    await hub.getByRole('link',{name:/Orbit/}).waitFor();
    assert.equal(await hub.locator('article').count(),13);
    for (const fixture of fixtures) await request('ReelClub/' + fixture.Id, ada, 'DELETE');
    await page.keyboard.press('Escape');
    await hub.waitFor({state:'hidden'});
    assert.ok(await trigger.evaluate(n=>n.matches(':focus')));
    await trigger.click();
    await hub.getByText('Ada').waitFor();
    await hub.locator('img').evaluate(img=>img.decode());
    assert.equal(await hub.locator('img').count(),1);
    assert.equal(await hub.locator('.stars .half').count(),1);
    for (const width of [1440,1024,360]) {
        await page.setViewportSize({width,height:800});
        await hub.screenshot({path:'dist/home-'+width+'.png'});
        assert.ok(await hub.evaluate(n=>n.scrollWidth<=n.clientWidth));
    }
    await hub.getByRole('link',{name:/Orbit/}).click();
    await page.waitForURL(/#\/details/);
    await hub.waitFor({state:'hidden'});
    await trigger.click();
    await hub.waitFor();
    await page.keyboard.press('Escape');
    await hub.waitFor({state:'hidden'});
    await trigger.click();
    await hub.getByRole('button',{name:'Cerrar valoraciones'}).click();
    await hub.waitFor({state:'hidden'});
    await page.setViewportSize({width:1280,height:800});
    console.log('PASS home filters, spoiler, movie navigation and permissions');
    const panel = page.getByRole('region',{name:'Valoraciones'});
    const score = panel.getByRole('radio',{name:'3,5 de 5'});
    await score.waitFor();
    assert.equal(await panel.locator('img').count(),0);
    await panel.getByText('Mostrar spoiler').click();
    await panel.getByText('<img src=x> Orbit').waitFor();
    await panel.getByRole('button',{name:'Publicar'}).click();
    await panel.getByText('Elige una puntuación.').waitFor();
    assert.equal(await panel.getByRole('status').count(),1);
    await score.click();
    assert.ok(await score.isChecked());
    assert.equal(await panel.getByText('Elige una puntuación.').count(),0);
    await page.keyboard.press('ArrowRight');
    assert.ok(await panel.getByRole('radio',{name:'4 de 5',exact:true}).isChecked());
    await panel.getByRole('textbox',{name:'Tu reseña'}).fill('Me quedo con el plano final.');
    await panel.getByRole('button',{name:'Publicar'}).click();
    await panel.getByText(/2 votos/).waitFor();
    await page.goBack();
    await trigger.click();
    await hub.getByRole('button',{name:'Las mías'}).click();
    await hub.getByText('Me quedo con el plano final.').waitFor();
    assert.equal(await hub.getByText('Ada').count(),0);
    await hub.getByRole('link',{name:/Orbit/}).click();
    await panel.getByText(/2 votos/).waitFor();
    await page.reload();
    await panel.getByText(/2 votos/).waitFor();
    for (const [width,height] of [[1440,900],[1024,768],[360,800]]) {
        await page.setViewportSize({width,height});
        assert.ok(await panel.getByRole('radio',{name:'4 de 5',exact:true}).isChecked());
        await panel.evaluate(n => n.scrollIntoView({block:'start'}));
        await page.evaluate(() => window.scrollBy(0,-90));
        await score.click({position:{x:2,y:3}});
        assert.ok(await score.isChecked());
        await page.keyboard.press('ArrowRight');
        assert.ok(await panel.getByRole('radio',{name:'4 de 5',exact:true}).isChecked());
        if (width === 360) {
            await panel.getByRole('button',{name:'Sumar media estrella'}).click();
            assert.ok(await panel.getByRole('radio',{name:'4,5 de 5'}).isChecked());
            await panel.getByRole('button',{name:'Restar media estrella'}).click();
            assert.ok(await panel.getByRole('radio',{name:'4 de 5',exact:true}).isChecked());
        }
        await panel.screenshot({path:'dist/panel-'+width+'.png',style:'.skinHeader, .headerTop, .mainDrawer {opacity:0!important}'});
        assert.ok(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth));
    }
    await panel.getByText('Letterboxd',{exact:true}).click();
    await panel.getByText(/Sincronización no disponible/).waitFor();
    await panel.getByText('Perfil público y CSV').click();
    const download = page.waitForEvent('download');
    await panel.getByText('Descargar mis notas').click();
    assert.equal((await download).suggestedFilename(),'valoraciones.csv');
    await panel.getByText('Perfil público y CSV').click();
    // Exercise the configured UI without opening Letterboxd or sending personal data.
    const calls = [];
    let linked = false;
    await page.route('**/ReelClub/oauth*', r => r.fulfill({json:{Configured:true, Origin:new URL(url).origin, Account:linked ? 'leo_test' : null}}));
    await page.route('**/ReelClub/oauth/start*', r => r.fulfill({json:{Url:'https://api.letterboxd.com/api/v0/auth/authorize?state=fixture'}}));
    await page.route('**/ReelClub/' + movie.Id + '/sync*', r => {
        const payload = r.request().postDataJSON();
        calls.push(payload);
        return r.fulfill({json:payload.Direction === 'compare' ? {
            Local:8, Account:'leo_test', Version:'snapshot',
            Letterboxd:{HalfStars:5, Text:payload.IncludeReview ? '<img src=x> test' : null}
        } : {Saved:true}});
    });
    const expand = async () => {
        await panel.getByText('Letterboxd',{exact:true}).click();
    };
    await expand();
    await expand();
    await panel.getByText('Conectar mi cuenta').click();
    const authorize = panel.getByRole('link',{name:/Autorizar en Letterboxd/});
    await authorize.waitFor();
    assert.equal(new URL(await authorize.getAttribute('href')).hostname,'api.letterboxd.com');
    linked = true;
    await panel.getByText('Comprobar conexión').click();
    const compare = panel.getByRole('button',{name:'Comparar notas'});
    const optIn = panel.getByRole('checkbox',{name:/Incluir la reseña/});
    await compare.waitFor();
    assert.equal(await optIn.isChecked(),false);
    await compare.click();
    await panel.getByText('Enviar a Letterboxd').waitFor();
    await panel.getByText(/Letterboxd · ★ 2,5/).waitFor();
    const connection = panel.locator('footer');
    await connection.scrollIntoViewIfNeeded();
    assert.ok(await connection.evaluate(n=>n.scrollWidth<=n.clientWidth));
    await connection.screenshot({path:'dist/sync-mobile.png'});
    page.once('dialog', d=>d.dismiss());
    await panel.getByText('Enviar a Letterboxd').click();
    await panel.getByText('Sin cambios.').waitFor();
    assert.equal(calls.length,1);
    page.once('dialog', d=>d.accept());
    await panel.getByText('Enviar a Letterboxd').click();
    await panel.getByText('Sincronización confirmada.').waitFor();
    assert.deepEqual(calls.at(-1),{Direction:'push',IncludeReview:false,Version:'snapshot'});
    await expand();
    await optIn.check();
    await compare.click();
    await panel.getByText('Ver reseña de Letterboxd').click();
    assert.equal(await panel.locator('img').count(),0);
    page.once('dialog', d=>d.accept());
    await panel.getByText('Traer a Jellyfin').click();
    await panel.getByText('Sincronización confirmada.').waitFor();
    assert.deepEqual(calls.at(-1),{Direction:'pull',IncludeReview:true,Version:'snapshot'});
    await expand();
    await compare.waitFor();
    assert.equal(await optIn.isChecked(),false);
    await page.unrouteAll();
    console.log('PASS browser authorization link, compare, cancel, push, pull and one-time consent');
    await page.route('**/ReelClub/' + movie.Id + '*', route =>
        route.request().method() === 'GET' ? route.fulfill({status:503}) : route.continue());
    await panel.getByText('Actualizar', {exact:true}).click();
    await panel.getByText(/Cambios guardados. Recarga/).waitFor();
    await panel.screenshot({path:'dist/refresh-error.png'});
    await page.unrouteAll();
    await request(path, ada, 'DELETE');
    await request(path, leo, 'DELETE');
    await page.reload();
    await panel.getByText(/Sé el primero/).waitFor();
    await panel.screenshot({path:'dist/empty.png'});
    console.log('PASS browser review, spoiler, persistence, three widths, download');

    // Isolate the classic toolbar from Jellyfin's React navigation.
    await page.goto('about:blank');
    await page.setContent('<div class="skinHeader"><div class="headerRight"><button class="headerSearchButton">Search</button></div></div>');
    await page.evaluate(() => {
        window.ApiClient = {getCurrentUserId:()=>1, getUrl:path=>path, getJSON:async()=>({Entries:[]})};
    });
    await page.addScriptTag({path:'src/panel.js'});
    await trigger.click();
    const text = await hub.getByText(/Todavía no hay valoraciones/).boundingBox();
    await page.mouse.move(text.x + 5, text.y + 8);
    await page.mouse.down();
    await page.mouse.move(2,2,{steps:5});
    await page.mouse.up();
    assert.ok(await hub.isVisible());
    await page.mouse.click(2,2);
    await hub.waitFor({state:'hidden'});
    console.log('PASS classic toolbar, text selection and outside dismissal');
} finally {
    await browser.close();
}
