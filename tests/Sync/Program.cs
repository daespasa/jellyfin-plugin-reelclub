using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Security.Cryptography;
using Microsoft.AspNetCore.WebUtilities;
using ReelClub;

static void Check(bool ok)
{
    if (!ok) throw new InvalidOperationException("Unexpected sync result");
}

static async Task Reject(Func<Task> action)
{
    try { await action(); }
    catch (SyncError) { return; }
    throw new InvalidOperationException("Unsafe operation accepted");
}

var directory = Directory.CreateTempSubdirectory("reelclub-tests");
try
{
    var provider = new Provider();
    var app = new OAuthOptions("fixture", "example", "https://media.example/ReelClub/oauth/callback", RandomNumberGenerator.GetBytes(32));
    var clock = new Clock();
    using var sync = new Letterboxd(directory.FullName, app, provider, clock);
    var store = new Reviews(directory.FullName);
    var ada = Guid.NewGuid();
    var leo = Guid.NewGuid();
    var movie = Guid.NewGuid();
    foreach (var (who, handle) in new[] { (ada, "Ada"), (leo, "Leo") })
    {
        var flow = await sync.Begin(who);
        var uri = new Uri(flow.Url);
        Check(uri.Host == "api.letterboxd.com");
        var state = QueryHelpers.ParseQuery(uri.Query)["state"].Single()!;
        await Reject(() => sync.Complete(state, "different-browser", handle));
        await sync.Complete(state, flow.Browser, handle);
        await Reject(() => sync.Complete(state, flow.Browser, handle));
        Check(sync.Account(who) == handle);
        Check(!File.ReadAllText(Path.Combine(directory.FullName, who.ToString("N") + ".bin")).Contains(handle));
    }

    Task<Comparison> Run(Guid user, string direction = "compare", bool review = false, string? version = null) =>
        sync.Sync(user, movie, 123, new(direction, review, version), store, () => true);

    store.Set(movie, ada, new(9, "Local <only>", true));
    var preview = await Run(ada);
    Check(preview.Local == 9 && preview.Letterboxd.HalfStars == 6 && preview.Letterboxd.Text == null);
    await Reject(() => Run(leo, "pull", false, preview.Version));
    await Reject(() => Run(ada, "push", true, preview.Version));
    await Run(ada, "push", false, preview.Version);
    Check(provider.Ratings["Ada"] == 4.5m && provider.ReviewCalls == 0);
    var other = await Run(leo);
    await Run(leo, "pull", false, other.Version);
    var rows = store.Read().Reviews;
    Check(rows.Count == 2 && rows.Single(x => x.Author == leo).Body == new Draft(4, "", false));
    provider.Ratings["Ada"] = 1.5m;
    await Reject(() => Run(ada, "push", false, preview.Version));
    await Run(ada, "pull", false, (await Run(ada)).Version);
    Check(store.Read().Reviews.Single(x => x.Author == ada).Body == new Draft(3, "Local <only>", true));
    var withText = await Run(ada, "compare", true);
    await Run(ada, "push", true, withText.Version);
    Check(provider.ReviewCalls == 1 && provider.LastReview == "Local &lt;only&gt;");
    var import = await Run(leo, "compare", true);
    Check(import.Letterboxd.Text == "Leo & friends");
    await Run(leo, "pull", true, import.Version);
    Check(store.Read().Reviews.Single(x => x.Author == leo).Body == new Draft(4, "Leo & friends", true));
    var previous = store.Read().Reviews.Single(x => x.Author == leo);
    store.Set(movie, leo, new(7, "Update", false));
    await Reject(() => Task.Run(() => store.Replace(movie, leo, previous, new(9, "Race", true))));
    await Run(leo, "push", true, (await Run(leo, "compare", true)).Version);
    Check(provider.LastReview == "Update" && provider.ReviewCalls == 2);
    provider.Multiple = true;
    await Reject(() => Run(leo, "compare", true));
    await Run(leo);
    provider.Multiple = false;
    clock.Advance();
    await Run(ada);
    Check(provider.Refreshes == 1);
    provider.WrongMember = true;
    await Reject(() => Run(leo));
    provider.WrongMember = false;
    File.Copy(Path.Combine(directory.FullName, leo.ToString("N") + ".bin"),
        Path.Combine(directory.FullName, ada.ToString("N") + ".bin"), true);
    Check(JsonSerializer.SerializeToElement(sync.Status(ada)).GetProperty("Unreadable").GetBoolean());
    await sync.Disconnect(ada);
    Check(sync.Account(ada) == null && sync.Account(leo) == "Leo");
    await Reject(() => Run(ada));
    var expired = await sync.Begin(ada);
    clock.Advance();
    await Reject(() => sync.Complete(QueryHelpers.ParseQuery(new Uri(expired.Url).Query)["state"].Single()!, expired.Browser, "Ada"));
    Console.WriteLine("PASS OAuth state, expiry, refresh, viewer isolation, two-way scores, conflicts, review consent, disconnect");
}
finally { directory.Delete(true); }

sealed class Clock : TimeProvider
{
    private DateTimeOffset now = DateTimeOffset.UtcNow;
    public override DateTimeOffset GetUtcNow() => now;
    public void Advance() => now = now.AddMinutes(59);
}

sealed class Provider : HttpMessageHandler
{
    public Dictionary<string, decimal> Ratings = new() { ["Ada"] = 3, ["Leo"] = 2 };
    public bool WrongMember;
    public bool Multiple;
    public int ReviewCalls;
    public int Refreshes;
    public string? LastReview;

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage req, CancellationToken ct)
    {
        static HttpResponseMessage Ok(object body) => new(HttpStatusCode.OK) { Content = JsonContent.Create(body) };
        if (req.RequestUri == null || !req.RequestUri.AbsoluteUri.StartsWith(Letterboxd.Api, StringComparison.Ordinal))
            throw new InvalidOperationException("Unexpected destination");
        var path = req.RequestUri.AbsoluteUri[Letterboxd.Api.Length..];
        if (path == "auth/token")
        {
            var form = QueryHelpers.ParseQuery(await req.Content!.ReadAsStringAsync(ct));
            if (form.ContainsKey("refresh_token")) Refreshes++;
            var account = (form.ContainsKey("code") ? form["code"] : form["refresh_token"]).Single();
            return Ok(new { access_token = account, refresh_token = account, expires_in = 3600 });
        }
        var user = req.Headers.Authorization!.Parameter!;
        if (path == "me") return Ok(new { member = new { id = user, username = user } });
        if (path == "film/tmdb:123") return Ok(new { id = "orbit" });
        if (path == "film/orbit/me") return Ok(new
        {
            memberId = WrongMember ? "someone" : user,
            productionId = "orbit",
            rating = Ratings[user],
            reviews = Multiple ? new[] { "entry", "second" } : user == "Leo" ? new[] { "entry" } : Array.Empty<string>()
        });
        if (path == "log-entry/entry" && req.Method == HttpMethod.Get)
            return Ok(new
            {
                owner = new { id = user },
                production = new { id = "orbit" },
                id = "entry",
                review = new { lbml = "<b>Leo</b> &amp; friends", containsSpoilers = true, moderated = false, spoilersLocked = false }
            });
        var body = await req.Content!.ReadFromJsonAsync<JsonElement>(ct);
        if (path == "me/rate/orbit" && req.Method == HttpMethod.Patch)
        {
            Ratings[user] = body.GetProperty("rating").GetDecimal();
            return new(HttpStatusCode.NoContent);
        }
        if ((path == "log-entries" && req.Method == HttpMethod.Post) || (path == "log-entry/entry" && req.Method == HttpMethod.Patch))
        {
            ReviewCalls++;
            LastReview = body.GetProperty("review").GetProperty("text").GetString();
            return Ok(new { });
        }
        throw new InvalidOperationException("Unexpected request");
    }
}
