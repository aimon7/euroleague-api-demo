import type { Page } from "@playwright/test"

// Deterministic stand-ins for the live EuroLeague endpoints. The live API is
// called straight from the browser and rate-limits (429) under CI concurrency,
// so any assertion that waits for real rows to render is a coin flip. Routing
// and search-param behaviour does not need real data: those specs serve these
// fixtures instead, and the live smoke specs stay on the real API.

export const FIXTURE_SEASON = 2025
export const FIXTURE_CLUB_CODE = "OLY"

const SEASON_CODE = `E${FIXTURE_SEASON}`
const SEASON_REF = { code: SEASON_CODE, name: "2025-26", year: FIXTURE_SEASON }

interface FixtureClub {
  code: string
  name: string
}

// 18 clubs so standings assertions on "more than 10 rows" stay meaningful.
const CLUBS: FixtureClub[] = [
  { code: "OLY", name: "Olympiacos Piraeus" },
  { code: "PAN", name: "Panathinaikos Athens" },
  { code: "MAD", name: "Real Madrid" },
  { code: "BAR", name: "FC Barcelona" },
  { code: "IST", name: "Anadolu Efes Istanbul" },
  { code: "ULK", name: "Fenerbahce Istanbul" },
  { code: "MIL", name: "Olimpia Milan" },
  { code: "VIR", name: "Virtus Bologna" },
  { code: "MUN", name: "Bayern Munich" },
  { code: "BER", name: "Alba Berlin" },
  { code: "ASV", name: "LDLC ASVEL Villeurbanne" },
  { code: "MCO", name: "AS Monaco" },
  { code: "PAR", name: "Paris Basketball" },
  { code: "RED", name: "Crvena Zvezda Belgrade" },
  { code: "PRS", name: "Partizan Belgrade" },
  { code: "TEL", name: "Maccabi Tel Aviv" },
  { code: "ZAL", name: "Zalgiris Kaunas" },
  { code: "BAS", name: "Baskonia Vitoria-Gasteiz" },
]

const clubRef = (club: FixtureClub) => ({
  code: club.code,
  name: club.name,
  abbreviatedName: club.code,
  images: { crest: null, headshot: null, action: null },
})

function seasons() {
  return [SEASON_REF, { code: "E2024", name: "2024-25", year: 2024 }]
}

function clubs() {
  return CLUBS.map((club) => ({ ...clubRef(club), isVirtual: false }))
}

function clubDetail(code: string) {
  const match = CLUBS.find((entry) => entry.code === code) ?? {
    code,
    name: code,
  }
  return { ...clubRef(match), isVirtual: false }
}

// Rounds 1-10, all already played, so `latestPlayedRound` resolves to 10 and
// the standings query becomes enabled without waiting on wall-clock dates.
function rounds() {
  return Array.from({ length: 10 }, (_, index) => {
    const round = index + 1
    const date = new Date(Date.UTC(2025, 9, 1 + index)).toISOString()
    return {
      name: `Round ${round}`,
      round,
      phaseTypeCode: "RS",
      seasonCode: SEASON_CODE,
      minGameStartDate: date,
      maxGameStartDate: date,
    }
  })
}

function standings() {
  return CLUBS.map((entry, index) => {
    const wins = CLUBS.length - index
    const losses = 10 - wins > 0 ? 10 - wins : 0
    return {
      position: index + 1,
      club: clubRef(entry),
      gamesPlayed: wins + losses,
      gamesWon: wins,
      gamesLost: losses,
      winPercentage: (wins / Math.max(wins + losses, 1)) * 100,
      pointsFor: 800 + wins * 5,
      pointsAgainst: 800 - wins * 3,
      pointsDifference: wins * 8,
      homeRecord: `${wins}-${losses}`,
      awayRecord: `${losses}-${wins}`,
    }
  })
}

// Intentionally not in name order, so a name-sorted assertion is meaningful.
const ROSTER_PLAYERS: Array<{ name: string; dorsal: string; positionName: string }> = [
  { name: "Marco Venturi", dorsal: "7", positionName: "Guard" },
  { name: "Aleksa Novak", dorsal: "12", positionName: "Forward" },
  { name: "Tomas Berger", dorsal: "3", positionName: "Center" },
  { name: "Elias Roux", dorsal: "21", positionName: "Guard" },
  { name: "Nikos Andreou", dorsal: "9", positionName: "Forward" },
  { name: "Samuel Okoye", dorsal: "44", positionName: "Center" },
  { name: "Jonas Lindqvist", dorsal: "5", positionName: "Guard" },
  { name: "Pau Ferrer", dorsal: "17", positionName: "Forward" },
  { name: "Ivan Petrov", dorsal: "8", positionName: "Guard" },
  { name: "Dario Costa", dorsal: "30", positionName: "Forward" },
  { name: "Henri Dubois", dorsal: "11", positionName: "Center" },
  { name: "Karim Haddad", dorsal: "23", positionName: "Guard" },
]

const ROSTER_STAFF = [{ name: "Viktor Ilic", typeName: "Head_Coach", type: "HC" }]

const playerCode = (index: number) => `P${String(index + 1).padStart(5, "0")}`

const FIXTURE_PLAYER_CODE = playerCode(0)

function registration(personCode: string, clubCode: string) {
  const index = ROSTER_PLAYERS.findIndex((_, i) => playerCode(i) === personCode)
  const player = ROSTER_PLAYERS[index] ?? {
    name: "Fixture Player",
    dorsal: "0",
    positionName: "Guard",
  }

  return {
    active: true,
    club: clubRef(
      CLUBS.find((entry) => entry.code === clubCode) ?? {
        code: clubCode,
        name: clubCode,
      },
    ),
    dorsal: player.dorsal,
    order: index + 1,
    person: {
      code: personCode,
      name: player.name,
      passportName: player.name.split(" ")[0],
      passportSurname: player.name.split(" ").slice(1).join(" "),
      birthDate: "1996-04-18",
      height: 196,
      weight: 92,
      images: { crest: null, headshot: null, action: null },
    },
    positionName: player.positionName,
    season: SEASON_REF,
    type: "J",
    typeName: "Player",
  }
}

function roster(clubCode: string) {
  const home = clubRef(
    CLUBS.find((entry) => entry.code === clubCode) ?? { code: clubCode, name: clubCode },
  )

  const staff = ROSTER_STAFF.map((member, index) => ({
    active: true,
    club: home,
    order: ROSTER_PLAYERS.length + index + 1,
    person: {
      code: `S${String(index + 1).padStart(5, "0")}`,
      name: member.name,
      images: { crest: null, headshot: null, action: null },
    },
    season: SEASON_REF,
    type: member.type,
    typeName: member.typeName,
  }))

  return [
    ...ROSTER_PLAYERS.map((_, index) => registration(playerCode(index), clubCode)),
    ...staff,
  ]
}

const FIXTURE_GAME_COUNT = 6

/** One box-score line; varied per game so the trend charts have a real shape. */
function statsLine(game: number, gamesPlayed = 1) {
  const scale = gamesPlayed
  const points = 12 + (game % 5) * 3
  return {
    gamesPlayed,
    gamesStarted: gamesPlayed,
    timePlayed: 1500 * scale,
    points: points * scale,
    fieldGoalsMade2: 3 * scale,
    fieldGoalsAttempted2: 6 * scale,
    fieldGoalsMade3: 2 * scale,
    fieldGoalsAttempted3: 5 * scale,
    fieldGoalsMadeTotal: 5 * scale,
    fieldGoalsAttemptedTotal: 11 * scale,
    freeThrowsMade: 2 * scale,
    freeThrowsAttempted: 3 * scale,
    offensiveRebounds: 1 * scale,
    defensiveRebounds: 3 * scale,
    totalRebounds: 4 * scale,
    assistances: 3 * scale,
    steals: 1 * scale,
    turnovers: 2 * scale,
    blocksFavour: 1 * scale,
    blocksAgainst: 0,
    foulsCommited: 2 * scale,
    foulsReceived: 3 * scale,
    plusMinus: ((game % 3) - 1) * 6,
    valuation: (points + 6) * scale,
  }
}

function personStats() {
  const home = clubRef(CLUBS[0])

  return {
    accumulated: statsLine(0, FIXTURE_GAME_COUNT),
    averagePerGame: statsLine(0),
    games: Array.from({ length: FIXTURE_GAME_COUNT }, (_, index) => ({
      playerClubCode: CLUBS[0].code,
      game: {
        gameCode: 100 + index,
        round: index + 1,
        roundName: `Round ${index + 1}`,
        played: true,
        date: new Date(Date.UTC(2025, 9, 1 + index)).toISOString(),
        utcDate: new Date(Date.UTC(2025, 9, 1 + index)).toISOString(),
        local: { club: home, score: 80 + index },
        road: { club: clubRef(CLUBS[index + 1]), score: 75 + index },
        season: SEASON_REF,
        phaseType: { code: "RS", name: "Regular Season" },
      },
      stats: statsLine(index),
    })),
  }
}

/** Season totals shared by the team and player statistics endpoints. */
function statTotals(games: number, scale: number) {
  return {
    gamesPlayed: games,
    minutesPlayed: 200 * games * scale,
    pointsScored: Math.round(82 * games * scale),
    twoPointersMade: Math.round(20 * games * scale),
    twoPointersAttempted: Math.round(36 * games * scale),
    threePointersMade: Math.round(9 * games * scale),
    threePointersAttempted: Math.round(25 * games * scale),
    freeThrowsMade: Math.round(14 * games * scale),
    freeThrowsAttempted: Math.round(18 * games * scale),
    offensiveRebounds: Math.round(8 * games * scale),
    defensiveRebounds: Math.round(24 * games * scale),
    totalRebounds: Math.round(32 * games * scale),
    assists: Math.round(17 * games * scale),
    steals: Math.round(6 * games * scale),
    turnovers: Math.round(11 * games * scale),
    blocks: Math.round(3 * games * scale),
    foulsCommited: Math.round(19 * games * scale),
    pir: Math.round(95 * games * scale),
  }
}

function opponentStatTotals(games: number, scale: number) {
  return {
    ...statTotals(games, scale),
    pointsScored: Math.round(78 * games * scale),
    twoPointersMade: Math.round(18 * games * scale),
    twoPointersAttempted: Math.round(35 * games * scale),
    threePointersMade: Math.round(8 * games * scale),
    threePointersAttempted: Math.round(24 * games * scale),
    freeThrowsMade: Math.round(12 * games * scale),
    freeThrowsAttempted: Math.round(16 * games * scale),
    offensiveRebounds: Math.round(7 * games * scale),
    defensiveRebounds: Math.round(22 * games * scale),
    totalRebounds: Math.round(29 * games * scale),
    turnovers: Math.round(13 * games * scale),
  }
}

function teamStats(type: string) {
  const normalizedType = type.toLowerCase()

  return CLUBS.map((entry, index) => {
    const scale = 1 - index * 0.01
    const base = {
      teamRanking: index + 1,
      team: clubRef(entry),
      ...(normalizedType === "opponentstraditional"
        ? opponentStatTotals(FIXTURE_GAME_COUNT, scale)
        : statTotals(FIXTURE_GAME_COUNT, scale)),
    }

    if (normalizedType === "advanced" || normalizedType === "opponentsadvanced") {
      const opponentProfile = normalizedType === "opponentsadvanced"
      return {
        ...base,
        effectiveFieldGoalPercentage: `${(opponentProfile ? 49.8 : 55) - index * 0.2}%`,
        trueShootingPercentage: `${(opponentProfile ? 54.2 : 59.4) - index * 0.2}%`,
        offensiveReboundsPercentage: `${(opponentProfile ? 24.5 : 28) + index * 0.2}%`,
        defensiveReboundsPercentage: `${(opponentProfile ? 68.2 : 72.5) - index * 0.1}%`,
        reboundsPercentage: `${(opponentProfile ? 47.5 : 51) - index * 0.1}%`,
        freeThrowsRate: `${(opponentProfile ? 27 : 40) - index * 0.5}%`,
        assistsToTurnoversRatio: (opponentProfile ? 1.21 : 1.55) - index * 0.01,
        assistsRatio: `${(opponentProfile ? 17.8 : 20.4) - index * 0.1}%`,
        turnoversRatio: `${(opponentProfile ? 15.2 : 12.8) + index * 0.1}%`,
        twoPointRate: `${(opponentProfile ? 58 : 56) - index * 0.2}%`,
        threePointRate: `${(opponentProfile ? 42 : 44) + index * 0.2}%`,
        pointsFromTwoPointersPercentage: `${(opponentProfile ? 51 : 49) - index * 0.1}%`,
        pointsFromThreePointersPercentage: `${(opponentProfile ? 31 : 33) + index * 0.1}%`,
        pointsFromFreeThrowsPercentage: "18%",
      }
    }

    return base
  })
}

function playerStats(type: string) {
  const normalizedType = type.toLowerCase()

  return ROSTER_PLAYERS.map((player, index) => {
    const base = {
      playerRanking: index + 1,
      player: {
        code: playerCode(index),
        name: player.name,
        team: clubRef(CLUBS[0]),
        images: { crest: null, headshot: null, action: null },
      },
      ...statTotals(FIXTURE_GAME_COUNT, 0.2 - index * 0.01),
    }

    if (normalizedType === "misc") {
      return {
        ...base,
        gamesStarted: Math.max(FIXTURE_GAME_COUNT - index, 0),
        wins: Math.max(4 - index, 0),
        losses: Math.min(2 + index, FIXTURE_GAME_COUNT),
        doubleDoubles: index % 4,
        tripleDoubles: index % 7 === 0 ? 1 : 0,
      }
    }

    if (normalizedType === "advanced") {
      return {
        ...base,
        effectiveFieldGoalPercentage: `${55 - index}%`,
        trueShootingPercentage: `${60 - index}%`,
        offensiveReboundsPercentage: `${8 + index}%`,
        defensiveReboundsPercentage: `${18 + index}%`,
        freeThrowsRate: `${40 - index}%`,
        assistsToTurnoversRatio: 1.5 - index * 0.05,
      }
    }

    if (normalizedType === "scoring") {
      return {
        ...base,
        twoPointAttemptsShare: `${22 - index * 0.5}%`,
        threePointAttemptsShare: `${16.1 - index * 0.4}%`,
        freeThrowsAttemptsShare: `${19 - index * 0.3}%`,
        twoPointersMadeShare: `${22.6 - index * 0.5}%`,
        threePointersMadeShare: `${18.2 - index * 0.4}%`,
        freeThrowsMadeShare: `${21.7 - index * 0.3}%`,
        twoPointRate: `${63.7 - index * 0.5}%`,
        threePointRate: `${36.3 + index * 0.5}%`,
        pointsFromTwoPointersPercentage: `${50.8 - index * 0.5}%`,
        pointsFromThreePointersPercentage: `${28.4 + index * 0.2}%`,
        pointsFromFreeThrowsPercentage: `${20.8 + index * 0.3}%`,
      }
    }

    return base
  })
}

const SHOTS_PER_GAME = 20

// A handful of made and missed field goals around the fixture player's court.
function gameShots() {
  return Array.from({ length: SHOTS_PER_GAME }, (_, index) => {
    const three = index % 3 === 0
    const made = index % 2 === 0
    return {
      idPlayer: FIXTURE_PLAYER_CODE,
      idAction: `${three ? "3FG" : "2FG"}${made ? "M" : "A"}`,
      points: made ? (three ? 3 : 2) : 0,
      zone: three ? "G" : "B",
      coordX: -600 + index * 60,
      coordY: three ? 700 - index * 10 : 120 + index * 15,
    }
  })
}

const ROUTES: Array<{ pattern: RegExp; body: (match: RegExpMatchArray) => unknown }> = [
  { pattern: /^\/v2\/seasons$/, body: seasons },
  { pattern: /^\/v2\/seasons\/[^/]+\/clubs$/, body: clubs },
  { pattern: /^\/v2\/seasons\/[^/]+\/clubs\/([^/]+)\/people$/, body: (m) => roster(m[1]) },
  { pattern: /^\/v2\/seasons\/[^/]+\/clubs\/([^/]+)$/, body: (m) => clubDetail(m[1]) },
  { pattern: /^\/v2\/seasons\/[^/]+\/rounds$/, body: rounds },
  { pattern: /^\/v3\/seasons\/[^/]+\/rounds\/\d+\/[a-z]+standings$/, body: standings },
  { pattern: /^\/v2\/(?:seasons\/[^/]+\/)?people\/[^/]+\/stats$/, body: personStats },
  {
    pattern: /^\/v2\/(?:seasons\/[^/]+\/)?people\/([^/]+)$/,
    body: (m) => [registration(m[1], FIXTURE_CLUB_CODE)],
  },
  {
    pattern: /^\/v3\/statistics\/teams\/([A-Za-z]+)$/,
    body: (m) => teamStats(m[1]),
  },
  { pattern: /^\/v3\/statistics\/players\/([A-Za-z]+)$/, body: (m) => playerStats(m[1]) },
  { pattern: /^\/api\/Points$/, body: gameShots },
]

/**
 * Serve fixture payloads for every EuroLeague API call the page makes — both the
 * REST hosts and the live Points feed, so a spec never depends on the upstream
 * being reachable. Endpoints without a fixture resolve to an empty collection,
 * which renders the matching panel's empty state; the unmatched path is logged
 * so a new SDK call shows up as a gap instead of silently rendering nothing.
 */
export async function mockEuroleagueApi(page: Page): Promise<void> {
  await page.route(/euroleague\.net\//, async (route) => {
    const { pathname } = new URL(route.request().url())
    // The SDK scopes every path by competition (`/v2/competitions/E/seasons/…`);
    // fixtures are competition-agnostic, so match on the rest of the path.
    const endpoint = pathname.replace(/\/competitions\/[^/]+/, "")

    for (const { pattern, body } of ROUTES) {
      const match = endpoint.match(pattern)
      if (match) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(body(match)),
        })
        return
      }
    }

    console.warn(`[euroleague fixtures] no fixture for ${endpoint}; serving []`)
    await route.fulfill({ status: 200, contentType: "application/json", body: "[]" })
  })
}

/** Player names as the roster fixture returns them, in API order. */
export const FIXTURE_PLAYER_NAMES = ROSTER_PLAYERS.map((player) => player.name)

/** Clubs in the fixture season — the expected standings row count. */
export const FIXTURE_CLUB_COUNT = CLUBS.length

export const FIXTURE_CLUB_NAME = CLUBS[0].name

/** A roster player any `/player/:personCode` fixture request resolves to. */
export const FIXTURE_PLAYER = {
  code: FIXTURE_PLAYER_CODE,
  name: ROSTER_PLAYERS[0].name,
}

/** The shot-chart caption once every fixture game feed has loaded. */
export const FIXTURE_SHOT_COUNT_LABEL = `${SHOTS_PER_GAME * FIXTURE_GAME_COUNT} shots`
