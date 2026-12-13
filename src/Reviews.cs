using System.Text.Json;
using System.Text.RegularExpressions;

namespace ReelClub;

public sealed record Draft(int HalfStars, string? Text, bool Spoiler)
{
    public bool Valid => HalfStars is >= 1 and <= 10 && (Text?.Length ?? 0) <= 2000;
}

public sealed record Profile(string? Handle)
{
    public bool Valid => Handle is not null && Regex.IsMatch(Handle, @"\A[A-Za-z0-9_]{0,40}\z");
}

public sealed record Review(Guid Movie, Guid Author, Draft Body, DateTimeOffset Updated);
public sealed record Ledger(List<Review> Reviews, Dictionary<Guid, string> Profiles);

// Single-process home servers. Replace the whole snapshot before exposing a successful write.
public sealed class Reviews(string directory)
{
    private readonly string path = Path.Combine(directory, "reviews.json");
    private readonly object gate = new();

    public Ledger Read()
    {
        lock (gate)
        {
            if (!File.Exists(path)) return new([], []);
            return JsonSerializer.Deserialize<Ledger>(File.ReadAllBytes(path))
                ?? throw new InvalidDataException("Empty ReelClub ledger");
        }
    }

    private void Change(Action<Ledger> update)
    {
        lock (gate)
        {
            var data = Read();
            update(data);
            Directory.CreateDirectory(directory);
            File.WriteAllBytes(path + ".tmp", JsonSerializer.SerializeToUtf8Bytes(data));
            File.Move(path + ".tmp", path, true);
        }
    }

    public void Set(Guid movie, Guid author, Draft? body) => Change(data =>
    {
        data.Reviews.RemoveAll(r => r.Movie == movie && r.Author == author);
        if (body != null) data.Reviews.Add(new(movie, author, body, DateTimeOffset.UtcNow));
    });

    public void Replace(Guid movie, Guid author, Review? expected, Draft body) => Change(data =>
    {
        var current = data.Reviews.SingleOrDefault(r => r.Movie == movie && r.Author == author);
        if (current != expected) throw new SyncError("La valoración local ha cambiado. Vuelve a comparar.");
        if (current != null) data.Reviews.Remove(current);
        data.Reviews.Add(new(movie, author, body, DateTimeOffset.UtcNow));
    });

    public void Link(Guid author, string handle) => Change(data =>
    {
        if (handle.Length == 0) data.Profiles.Remove(author);
        else data.Profiles[author] = handle;
    });
}
