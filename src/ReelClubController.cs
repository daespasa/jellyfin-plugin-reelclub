using Microsoft.AspNetCore.Http;
using System.Security.Cryptography;
using System.Text.Json;
using MediaBrowser.Controller.Entities.Movies;
using MediaBrowser.Controller.Library;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ReelClub;

[ApiController, Authorize, Route("ReelClub"), ResponseCache(NoStore = true)]
public sealed class ReelClubController(ILibraryManager library, IUserManager users, Reviews store, Letterboxd sync) : ControllerBase
{
    private Guid Viewer => Guid.TryParse(User.FindFirst("Jellyfin-UserId")?.Value, out var id)
        && id != Guid.Empty && users.GetUserById(id) != null ? id : Guid.Empty;

    private Movie? Visible(Guid movie, Guid viewer) =>
        viewer != Guid.Empty && users.GetUserById(viewer) is { } account
            ? library.GetItemById<Movie>(movie, account) : null;

    [HttpGet("panel.js"), AllowAnonymous]
    public IActionResult Script() => File(typeof(Plugin).Assembly.GetManifestResourceStream("panel.js")!, "text/javascript");

    [HttpGet("{movie:guid}")]
    public IActionResult List(Guid movie)
    {
        var viewer = Viewer;
        var item = Visible(movie, viewer);
        if (item == null) return NotFound();
        var data = store.Read();
        var entries = data.Reviews.Where(r => r.Movie == movie && Visible(movie, r.Author) != null)
            .OrderByDescending(r => r.Updated)
            .Select(r => new
            {
                Mine = r.Author == viewer,
                Name = users.GetUserById(r.Author)?.Username,
                Handle = data.Profiles.GetValueOrDefault(r.Author),
                r.Body.HalfStars,
                r.Body.Text,
                r.Body.Spoiler,
                r.Updated
            }).Where(r => r.Name != null).ToArray();
        return Ok(new { Entries = entries, Profile = data.Profiles.GetValueOrDefault(viewer), Tmdb = Tmdb(item) });
    }

    [HttpPut("{movie:guid}"), RequestSizeLimit(32768)]
    public IActionResult Save(Guid movie, [FromBody] Draft draft)
    {
        var viewer = Viewer;
        if (Visible(movie, viewer) == null) return NotFound();
        if (!draft.Valid) return BadRequest();
        store.Set(movie, viewer, draft);
        return NoContent();
    }

    [HttpDelete("{movie:guid}")]
    public IActionResult Remove(Guid movie)
    {
        var viewer = Viewer;
        // Allow withdrawal after library access is revoked without revealing movie existence.
        if (viewer == Guid.Empty) return Unauthorized();
        store.Set(movie, viewer, null);
        return NoContent();
    }

    [HttpPut("profile"), RequestSizeLimit(1024)]
    public IActionResult Link([FromBody] Profile profile)
    {
        var viewer = Viewer;
        if (viewer == Guid.Empty) return Unauthorized();
        if (!profile.Valid) return BadRequest();
        store.Link(viewer, profile.Handle!);
        return NoContent();
    }

    private static int? Tmdb(Movie? item) =>
        int.TryParse(item?.ProviderIds.GetValueOrDefault("Tmdb"), out var id) && id > 0 ? id : null;

    // A deterministic tie-breaker keeps simultaneous reviews distinct without returning user IDs.
    private static string Position(Review review)
    {
        var key = SHA256.HashData([.. review.Movie.ToByteArray(), .. review.Author.ToByteArray()]);
        return review.Updated.UtcTicks.ToString("X16") + Convert.ToHexString(key);
    }

    [HttpGet("activity")]
    public IActionResult Activity([FromQuery] bool mine = false, [FromQuery] string? before = null)
    {
        var viewer = Viewer;
        if (viewer == Guid.Empty) return Unauthorized();
        if (before != null && (before.Length != 80 || !before.All(char.IsAsciiHexDigit))) return BadRequest();
        before = before?.ToUpperInvariant();

        const int pageSize = 12;
        var rows = new List<object>();
        var data = store.Read();
        string? last = null;
        var candidates = data.Reviews.Where(r => !mine || r.Author == viewer)
            .Select(r => (Review: r, Key: Position(r)))
            .Where(r => before == null || string.CompareOrdinal(r.Key, before) < 0)
            .OrderByDescending(r => r.Key, StringComparer.Ordinal);
        foreach (var (review, key) in candidates)
        {
            HttpContext.RequestAborted.ThrowIfCancellationRequested();
            var movie = Visible(review.Movie, viewer);
            if (movie == null || (review.Author != viewer && Visible(review.Movie, review.Author) == null))
                continue;
            var author = users.GetUserById(review.Author);
            if (author == null) continue;
            if (rows.Count == pageSize) return Ok(new { Entries = rows, Next = last });
            last = key;
            rows.Add(new
            {
                Movie = review.Movie.ToString("N"),
                Title = movie.Name,
                Year = movie.ProductionYear,
                Poster = movie.HasImage(MediaBrowser.Model.Entities.ImageType.Primary, 0),
                Name = author.Username,
                review.Body.HalfStars,
                review.Body.Text,
                review.Body.Spoiler,
                review.Updated
            });
        }
        return Ok(new { Entries = rows, Next = (string?)null });
    }

    [HttpGet("export")]
    public IActionResult Export()
    {
        var viewer = Viewer;
        if (viewer == Guid.Empty) return Unauthorized();
        var rows = store.Read().Reviews.Where(r => r.Author == viewer)
            .OrderByDescending(r => r.Updated)
            .Select(r => new { Tmdb = Tmdb(Visible(r.Movie, viewer)), Rating = r.Body.HalfStars / 2m })
            .Where(r => r.Tmdb.HasValue).DistinctBy(r => r.Tmdb).ToArray();
        return Ok(rows);
    }

    private const string Cookie = "__Host-ReelClub";
    private static CookieOptions Binding => new()
    {
        Secure = true,
        HttpOnly = true,
        SameSite = SameSiteMode.Lax,
        Path = "/",
        MaxAge = TimeSpan.FromMinutes(5)
    };

    private async Task<IActionResult> Safe(Func<Task<IActionResult>> action)
    {
        try { return await action(); }
        catch (SyncError ex) { return BadRequest(new { Error = ex.Message }); }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or CryptographicException
            or FormatException or JsonException or KeyNotFoundException or InvalidOperationException
            or IOException or ArgumentException or OverflowException or UnauthorizedAccessException)
        {
            return StatusCode(502, new { Error = "No se pudo confirmar la operación. Compara de nuevo o reconecta Letterboxd." });
        }
    }

    [HttpGet("oauth")]
    public Task<IActionResult> Account() => Safe(() =>
    {
        var user = Viewer;
        return Task.FromResult<IActionResult>(user == Guid.Empty ? Unauthorized() :
            Ok(sync.Status(user)));
    });

    [HttpPost("oauth/start")]
    public Task<IActionResult> Start() => Safe(async () =>
    {
        var user = Viewer;
        if (user == Guid.Empty) return Unauthorized();
        var result = await sync.Begin(user);
        Response.Cookies.Append(Cookie, result.Browser, Binding);
        return Ok(new { Url = result.Url });
    });

    [HttpGet("oauth/callback"), AllowAnonymous]
    public Task<IActionResult> Callback([FromQuery] string? state, [FromQuery] string? code) => Safe(async () =>
    {
        Response.Headers["Referrer-Policy"] = "no-referrer";
        Response.Headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'";
        if (string.IsNullOrEmpty(state) || string.IsNullOrEmpty(code)) return BadRequest("Vinculación cancelada.");
        await sync.Complete(state, Request.Cookies[Cookie], code);
        Response.Cookies.Delete(Cookie, Binding);
        return Content("Cuenta conectada. Cierra esta pestaña y pulsa «Comprobar conexión» en Jellyfin.", "text/plain; charset=utf-8");
    });

    [HttpDelete("oauth")]
    public Task<IActionResult> Disconnect() => Safe(async () =>
    {
        var user = Viewer;
        if (user == Guid.Empty) return Unauthorized();
        await sync.Disconnect(user);
        return NoContent();
    });

    [HttpPost("{movie:guid}/sync"), RequestSizeLimit(1024)]
    public Task<IActionResult> Synchronize(Guid movie, [FromBody] Choice choice) => Safe(async () =>
    {
        var user = Viewer;
        var item = Visible(movie, user);
        if (item == null) return NotFound();
        if (Tmdb(item) is not int tmdb) return BadRequest(new { Error = "Esta película no tiene identificador TMDB." });
        if (choice.Direction is not ("compare" or "pull" or "push")) return BadRequest();
        var result = await sync.Sync(user, movie, tmdb, choice, store, () => Tmdb(Visible(movie, user)) == tmdb);
        if (choice.Direction == "compare") return Ok(result);
        return Ok(new { Saved = true });
    });
}
