
export default async () => {
  const key = process.env.API_FOOTBALL_KEY;

  if (!key) {
    return new Response(
      JSON.stringify({ error: "Falta configurar API_FOOTBALL_KEY" }),
      { status: 500 }
    );
  }

  const hoy = new Date();
  const desde = new Date(hoy);
  const hasta = new Date(hoy);

  desde.setDate(desde.getDate() - 3);
  hasta.setDate(hasta.getDate() + 7);

  const fecha = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  const url = new URL(
    "https://v3.football.api-sports.io/fixtures"
  );

  url.searchParams.set("from", fecha(desde));
  url.searchParams.set("to", fecha(hasta));
  url.searchParams.set("season", String(hoy.getFullYear()));
  url.searchParams.set(
    "timezone",
    "America/Argentina/Buenos_Aires"
  );

  try {
    const respuesta = await fetch(url, {
      headers: {
        "x-apisports-key": key
      }
    });

    const datos = await respuesta.json();

    if (datos.errors && Object.keys(datos.errors).length > 0) {
      return new Response(JSON.stringify({
        error: datos.errors
      }), {
        status: 502,
        headers: { "Content-Type": "application/json" }
      });
    }

    const competiciones = [
      "liga profesional",
      "primera nacional",
      "primera b",
      "copa argentina",
      "premier league",
      "la liga",
      "serie a",
      "bundesliga",
      "ligue 1",
      "champions league",
      "europa league",
      "libertadores",
      "sudamericana"
    ];

    const partidos = (datos.response || []).filter((p) => {
      const liga = (p.league?.name || "").toLowerCase();
      return competiciones.some(nombre => liga.includes(nombre));
    });

    return new Response(JSON.stringify({
      results: partidos.length,
      response: partidos
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=60"
      }
    });

  } catch (error) {
    return new Response(
      JSON.stringify({ error: "No se pudieron cargar los partidos" }),
      { status: 500 }
    );
  }
};
