using MediaBrowser.Controller.Entities.Movies;
using MediaBrowser.Controller.Library;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ReelClub;

[ApiController, Authorize, Route("ReelClub"), ResponseCache(NoStore = true)]
public sealed class ReelClubController(ILibraryManager library, IUserManager users, Reviews store) : ControllerBase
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
}
