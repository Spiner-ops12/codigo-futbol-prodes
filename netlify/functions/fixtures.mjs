
export default async () => {
  const key = process.env.API_FOOTBALL_KEY;

  if (!key) {
    return new Response(
      JSON.stringify({ error: "Falta configurar API_FOOTBALL_KEY" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const hoy = new Date();
  const desde = new Date(hoy);
  const hasta = new Date(hoy);

  desde.setDate(desde.getDate() - 3);
  hasta.setDate(hasta.getDate() + 7);

  const fecha = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const params = new URLSearchParams({
    from: fecha(desde),
    to: fecha(hasta),
    timezone: "America/Argentina/Buenos_Aires"
  });

  try {
    const respuesta = await fetch(
      `https://v3.football.api-sports.io/fixtures?${params}`,
      {
        headers: {
          "x-apisports-key": key
        }
      }
    );

    const datos = await respuesta.json();

    return new Response(JSON.stringify(datos), {
      status: respuesta.ok ? 200 : respuesta.status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      }
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: "No se pudieron cargar los partidos" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
};
