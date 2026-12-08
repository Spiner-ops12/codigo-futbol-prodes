const BASE = "https://www.thesportsdb.com/api/v1/json/123";

const COMPETITIONS = [
  { id: "4406", name: "Liga Profesional Argentina", season: () => String(new Date().getFullYear()), group: "Argentina" },
  { id: "4328", name: "Premier League", season: europeanSeason, group: "Europa" },
  { id: "4335", name: "LaLiga", season: europeanSeason, group: "Europa" },
  { id: "4332", name: "Serie A", season: europeanSeason, group: "Europa" },
  { id: "4331", name: "Bundesliga", season: europeanSeason, group: "Europa" },
  { id: "4334", name: "Ligue 1", season: europeanSeason, group: "Europa" },
  { id: "4501", name: "Copa Libertadores", season: () => String(new Date().getFullYear()), group: "Copas" },
  { id: "4724", name: "Copa Sudamericana", season: () => String(new Date().getFullYear()), group: "Copas" },
  { id: "5665", name: "Recopa Sudamericana", season: () => String(new Date().getFullYear()), group: "Copas" }
];

function europeanSeason() {
  const now = new Date();
  const year = now.getFullYear();
  const start = now.getMonth() >= 6 ? year : year - 1;
  return start + "-" + (start + 1);
}

async function getEvents(url) {
  try {
    const response = await fetch(url, { headers: { "Accept": "application/json" } });
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data.events) ? data.events : [];
  } catch {
    return [];
  }
}

function toMatch(event, competition) {
  const date = event.dateEvent || "";
  const time = (event.strTime || "12:00:00").slice(0, 8);
  const timestamp = event.strTimestamp ? new Date(event.strTimestamp) : new Date(date + "T" + time + "-03:00");
  return {
    id: String(event.idEvent || [event.idLeague, date, event.strHomeTeam, event.strAwayTeam].join("-")),
    competicion: event.strLeague || competition.name,
    fechaInicio: Number.isNaN(timestamp.getTime()) ? date : timestamp.toISOString(),
    local: event.strHomeTeam || "Equipo local",
    visitante: event.strAwayTeam || "Equipo visitante",
    escudoLocal: event.strHomeTeamBadge || "",
    escudoVisitante: event.strAwayTeamBadge || "",
    golesLocal: event.intHomeScore === null || event.intHomeScore === "" ? null : Number(event.intHomeScore),
    golesVisitante: event.intAwayScore === null || event.intAwayScore === "" ? null : Number(event.intAwayScore),
    estado: event.strStatus || "",
    fecha: date,
    hora: time,
    idLiga: event.idLeague || competition.id,
    idEvento: event.idEvent || ""
  };
}

export default async () => {
  const now = new Date();
  const from = new Date(now);
  const to = new Date(now);
  from.setDate(from.getDate() - 7);
  to.setDate(to.getDate() + 60);
  const fromDay = from.toISOString().slice(0, 10);
  const toDay = to.toISOString().slice(0, 10);

  try {
    const all = await Promise.all(COMPETITIONS.map(async competition => {
      const season = competition.season();
      const seasonUrl = BASE + "/eventsseason.php?id=" + competition.id + "&s=" + encodeURIComponent(season);
      const nextUrl = BASE + "/eventsnextleague.php?id=" + competition.id;
      const pastUrl = BASE + "/eventspastleague.php?id=" + competition.id;
      const [seasonEvents, nextEvents, pastEvents] = await Promise.all([
        getEvents(seasonUrl),
        getEvents(nextUrl),
        getEvents(pastUrl)
      ]);

      // Los próximos partidos se usan para pronosticar; los pasados solo sirven
      // para calcular puntos cuando la fuente ya informa el resultado.
      const nearby = seasonEvents.filter(event => {
        const day = event.dateEvent || "";
        return day >= fromDay && day <= toDay;
      });
      return {
        upcoming: [...nearby, ...nextEvents].map(event => toMatch(event, competition)),
        past: pastEvents.map(event => toMatch(event, competition))
      };
    }));

    const upcomingById = new Map();
    const pastById = new Map();
    for (const group of all) {
      for (const match of group.upcoming) if (match.id) upcomingById.set(match.id, match);
      for (const match of group.past) if (match.id) pastById.set(match.id, match);
    }
    const matches = [...upcomingById.values()]
      .filter(match => {
        const kickoff = new Date(match.fechaInicio).getTime();
        return Number.isFinite(kickoff) &&
          kickoff > now.getTime() &&
          match.golesLocal === null &&
          match.golesVisitante === null;
      })
      .sort((a, b) => new Date(a.fechaInicio).getTime() - new Date(b.fechaInicio).getTime());

    const completed = [...pastById.values()]
      .filter(match => {
        const kickoff = new Date(match.fechaInicio).getTime();
        return Number.isFinite(kickoff) &&
          kickoff < now.getTime() &&
          Number.isInteger(match.golesLocal) &&
          Number.isInteger(match.golesVisitante);
      })
      .sort((a, b) => new Date(b.fechaInicio).getTime() - new Date(a.fechaInicio).getTime());

    return new Response(JSON.stringify({
      source: "TheSportsDB",
      updatedAt: new Date().toISOString(),
      results: matches.length,
      response: matches,
      completed
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, s-maxage=300, max-age=60"
      }
    });
  } catch (error) {
    return new Response(JSON.stringify({
      error: "No se pudieron consultar los partidos.",
      detail: String(error && error.message ? error.message : error)
    }), {
      status: 502,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }
};