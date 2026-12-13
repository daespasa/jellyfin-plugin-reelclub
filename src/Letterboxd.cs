using System.Net.Http.Json;
using System.Collections.Concurrent;
using System.Net;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.WebUtilities;

namespace ReelClub;

internal sealed class SyncError(string message) : Exception(message);

internal sealed class OAuthOptions(string client, string secret, string callback, byte[] key)
{
    public string Client { get; } = client;
    public string Secret { get; } = secret;
    public string Callback { get; } = callback;

    public byte[] Key { get; } = key;

    public static OAuthOptions? Load()
    {
        var client = Environment.GetEnvironmentVariable("REELCLUB_CLIENT_ID");
        var secret = Environment.GetEnvironmentVariable("REELCLUB_CLIENT_SECRET");
        var callback = Environment.GetEnvironmentVariable("REELCLUB_REDIRECT_URI");
        if (string.IsNullOrWhiteSpace(client) || string.IsNullOrWhiteSpace(secret) ||
            !Uri.TryCreate(callback, UriKind.Absolute, out var uri) || uri.Scheme != "https" ||
            uri.UserInfo + uri.Query + uri.Fragment != "" ||
            !uri.AbsolutePath.EndsWith("/ReelClub/oauth/callback", StringComparison.Ordinal)) return null;
        var key = new byte[32];
        if (!Convert.TryFromBase64String(Environment.GetEnvironmentVariable("REELCLUB_STORAGE_KEY") ?? "", key, out var length)
            || length != key.Length) return null;
        return new(client, secret, callback, key);
    }
}

internal sealed record Grant(string Access, string Refresh, DateTimeOffset Expires, string Member, string Handle);
internal sealed record Ticket(Guid Viewer, string Browser, DateTimeOffset Until);
internal sealed record Remote(string Film, int? HalfStars, string? Entry, string? Text, bool Spoiler);
internal sealed record Comparison(string Account, int? Local, Remote Letterboxd, string Version);
public sealed record Choice(string? Direction, bool IncludeReview, string? Version);

public sealed class Letterboxd : IDisposable
{
    internal const string Api = "https://api.letterboxd.com/api/v0/";
    private readonly ConcurrentDictionary<string, Ticket> tickets = new();
    private readonly ConcurrentDictionary<Guid, SemaphoreSlim> locks = new();
    private readonly HttpClient http;
    private readonly string directory;
    private readonly OAuthOptions? app;
    private readonly TimeProvider clock;
    internal bool Enabled => app != null;
    private static string RandomCode() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
    private SemaphoreSlim Gate(Guid user) => locks.GetOrAdd(user, _ => new(1, 1));
    private string PathFor(Guid user) => Path.Combine(directory, user.ToString("N") + ".bin");
    internal string? Origin => app == null ? null : new Uri(app.Callback).GetLeftPart(UriPartial.Authority);

    internal Letterboxd(string directory, OAuthOptions? app,
        HttpMessageHandler handler, TimeProvider clock)
    {
        this.directory = directory;
        this.app = app;
        this.clock = clock;
        http = new(handler) { BaseAddress = new(Api), Timeout = TimeSpan.FromSeconds(12), MaxResponseContentBufferSize = 2097152 };
        http.DefaultRequestHeaders.Accept.ParseAdd("application/json");
        http.DefaultRequestHeaders.UserAgent.ParseAdd("ReelClub/0.2");
    }

    public void Dispose() => http.Dispose();

    private Grant? Read(Guid user)
    {
        if (app == null || !File.Exists(PathFor(user))) return null;
        var data = File.ReadAllBytes(PathFor(user));
        if (data.Length <= 28) throw new CryptographicException();
        var plain = new byte[data.Length - 28];
        using var aes = new AesGcm(app.Key, 16);
        try
        {
            aes.Decrypt(data.AsSpan(0, 12), data.AsSpan(28), data.AsSpan(12, 16), plain, user.ToByteArray());
            return JsonSerializer.Deserialize<Grant>(plain) ?? throw new CryptographicException();
        }
        finally { CryptographicOperations.ZeroMemory(plain); }
    }

    internal string? Account(Guid user) => Read(user)?.Handle;

    internal object Status(Guid user)
    {
        string? account = null;
        bool unreadable = false;
        try { account = Account(user); }
        catch (Exception ex) when (ex is CryptographicException or JsonException) { unreadable = true; }
        return new
        {
            Configured = Enabled,
            Account = account,
            Origin,
            Unreadable = unreadable,
            Stored = File.Exists(PathFor(user))
        };
    }

    private void Store(Guid user, Grant grant)
    {
        Directory.CreateDirectory(directory);
        var path = PathFor(user);
        var plain = JsonSerializer.SerializeToUtf8Bytes(grant);
        // File layout: fresh 96-bit nonce, 128-bit tag, ciphertext bound to the Jellyfin user.
        var data = new byte[28 + plain.Length];
        RandomNumberGenerator.Fill(data.AsSpan(0, 12));
        using var aes = new AesGcm(app!.Key, 16);
        try
        {
            aes.Encrypt(data.AsSpan(0, 12), plain, data.AsSpan(28), data.AsSpan(12, 16), user.ToByteArray());
            File.WriteAllBytes(path + ".tmp", data);
            File.Move(path + ".tmp", path, true);
        }
        finally { CryptographicOperations.ZeroMemory(plain); }
    }

    private void Invalidate(Guid user)
    {
        foreach (var (key, ticket) in tickets)
            if (ticket.Viewer == user || ticket.Until <= clock.GetUtcNow()) tickets.TryRemove(key, out _);
    }

    internal async Task Disconnect(Guid user)
    {
        var gate = Gate(user);
        await gate.WaitAsync();
        try
        {
            Invalidate(user);
            File.Delete(PathFor(user));
        }
        finally { gate.Release(); }
    }

    internal async Task<(string Url, string Browser)> Begin(Guid user)
    {
        if (app == null) throw new SyncError("El servidor aún no tiene acceso a la API de Letterboxd.");
        var gate = Gate(user);
        await gate.WaitAsync();
        try
        {
            Invalidate(user);
            var browser = RandomCode();
            var state = RandomCode();
            tickets[state] = new(user, browser, clock.GetUtcNow().AddMinutes(5));
            return (QueryHelpers.AddQueryString(Api + "auth/authorize", new Dictionary<string, string?>
            {
                ["client_id"] = app.Client,
                ["redirect_uri"] = app.Callback,
                ["response_type"] = "code",
                ["scope"] = "content:modify oauth:refresh",
                ["state"] = state
            }), browser);
        }
        finally { gate.Release(); }
    }

    internal async Task Complete(string state, string? browser, string code)
    {
        const string invalid = "Vinculación caducada o inválida. Vuelve a iniciar el proceso.";
        if (app == null || !tickets.TryGetValue(state, out var ticket) || browser != ticket.Browser ||
            string.IsNullOrWhiteSpace(code) || code.Length > 4096) throw new SyncError(invalid);
        var gate = Gate(ticket.Viewer);
        await gate.WaitAsync();
        try
        {
            if (!tickets.TryRemove(state, out _) || ticket.Until <= clock.GetUtcNow()) throw new SyncError(invalid);
            var grant = await Exchange(code, null);
            Store(ticket.Viewer, grant);
        }
        finally { gate.Release(); }
    }

    private static string Id(string? id) => id != null && Regex.IsMatch(id, @"\A[A-Za-z0-9]{1,64}\z")
        ? id : throw new SyncError("Identificador de Letterboxd inválido.");

    private async Task<Grant> Exchange(string code, Grant? previous)
    {
        var fields = new Dictionary<string, string>
        {
            ["client_id"] = app!.Client,
            ["client_secret"] = app.Secret,
            ["grant_type"] = previous == null ? "authorization_code" : "refresh_token"
        };
        if (previous == null)
        {
            fields["code"] = code;
            fields["redirect_uri"] = app.Callback;
        }
        else fields["refresh_token"] = previous.Refresh;

        var data = await Send(HttpMethod.Post, "auth/token", null, new FormUrlEncodedContent(fields));
        var access = data.GetProperty("access_token").GetString();
        var refresh = data.TryGetProperty("refresh_token", out var value) ? value.GetString() : previous?.Refresh;
        var expires = data.GetProperty("expires_in").GetInt32();
        if (string.IsNullOrEmpty(access) || string.IsNullOrEmpty(refresh) || expires <= 0)
            throw new SyncError("Letterboxd no concedió acceso renovable.");
        var member = (await Send(HttpMethod.Get, "me", access)).GetProperty("member");
        var id = Id(member.GetProperty("id").GetString());
        var handle = member.GetProperty("username").GetString();
        if (previous != null && previous.Member != id || string.IsNullOrEmpty(handle) || !new Profile(handle).Valid)
            throw new SyncError("No se pudo verificar la identidad de Letterboxd.");
        return new(access, refresh, clock.GetUtcNow().AddSeconds(expires), id, handle);
    }

    private async Task<JsonElement> Send(HttpMethod method, string path, string? access,
        HttpContent? content = null, bool read = true)
    {
        using var request = new HttpRequestMessage(method, path) { Content = content };
        if (access != null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", access);
        using var result = await http.SendAsync(request);
        if (!result.IsSuccessStatusCode)
            throw new SyncError((int)result.StatusCode switch
            {
                401 or 403 => "Comprueba los permisos y reconecta Letterboxd.",
                404 => "No se encontró la película o la entrada en Letterboxd.",
                429 => "Letterboxd ha limitado las consultas. Inténtalo más tarde.",
                _ => "Letterboxd no confirmó la operación. Compara de nuevo antes de repetirla."
            });
        return read ? await result.Content.ReadFromJsonAsync<JsonElement>() : default;
    }

    private async Task<Remote> Fetch(Grant grant, int tmdb, bool includeReview)
    {
        var movie = await Send(HttpMethod.Get, $"film/tmdb:{tmdb}", grant.Access);
        var film = Id(movie.GetProperty("id").GetString());
        var rel = await Send(HttpMethod.Get, $"film/{film}/me", grant.Access);
        if (rel.GetProperty("memberId").GetString() != grant.Member || rel.GetProperty("productionId").GetString() != film)
            throw new SyncError("La cuenta o película no coincide.");
        int? score = null;
        if (rel.TryGetProperty("rating", out var rating) && rating.ValueKind != JsonValueKind.Null)
        {
            var n = rating.GetDecimal() * 2;
            if (n != Math.Truncate(n) || n is < 1 or > 10) throw new SyncError("Nota inválida en Letterboxd.");
            score = (int)n;
        }
        if (!includeReview) return new(film, score, null, null, false);
        var reviews = rel.GetProperty("reviews");
        if (reviews.GetArrayLength() == 0) return new(film, score, null, null, false);
        if (reviews.GetArrayLength() > 1) throw new SyncError("Hay varias reseñas. Sincroniza solo la nota para evitar sobrescribir otra entrada.");
        var entry = Id(reviews[0].GetString());
        var log = await Send(HttpMethod.Get, "log-entry/" + entry, grant.Access);
        if (log.GetProperty("owner").GetProperty("id").GetString() != grant.Member ||
            log.GetProperty("production").GetProperty("id").GetString() != film || log.GetProperty("id").GetString() != entry)
            throw new SyncError("La reseña no corresponde a esta cuenta y película.");
        var review = log.GetProperty("review");
        if (review.GetProperty("moderated").GetBoolean() || review.GetProperty("spoilersLocked").GetBoolean())
            throw new SyncError("La reseña está moderada. Sincroniza solo la nota.");
        var lbml = review.GetProperty("lbml").GetString() ?? "";
        var text = WebUtility.HtmlDecode(Regex.Replace(lbml.Replace("<br>", "\n"), "<[^>]*>", "", RegexOptions.NonBacktracking));
        return new(film, score, entry, text, review.GetProperty("containsSpoilers").GetBoolean());
    }

    private async Task Push(Grant grant, Remote remote, Draft local, bool includeReview)
    {
        if (includeReview && string.IsNullOrWhiteSpace(local.Text))
            throw new SyncError("Escribe y guarda una reseña antes de enviarla.");
        if (remote.HalfStars != local.HalfStars)
            await Send(HttpMethod.Patch, "me/rate/" + remote.Film, grant.Access,
                JsonContent.Create(new { rating = local.HalfStars / 2m }), false);
        if (!includeReview || remote.Text == local.Text && remote.Spoiler == local.Spoiler) return;
        var review = new { text = WebUtility.HtmlEncode(local.Text!).Replace("\n", "<br>"), containsSpoilers = local.Spoiler };
        if (remote.Entry == null)
            await Send(HttpMethod.Post, "log-entries", grant.Access, JsonContent.Create(new { filmId = remote.Film, review }), false);
        else
            await Send(HttpMethod.Patch, "log-entry/" + remote.Entry, grant.Access, JsonContent.Create(new { review }), false);
    }

    internal async Task<Comparison> Sync(Guid user, Guid movie, int tmdb, Choice choice, Reviews store, Func<bool> visible)
    {
        if (app == null) throw new SyncError("API sin configurar.");
        var gate = Gate(user);
        await gate.WaitAsync();
        try
        {
            if (!visible()) throw new SyncError("Película no disponible.");
            var grant = Read(user) ?? throw new SyncError("Conecta Letterboxd.");
            if (grant.Expires <= clock.GetUtcNow().AddMinutes(2))
            {
                grant = await Exchange("", grant);
                Store(user, grant);
            }
            var remote = await Fetch(grant, tmdb, choice.IncludeReview);
            var local = store.Read().Reviews.SingleOrDefault(r => r.Movie == movie && r.Author == user);
            var version = Convert.ToHexString(SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(
                new { user, movie, grant.Member, remote, local, choice.IncludeReview })));
            if (!visible()) throw new SyncError("Película no disponible.");
            if (choice.Direction == "compare") return new(grant.Handle, local?.Body.HalfStars, remote, version);
            if (choice.Version != version) throw new SyncError("Ha cambiado una valoración. Vuelve a comparar.");
            if (choice.Direction == "pull" && remote.HalfStars is int score)
            {
                if (choice.IncludeReview && string.IsNullOrWhiteSpace(remote.Text))
                    throw new SyncError("No hay reseña de Letterboxd. Importa solo la nota.");
                var body = choice.IncludeReview ? new Draft(score, remote.Text, remote.Spoiler)
                    : new Draft(score, local?.Body.Text ?? "", local?.Body.Spoiler ?? false);
                if (!body.Valid) throw new SyncError("La reseña supera los 2000 caracteres. Importa solo la nota.");
                store.Replace(movie, user, local, body);
            }
            else if (choice.Direction == "push" && local != null) await Push(grant, remote, local.Body, choice.IncludeReview);
            else throw new SyncError("Falta la valoración de origen.");
            return new(grant.Handle, null, remote, "");
        }
        finally { gate.Release(); }
    }
}
