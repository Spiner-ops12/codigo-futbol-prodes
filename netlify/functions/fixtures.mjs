
export default async (request) => {
  const key = process.env.API_FOOTBALL_KEY;

  if (!key) {
    return new Response(
      JSON.stringify({ error: "Falta configurar API_FOOTBALL_KEY" }),
      { status: 500 }
    );
  }

  const now = new Date();
  const today = new Date(
    now.toLocaleString("en-US", {
      timeZone: "America/Argentina/Buenos_Aires"
    })
  );

  const start = new Date(today);
  start.setDate(start.getDate() - 3);

  const end = new Date(today);
  end.setDate(end.getDate() + 7);

  const format = d =>
    `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;

  const url = new URL(
    "https://v3.football.api-sports.io/fixtures"
  );

  url.searchParams.set("from", format(start));
  url.searchParams.set("to", format(end));
  url.searchParams.set(
    "timezone",
    "America/Argentina/Buenos_Aires"
  );

  try {
    const response = await fetch(url, {
      headers: { "x-apisports-key": key }
    });

    const data = await response.json();

    if (!response.ok || (data.errors && Object.keys(data.errors).length)) {
      return new Response(
        JSON.stringify({ error: data.errors || "Error de API-Football" }),
        { status: 502 }
      );
    }

    const partidos = (data.response || []).filter(p => {
      const liga = (p.league.name || "").toLowerCase();
      const pais = (p.league.country || "").toLowerCase();

      return (
        (pais.includes("argentina") &&
          /liga profesional|primera nacional|primera b|copa argentina/i.test(liga)) ||
        /premier league|la liga|serie a|bundesliga|ligue 1|champions league|europa league|libertadores|sudamericana/i.test(liga)
      );
    });

    return new Response(
      JSON.stringify({ response: partidos }),
      {
        status: 200,
        headers: {
          "content-type": "application/json",
          "cache-control": "public, max-age=60"
        }
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: "No se pudo conectar con API-Football" }),
      { status: 502 }
    );
  }
};
