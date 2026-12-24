/* Shared sign-in code for login.html and app.html. */
(function () {
  const STORAGE_KEY = "echo-auth"; // index.html also reads this key
  let ready = null;
  let config = null;

  // Resolves to a Supabase client, or null when sign-in is not set up on this deployment.
  function init() {
    if (!ready) {
      ready = (async () => {
        try {
          const r = await fetch("api/config");
          config = r.ok ? await r.json() : null;
        } catch {
          config = null;
        }
        if (!config?.configured || !window.supabase) return null;
        return window.supabase.createClient(config.url, config.key, {
          auth: { flowType: "pkce", detectSessionInUrl: true, persistSession: true, storageKey: STORAGE_KEY },
        });
      })();
    }
    return ready;
  }

  // Asks Supabase whether Google is switched on, so people never land on a raw error page.
  async function googleEnabled() {
    await init();
    try {
      const r = await fetch(config.url + "/auth/v1/settings", { headers: { apikey: config.key } });
      return r.ok ? (await r.json())?.external?.google === true : true;
    } catch {
      return true;
    }
  }

  function toUser(u) {
    const m = u.user_metadata || {};
    return {
      id: u.id,
      email: u.email || "",
      name: m.display_name || m.full_name || m.name || (u.email || "Friend").split("@")[0],
      picture: m.avatar_url || m.picture || null,
      isGuest: false,
      isGoogle: (u.app_metadata?.providers || [u.app_metadata?.provider]).includes("google"),
    };
  }

  window.EchoAuth = { init, googleEnabled, toUser };
})();
