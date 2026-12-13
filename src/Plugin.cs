using Microsoft.AspNetCore.DataProtection;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Controller;
using MediaBrowser.Controller.Plugins;
using Microsoft.Extensions.DependencyInjection;

namespace ReelClub;

public sealed class Plugin : BasePlugin
{
    public Plugin(IApplicationPaths paths)
    {
        var assembly = typeof(Plugin).Assembly;
        SetAttributes(assembly.Location, Path.Combine(paths.DataPath, "reelclub"), assembly.GetName().Version!);
    }

    public override string Name => "ReelClub";
    public override Guid Id => Guid.Parse("73c8a714-129c-4273-ac95-c9c29f00328e");
    public override string Description => "Half-star film ratings and reviews for your server.";
}

public sealed class Services : IPluginServiceRegistrator
{
    public void RegisterServices(IServiceCollection services, IServerApplicationHost host)
    {
        services.AddSingleton(sp => new Reviews(Path.Combine(sp.GetRequiredService<IApplicationPaths>().DataPath, "reelclub")));
        services.AddSingleton(sp =>
        {
            var dir = Path.Combine(sp.GetRequiredService<IApplicationPaths>().DataPath, "reelclub", "oauth");
            var protection = DataProtectionProvider.Create(new DirectoryInfo(Path.Combine(dir, "keys")));
            return new Letterboxd(dir, protection, OAuthOptions.Load(), new HttpClientHandler
            {
                UseCookies = false, AllowAutoRedirect = false
            }, TimeProvider.System);
        });
    }
}
