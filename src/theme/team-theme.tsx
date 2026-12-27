import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { SPORTS, isSport, type Sport, type SportConfig } from '@/constants/sports';
import { getTeam, type Team } from '@/constants/teams';
import { accentFor, mix, readableOn } from '@/lib/color';

// v1 keys (hockey only). Read once to migrate.
const OLD_TEAM_KEY = 'favoriteTeam';
const OLD_PLAYERS_KEY = 'favoritePlayers';
const SPORT_KEY = 'sport';
const TEAMS_KEY = 'favoriteTeams';
const PLAYERS_KEY = 'favoritePlayersBySport';
const SCHEME_KEY = 'colorScheme';

type PerSport<T> = Partial<Record<Sport, T>>;

export type SchemePref = 'system' | 'light' | 'dark';

export type Palette = {
  dark: boolean;
  primary: string;
  secondary: string;
  /** Team color that is readable on `bg`. Use for highlights, links, tabs. */
  accent: string;
  /** Text color for content placed on `primary`. */
  onPrimary: string;
  bg: string;
  card: string;
  cardAlt: string;
  border: string;
  text: string;
  muted: string;
  live: string;
  win: string;
  loss: string;
  otl: string;
};

const NEUTRAL: Pick<Team, 'primary' | 'secondary'> = { primary: '#1F2A44', secondary: '#8A9BB8' };

export function buildPalette(team: Pick<Team, 'primary' | 'secondary'> | undefined, dark: boolean): Palette {
  const { primary, secondary } = team ?? NEUTRAL;
  // Tint the neutral surfaces slightly with the team color, so every screen "feels" like the team.
  const bg = dark ? mix(primary, '#05070a', 0.9) : mix(primary, '#ffffff', 0.95);
  const card = dark ? mix(primary, '#12151b', 0.82) : '#ffffff';
  return {
    dark,
    primary,
    secondary,
    accent: accentFor(card, [primary, secondary]),
    onPrimary: readableOn(primary),
    bg,
    card,
    cardAlt: dark ? mix(card, '#ffffff', 0.06) : mix(primary, '#ffffff', 0.9),
    border: dark ? mix(card, '#ffffff', 0.12) : mix(primary, '#ffffff', 0.85),
    text: dark ? '#F4F6FA' : '#11141A',
    muted: dark ? '#9AA3B2' : '#5E6675',
    live: '#E53935',
    win: dark ? '#4ADE80' : '#15803D',
    loss: dark ? '#F87171' : '#B91C1C',
    otl: dark ? '#FBBF24' : '#B45309',
  };
}

type Ctx = {
  ready: boolean;
  sport: Sport;
  sportConfig: SportConfig;
  /** Switch sport. Returns false if no team is saved for that sport yet. */
  setSport: (s: Sport) => boolean;
  /** The saved team for the current sport. */
  team: Team | undefined;
  /** Saved team abbreviation for each sport. */
  teams: PerSport<string>;
  setTeam: (sport: Sport, abbr: string) => void;
  colors: Palette;
  schemePref: SchemePref;
  setSchemePref: (p: SchemePref) => void;
  /** Favorite player ids for the current sport. */
  favoritePlayers: number[];
  toggleFavoritePlayer: (id: number) => void;
};

const TeamThemeContext = createContext<Ctx | null>(null);

const save = (key: string, value: unknown) => AsyncStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value)).catch(() => {});

export function TeamThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [ready, setReady] = useState(false);
  const [sport, setSportState] = useState<Sport>('nhl');
  const [teams, setTeams] = useState<PerSport<string>>({});
  const [schemePref, setSchemePrefState] = useState<SchemePref>('system');
  const [players, setPlayers] = useState<PerSport<number[]>>({});

  useEffect(() => {
    (async () => {
      try {
        const keys = [SPORT_KEY, TEAMS_KEY, PLAYERS_KEY, SCHEME_KEY, OLD_TEAM_KEY, OLD_PLAYERS_KEY];
        const v = Object.fromEntries(await AsyncStorage.multiGet(keys));
        const savedTeams: PerSport<string> = v[TEAMS_KEY] ? JSON.parse(v[TEAMS_KEY]) : {};
        const savedPlayers: PerSport<number[]> = v[PLAYERS_KEY] ? JSON.parse(v[PLAYERS_KEY]) : {};
        // Migrate the hockey-only settings from v1.
        if (v[OLD_TEAM_KEY] && !savedTeams.nhl) savedTeams.nhl = v[OLD_TEAM_KEY];
        if (v[OLD_PLAYERS_KEY] && !savedPlayers.nhl) savedPlayers.nhl = JSON.parse(v[OLD_PLAYERS_KEY]);
        setTeams(savedTeams);
        setPlayers(savedPlayers);
        if (isSport(v[SPORT_KEY])) setSportState(v[SPORT_KEY]);
        const s = v[SCHEME_KEY];
        if (s === 'light' || s === 'dark' || s === 'system') setSchemePrefState(s);
      } catch {
        // Storage failure is not fatal. The user picks a team again.
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const team = getTeam(sport, teams[sport]);
  const dark = schemePref === 'system' ? system === 'dark' : schemePref === 'dark';
  const colors = useMemo(() => buildPalette(team, dark), [team, dark]);
  const favoritePlayers = players[sport] ?? [];

  const value: Ctx = {
    ready,
    sport,
    sportConfig: SPORTS[sport],
    team,
    teams,
    colors,
    schemePref,
    favoritePlayers,
    setSport: (s) => {
      if (!teams[s]) return false;
      setSportState(s);
      save(SPORT_KEY, s);
      return true;
    },
    setTeam: (s, abbr) => {
      const next = { ...teams, [s]: abbr };
      setTeams(next);
      setSportState(s);
      save(TEAMS_KEY, next);
      save(SPORT_KEY, s);
    },
    setSchemePref: (p) => {
      setSchemePrefState(p);
      save(SCHEME_KEY, p);
    },
    toggleFavoritePlayer: (id) => {
      setPlayers((prev) => {
        const list = prev[sport] ?? [];
        const next = { ...prev, [sport]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] };
        save(PLAYERS_KEY, next);
        return next;
      });
    },
  };

  return <TeamThemeContext.Provider value={value}>{children}</TeamThemeContext.Provider>;
}

export function useTeamTheme(): Ctx {
  const ctx = useContext(TeamThemeContext);
  if (!ctx) throw new Error('useTeamTheme must be used inside TeamThemeProvider');
  return ctx;
}

export function useColors(): Palette {
  return useTeamTheme().colors;
}

export function useSport(): Sport {
  return useTeamTheme().sport;
}
