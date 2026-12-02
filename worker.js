const ALLOWED_EVENTS = new Set(["download", "calendar_google", "calendar_apple", "share"]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/track" && request.method === "POST") {
      try {
        const body = await request.json();
        const event = body?.event;
        if (!ALLOWED_EVENTS.has(event)) {
          return Response.json({ error: "Invalid event" }, { status: 400 });
        }

        const key = `count:${event}`;
        const current = Number((await env.STATS_KV.get(key)) || "0");
        const next = current + 1;
        await env.STATS_KV.put(key, String(next));

        return Response.json({ ok: true, event, count: next });
      } catch {
        return Response.json({ error: "Bad request" }, { status: 400 });
      }
    }

    if (url.pathname === "/api/stats" && request.method === "GET") {
      const [downloads, shares, googleCal, appleCal] = await Promise.all([
        env.STATS_KV.get("count:download"),
        env.STATS_KV.get("count:share"),
        env.STATS_KV.get("count:calendar_google"),
        env.STATS_KV.get("count:calendar_apple"),
      ]);

      return Response.json(
        {
          downloads: Number(downloads || "0"),
          shares: Number(shares || "0"),
          calendar_google: Number(googleCal || "0"),
          calendar_apple: Number(appleCal || "0"),
          total_calendar: Number(googleCal || "0") + Number(appleCal || "0"),
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    return env.ASSETS.fetch(request);
  },
};
