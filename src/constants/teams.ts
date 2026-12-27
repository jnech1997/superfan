/**
 * Static data for every team in the four leagues.
 * - `abbr` is the abbreviation the sport's main API uses (NHL API for hockey, ESPN for the rest).
 *   Abbreviations repeat across sports (MIN, NYR...), so always look a team up with its sport.
 * - `espnId` / `espnAbbr` are used for ESPN data (news, injuries, transactions, and all non-hockey data).
 * - Colors are the teams' primary/secondary colors. They are facts, not artwork.
 *   NFL, NBA, and MLB rows were generated from ESPN's public team list.
 */
import type { Sport } from './sports';

export type Team = {
  sport: Sport;
  abbr: string;
  name: string;
  short: string;
  espnId: string;
  espnAbbr: string;
  /** NHL only: slug for nhl.com links. */
  nhlSlug?: string;
  conference: string;
  division: string;
  primary: string;
  secondary: string;
};

export const NHL_TEAMS: Team[] = [
  { sport: 'nhl', abbr: 'ANA', name: 'Anaheim Ducks', short: 'Ducks', espnId: '25', espnAbbr: 'ana', nhlSlug: 'ducks', conference: 'West', division: 'Pacific', primary: '#F47A38', secondary: '#B9975B' },
  { sport: 'nhl', abbr: 'BOS', name: 'Boston Bruins', short: 'Bruins', espnId: '1', espnAbbr: 'bos', nhlSlug: 'bruins', conference: 'East', division: 'Atlantic', primary: '#111111', secondary: '#FFB81C' },
  { sport: 'nhl', abbr: 'BUF', name: 'Buffalo Sabres', short: 'Sabres', espnId: '2', espnAbbr: 'buf', nhlSlug: 'sabres', conference: 'East', division: 'Atlantic', primary: '#003087', secondary: '#FFB81C' },
  { sport: 'nhl', abbr: 'CGY', name: 'Calgary Flames', short: 'Flames', espnId: '3', espnAbbr: 'cgy', nhlSlug: 'flames', conference: 'West', division: 'Pacific', primary: '#C8102E', secondary: '#F1BE48' },
  { sport: 'nhl', abbr: 'CAR', name: 'Carolina Hurricanes', short: 'Hurricanes', espnId: '7', espnAbbr: 'car', nhlSlug: 'hurricanes', conference: 'East', division: 'Metropolitan', primary: '#CE1126', secondary: '#A4A9AD' },
  { sport: 'nhl', abbr: 'CHI', name: 'Chicago Blackhawks', short: 'Blackhawks', espnId: '4', espnAbbr: 'chi', nhlSlug: 'blackhawks', conference: 'West', division: 'Central', primary: '#CF0A2C', secondary: '#FFD100' },
  { sport: 'nhl', abbr: 'COL', name: 'Colorado Avalanche', short: 'Avalanche', espnId: '17', espnAbbr: 'col', nhlSlug: 'avalanche', conference: 'West', division: 'Central', primary: '#6F263D', secondary: '#236192' },
  { sport: 'nhl', abbr: 'CBJ', name: 'Columbus Blue Jackets', short: 'Blue Jackets', espnId: '29', espnAbbr: 'cbj', nhlSlug: 'bluejackets', conference: 'East', division: 'Metropolitan', primary: '#002654', secondary: '#CE1126' },
  { sport: 'nhl', abbr: 'DAL', name: 'Dallas Stars', short: 'Stars', espnId: '9', espnAbbr: 'dal', nhlSlug: 'stars', conference: 'West', division: 'Central', primary: '#006847', secondary: '#8F8F8C' },
  { sport: 'nhl', abbr: 'DET', name: 'Detroit Red Wings', short: 'Red Wings', espnId: '5', espnAbbr: 'det', nhlSlug: 'redwings', conference: 'East', division: 'Atlantic', primary: '#CE1126', secondary: '#FFFFFF' },
  { sport: 'nhl', abbr: 'EDM', name: 'Edmonton Oilers', short: 'Oilers', espnId: '6', espnAbbr: 'edm', nhlSlug: 'oilers', conference: 'West', division: 'Pacific', primary: '#041E42', secondary: '#FF4C00' },
  { sport: 'nhl', abbr: 'FLA', name: 'Florida Panthers', short: 'Panthers', espnId: '26', espnAbbr: 'fla', nhlSlug: 'panthers', conference: 'East', division: 'Atlantic', primary: '#C8102E', secondary: '#B9975B' },
  { sport: 'nhl', abbr: 'LAK', name: 'Los Angeles Kings', short: 'Kings', espnId: '8', espnAbbr: 'la', nhlSlug: 'kings', conference: 'West', division: 'Pacific', primary: '#111111', secondary: '#A2AAAD' },
  { sport: 'nhl', abbr: 'MIN', name: 'Minnesota Wild', short: 'Wild', espnId: '30', espnAbbr: 'min', nhlSlug: 'wild', conference: 'West', division: 'Central', primary: '#154734', secondary: '#A6192E' },
  { sport: 'nhl', abbr: 'MTL', name: 'Montréal Canadiens', short: 'Canadiens', espnId: '10', espnAbbr: 'mtl', nhlSlug: 'canadiens', conference: 'East', division: 'Atlantic', primary: '#AF1E2D', secondary: '#192168' },
  { sport: 'nhl', abbr: 'NSH', name: 'Nashville Predators', short: 'Predators', espnId: '27', espnAbbr: 'nsh', nhlSlug: 'predators', conference: 'West', division: 'Central', primary: '#FFB81C', secondary: '#041E42' },
  { sport: 'nhl', abbr: 'NJD', name: 'New Jersey Devils', short: 'Devils', espnId: '11', espnAbbr: 'nj', nhlSlug: 'devils', conference: 'East', division: 'Metropolitan', primary: '#CE1126', secondary: '#111111' },
  { sport: 'nhl', abbr: 'NYI', name: 'New York Islanders', short: 'Islanders', espnId: '12', espnAbbr: 'nyi', nhlSlug: 'islanders', conference: 'East', division: 'Metropolitan', primary: '#00539B', secondary: '#F47D30' },
  { sport: 'nhl', abbr: 'NYR', name: 'New York Rangers', short: 'Rangers', espnId: '13', espnAbbr: 'nyr', nhlSlug: 'rangers', conference: 'East', division: 'Metropolitan', primary: '#0038A8', secondary: '#CE1126' },
  { sport: 'nhl', abbr: 'OTT', name: 'Ottawa Senators', short: 'Senators', espnId: '14', espnAbbr: 'ott', nhlSlug: 'senators', conference: 'East', division: 'Atlantic', primary: '#DA1A32', secondary: '#B79257' },
  { sport: 'nhl', abbr: 'PHI', name: 'Philadelphia Flyers', short: 'Flyers', espnId: '15', espnAbbr: 'phi', nhlSlug: 'flyers', conference: 'East', division: 'Metropolitan', primary: '#F74902', secondary: '#111111' },
  { sport: 'nhl', abbr: 'PIT', name: 'Pittsburgh Penguins', short: 'Penguins', espnId: '16', espnAbbr: 'pit', nhlSlug: 'penguins', conference: 'East', division: 'Metropolitan', primary: '#111111', secondary: '#FCB514' },
  { sport: 'nhl', abbr: 'SJS', name: 'San Jose Sharks', short: 'Sharks', espnId: '18', espnAbbr: 'sj', nhlSlug: 'sharks', conference: 'West', division: 'Pacific', primary: '#006D75', secondary: '#EA7200' },
  { sport: 'nhl', abbr: 'SEA', name: 'Seattle Kraken', short: 'Kraken', espnId: '124292', espnAbbr: 'sea', nhlSlug: 'kraken', conference: 'West', division: 'Pacific', primary: '#001628', secondary: '#99D9D9' },
  { sport: 'nhl', abbr: 'STL', name: 'St. Louis Blues', short: 'Blues', espnId: '19', espnAbbr: 'stl', nhlSlug: 'blues', conference: 'West', division: 'Central', primary: '#002F87', secondary: '#FCB514' },
  { sport: 'nhl', abbr: 'TBL', name: 'Tampa Bay Lightning', short: 'Lightning', espnId: '20', espnAbbr: 'tb', nhlSlug: 'lightning', conference: 'East', division: 'Atlantic', primary: '#002868', secondary: '#FFFFFF' },
  { sport: 'nhl', abbr: 'TOR', name: 'Toronto Maple Leafs', short: 'Maple Leafs', espnId: '21', espnAbbr: 'tor', nhlSlug: 'mapleleafs', conference: 'East', division: 'Atlantic', primary: '#00205B', secondary: '#FFFFFF' },
  { sport: 'nhl', abbr: 'UTA', name: 'Utah Mammoth', short: 'Mammoth', espnId: '129764', espnAbbr: 'utah', nhlSlug: 'utah', conference: 'West', division: 'Central', primary: '#0B0B0B', secondary: '#71AFE5' },
  { sport: 'nhl', abbr: 'VAN', name: 'Vancouver Canucks', short: 'Canucks', espnId: '22', espnAbbr: 'van', nhlSlug: 'canucks', conference: 'West', division: 'Pacific', primary: '#00205B', secondary: '#00843D' },
  { sport: 'nhl', abbr: 'VGK', name: 'Vegas Golden Knights', short: 'Golden Knights', espnId: '37', espnAbbr: 'vgk', nhlSlug: 'goldenknights', conference: 'West', division: 'Pacific', primary: '#333F42', secondary: '#B4975A' },
  { sport: 'nhl', abbr: 'WSH', name: 'Washington Capitals', short: 'Capitals', espnId: '23', espnAbbr: 'wsh', nhlSlug: 'capitals', conference: 'East', division: 'Metropolitan', primary: '#C8102E', secondary: '#041E42' },
  { sport: 'nhl', abbr: 'WPG', name: 'Winnipeg Jets', short: 'Jets', espnId: '28', espnAbbr: 'wpg', nhlSlug: 'jets', conference: 'West', division: 'Central', primary: '#041E42', secondary: '#7BAFD4' },
];

export const NFL_TEAMS: Team[] = [
  { sport: 'nfl', abbr: 'ARI', name: "Arizona Cardinals", short: "Cardinals", espnId: '22', espnAbbr: 'ari', conference: 'NFC', division: "NFC West", primary: '#A40227', secondary: '#FFFFFF' },
  { sport: 'nfl', abbr: 'ATL', name: "Atlanta Falcons", short: "Falcons", espnId: '1', espnAbbr: 'atl', conference: 'NFC', division: "NFC South", primary: '#A71930', secondary: '#000000' },
  { sport: 'nfl', abbr: 'BAL', name: "Baltimore Ravens", short: "Ravens", espnId: '33', espnAbbr: 'bal', conference: 'AFC', division: "AFC North", primary: '#29126F', secondary: '#000000' },
  { sport: 'nfl', abbr: 'BUF', name: "Buffalo Bills", short: "Bills", espnId: '2', espnAbbr: 'buf', conference: 'AFC', division: "AFC East", primary: '#00338D', secondary: '#D50A0A' },
  { sport: 'nfl', abbr: 'CAR', name: "Carolina Panthers", short: "Panthers", espnId: '29', espnAbbr: 'car', conference: 'NFC', division: "NFC South", primary: '#0085CA', secondary: '#000000' },
  { sport: 'nfl', abbr: 'CHI', name: "Chicago Bears", short: "Bears", espnId: '3', espnAbbr: 'chi', conference: 'NFC', division: "NFC North", primary: '#0B1C3A', secondary: '#E64100' },
  { sport: 'nfl', abbr: 'CIN', name: "Cincinnati Bengals", short: "Bengals", espnId: '4', espnAbbr: 'cin', conference: 'AFC', division: "AFC North", primary: '#FB4F14', secondary: '#000000' },
  { sport: 'nfl', abbr: 'CLE', name: "Cleveland Browns", short: "Browns", espnId: '5', espnAbbr: 'cle', conference: 'AFC', division: "AFC North", primary: '#472A08', secondary: '#FF3C00' },
  { sport: 'nfl', abbr: 'DAL', name: "Dallas Cowboys", short: "Cowboys", espnId: '6', espnAbbr: 'dal', conference: 'NFC', division: "NFC East", primary: '#002A5C', secondary: '#B0B7BC' },
  { sport: 'nfl', abbr: 'DEN', name: "Denver Broncos", short: "Broncos", espnId: '7', espnAbbr: 'den', conference: 'AFC', division: "AFC West", primary: '#0A2343', secondary: '#FC4C02' },
  { sport: 'nfl', abbr: 'DET', name: "Detroit Lions", short: "Lions", espnId: '8', espnAbbr: 'det', conference: 'NFC', division: "NFC North", primary: '#0076B6', secondary: '#BBBBBB' },
  { sport: 'nfl', abbr: 'GB', name: "Green Bay Packers", short: "Packers", espnId: '9', espnAbbr: 'gb', conference: 'NFC', division: "NFC North", primary: '#204E32', secondary: '#FFB612' },
  { sport: 'nfl', abbr: 'HOU', name: "Houston Texans", short: "Texans", espnId: '34', espnAbbr: 'hou', conference: 'AFC', division: "AFC South", primary: '#021018', secondary: '#EB0028' },
  { sport: 'nfl', abbr: 'IND', name: "Indianapolis Colts", short: "Colts", espnId: '11', espnAbbr: 'ind', conference: 'AFC', division: "AFC South", primary: '#003B75', secondary: '#FFFFFF' },
  { sport: 'nfl', abbr: 'JAX', name: "Jacksonville Jaguars", short: "Jaguars", espnId: '30', espnAbbr: 'jax', conference: 'AFC', division: "AFC South", primary: '#007487', secondary: '#D7A22A' },
  { sport: 'nfl', abbr: 'KC', name: "Kansas City Chiefs", short: "Chiefs", espnId: '12', espnAbbr: 'kc', conference: 'AFC', division: "AFC West", primary: '#E31837', secondary: '#FFB612' },
  { sport: 'nfl', abbr: 'LV', name: "Las Vegas Raiders", short: "Raiders", espnId: '13', espnAbbr: 'lv', conference: 'AFC', division: "AFC West", primary: '#000000', secondary: '#A5ACAF' },
  { sport: 'nfl', abbr: 'LAC', name: "Los Angeles Chargers", short: "Chargers", espnId: '24', espnAbbr: 'lac', conference: 'AFC', division: "AFC West", primary: '#0080C6', secondary: '#FFC20E' },
  { sport: 'nfl', abbr: 'LAR', name: "Los Angeles Rams", short: "Rams", espnId: '14', espnAbbr: 'lar', conference: 'NFC', division: "NFC West", primary: '#003594', secondary: '#FFD100' },
  { sport: 'nfl', abbr: 'MIA', name: "Miami Dolphins", short: "Dolphins", espnId: '15', espnAbbr: 'mia', conference: 'AFC', division: "AFC East", primary: '#008E97', secondary: '#FC4C02' },
  { sport: 'nfl', abbr: 'MIN', name: "Minnesota Vikings", short: "Vikings", espnId: '16', espnAbbr: 'min', conference: 'NFC', division: "NFC North", primary: '#4F2683', secondary: '#FFC62F' },
  { sport: 'nfl', abbr: 'NE', name: "New England Patriots", short: "Patriots", espnId: '17', espnAbbr: 'ne', conference: 'AFC', division: "AFC East", primary: '#002A5C', secondary: '#C60C30' },
  { sport: 'nfl', abbr: 'NO', name: "New Orleans Saints", short: "Saints", espnId: '18', espnAbbr: 'no', conference: 'NFC', division: "NFC South", primary: '#D3BC8D', secondary: '#000000' },
  { sport: 'nfl', abbr: 'NYG', name: "New York Giants", short: "Giants", espnId: '19', espnAbbr: 'nyg', conference: 'NFC', division: "NFC East", primary: '#003C7F', secondary: '#C9243F' },
  { sport: 'nfl', abbr: 'NYJ', name: "New York Jets", short: "Jets", espnId: '20', espnAbbr: 'nyj', conference: 'AFC', division: "AFC East", primary: '#115740', secondary: '#FFFFFF' },
  { sport: 'nfl', abbr: 'PHI', name: "Philadelphia Eagles", short: "Eagles", espnId: '21', espnAbbr: 'phi', conference: 'NFC', division: "NFC East", primary: '#06424D', secondary: '#000000' },
  { sport: 'nfl', abbr: 'PIT', name: "Pittsburgh Steelers", short: "Steelers", espnId: '23', espnAbbr: 'pit', conference: 'AFC', division: "AFC North", primary: '#000000', secondary: '#FFB612' },
  { sport: 'nfl', abbr: 'SF', name: "San Francisco 49ers", short: "49ers", espnId: '25', espnAbbr: 'sf', conference: 'NFC', division: "NFC West", primary: '#AA0000', secondary: '#B3995D' },
  { sport: 'nfl', abbr: 'SEA', name: "Seattle Seahawks", short: "Seahawks", espnId: '26', espnAbbr: 'sea', conference: 'NFC', division: "NFC West", primary: '#002A5C', secondary: '#69BE28' },
  { sport: 'nfl', abbr: 'TB', name: "Tampa Bay Buccaneers", short: "Buccaneers", espnId: '27', espnAbbr: 'tb', conference: 'NFC', division: "NFC South", primary: '#BD1C36', secondary: '#3E3A35' },
  { sport: 'nfl', abbr: 'TEN', name: "Tennessee Titans", short: "Titans", espnId: '10', espnAbbr: 'ten', conference: 'AFC', division: "AFC South", primary: '#4495D2', secondary: '#001532' },
  { sport: 'nfl', abbr: 'WSH', name: "Washington Commanders", short: "Commanders", espnId: '28', espnAbbr: 'wsh', conference: 'NFC', division: "NFC East", primary: '#5A1414', secondary: '#FFB612' },
];

export const NBA_TEAMS: Team[] = [
  { sport: 'nba', abbr: 'ATL', name: "Atlanta Hawks", short: "Hawks", espnId: '1', espnAbbr: 'atl', conference: 'East', division: "Southeast", primary: '#C8102E', secondary: '#FDB927' },
  { sport: 'nba', abbr: 'BOS', name: "Boston Celtics", short: "Celtics", espnId: '2', espnAbbr: 'bos', conference: 'East', division: "Atlantic", primary: '#008348', secondary: '#FFFFFF' },
  { sport: 'nba', abbr: 'BKN', name: "Brooklyn Nets", short: "Nets", espnId: '17', espnAbbr: 'bkn', conference: 'East', division: "Atlantic", primary: '#000000', secondary: '#FFFFFF' },
  { sport: 'nba', abbr: 'CHA', name: "Charlotte Hornets", short: "Hornets", espnId: '30', espnAbbr: 'cha', conference: 'East', division: "Southeast", primary: '#008CA8', secondary: '#1D1060' },
  { sport: 'nba', abbr: 'CHI', name: "Chicago Bulls", short: "Bulls", espnId: '4', espnAbbr: 'chi', conference: 'East', division: "Central", primary: '#CE1141', secondary: '#000000' },
  { sport: 'nba', abbr: 'CLE', name: "Cleveland Cavaliers", short: "Cavaliers", espnId: '5', espnAbbr: 'cle', conference: 'East', division: "Central", primary: '#860038', secondary: '#BC945C' },
  { sport: 'nba', abbr: 'DAL', name: "Dallas Mavericks", short: "Mavericks", espnId: '6', espnAbbr: 'dal', conference: 'West', division: "Southwest", primary: '#0064B1', secondary: '#BBC4CA' },
  { sport: 'nba', abbr: 'DEN', name: "Denver Nuggets", short: "Nuggets", espnId: '7', espnAbbr: 'den', conference: 'West', division: "Northwest", primary: '#0E2240', secondary: '#FEC524' },
  { sport: 'nba', abbr: 'DET', name: "Detroit Pistons", short: "Pistons", espnId: '8', espnAbbr: 'det', conference: 'East', division: "Central", primary: '#1D428A', secondary: '#C8102E' },
  { sport: 'nba', abbr: 'GS', name: "Golden State Warriors", short: "Warriors", espnId: '9', espnAbbr: 'gs', conference: 'West', division: "Pacific", primary: '#FDB927', secondary: '#1D428A' },
  { sport: 'nba', abbr: 'HOU', name: "Houston Rockets", short: "Rockets", espnId: '10', espnAbbr: 'hou', conference: 'West', division: "Southwest", primary: '#CE0E2D', secondary: '#000000' },
  { sport: 'nba', abbr: 'IND', name: "Indiana Pacers", short: "Pacers", espnId: '11', espnAbbr: 'ind', conference: 'East', division: "Central", primary: '#0C2340', secondary: '#FFD520' },
  { sport: 'nba', abbr: 'LAC', name: "LA Clippers", short: "Clippers", espnId: '12', espnAbbr: 'lac', conference: 'West', division: "Pacific", primary: '#12173F', secondary: '#C8102E' },
  { sport: 'nba', abbr: 'LAL', name: "Los Angeles Lakers", short: "Lakers", espnId: '13', espnAbbr: 'lal', conference: 'West', division: "Pacific", primary: '#552583', secondary: '#FDB927' },
  { sport: 'nba', abbr: 'MEM', name: "Memphis Grizzlies", short: "Grizzlies", espnId: '29', espnAbbr: 'mem', conference: 'West', division: "Southwest", primary: '#5D76A9', secondary: '#12173F' },
  { sport: 'nba', abbr: 'MIA', name: "Miami Heat", short: "Heat", espnId: '14', espnAbbr: 'mia', conference: 'East', division: "Southeast", primary: '#98002E', secondary: '#000000' },
  { sport: 'nba', abbr: 'MIL', name: "Milwaukee Bucks", short: "Bucks", espnId: '15', espnAbbr: 'mil', conference: 'East', division: "Central", primary: '#00471B', secondary: '#EEE1C6' },
  { sport: 'nba', abbr: 'MIN', name: "Minnesota Timberwolves", short: "Timberwolves", espnId: '16', espnAbbr: 'min', conference: 'West', division: "Northwest", primary: '#266092', secondary: '#79BC43' },
  { sport: 'nba', abbr: 'NO', name: "New Orleans Pelicans", short: "Pelicans", espnId: '3', espnAbbr: 'no', conference: 'West', division: "Southwest", primary: '#0A2240', secondary: '#B4975A' },
  { sport: 'nba', abbr: 'NY', name: "New York Knicks", short: "Knicks", espnId: '18', espnAbbr: 'ny', conference: 'East', division: "Atlantic", primary: '#1D428A', secondary: '#F58426' },
  { sport: 'nba', abbr: 'OKC', name: "Oklahoma City Thunder", short: "Thunder", espnId: '25', espnAbbr: 'okc', conference: 'West', division: "Northwest", primary: '#007AC1', secondary: '#EF3B24' },
  { sport: 'nba', abbr: 'ORL', name: "Orlando Magic", short: "Magic", espnId: '19', espnAbbr: 'orl', conference: 'East', division: "Southeast", primary: '#0150B5', secondary: '#9CA0A3' },
  { sport: 'nba', abbr: 'PHI', name: "Philadelphia 76ers", short: "76ers", espnId: '20', espnAbbr: 'phi', conference: 'East', division: "Atlantic", primary: '#1D428A', secondary: '#E01234' },
  { sport: 'nba', abbr: 'PHX', name: "Phoenix Suns", short: "Suns", espnId: '21', espnAbbr: 'phx', conference: 'West', division: "Pacific", primary: '#29127A', secondary: '#E56020' },
  { sport: 'nba', abbr: 'POR', name: "Portland Trail Blazers", short: "Trail Blazers", espnId: '22', espnAbbr: 'por', conference: 'West', division: "Northwest", primary: '#E03A3E', secondary: '#000000' },
  { sport: 'nba', abbr: 'SAC', name: "Sacramento Kings", short: "Kings", espnId: '23', espnAbbr: 'sac', conference: 'West', division: "Pacific", primary: '#5A2D81', secondary: '#6A7A82' },
  { sport: 'nba', abbr: 'SA', name: "San Antonio Spurs", short: "Spurs", espnId: '24', espnAbbr: 'sa', conference: 'West', division: "Southwest", primary: '#000000', secondary: '#C4CED4' },
  { sport: 'nba', abbr: 'TOR', name: "Toronto Raptors", short: "Raptors", espnId: '28', espnAbbr: 'tor', conference: 'East', division: "Atlantic", primary: '#D91244', secondary: '#000000' },
  { sport: 'nba', abbr: 'UTAH', name: "Utah Jazz", short: "Jazz", espnId: '26', espnAbbr: 'utah', conference: 'West', division: "Northwest", primary: '#4E008E', secondary: '#79A3DC' },
  { sport: 'nba', abbr: 'WSH', name: "Washington Wizards", short: "Wizards", espnId: '27', espnAbbr: 'wsh', conference: 'East', division: "Southeast", primary: '#E31837', secondary: '#002B5C' },
];

export const MLB_TEAMS: Team[] = [
  { sport: 'mlb', abbr: 'ARI', name: "Arizona Diamondbacks", short: "Diamondbacks", espnId: '29', espnAbbr: 'ari', conference: 'NL', division: "NL West", primary: '#AA182C', secondary: '#000000' },
  { sport: 'mlb', abbr: 'ATH', name: "Athletics", short: "Athletics", espnId: '11', espnAbbr: 'ath', conference: 'AL', division: "AL West", primary: '#003831', secondary: '#EFB21E' },
  { sport: 'mlb', abbr: 'ATL', name: "Atlanta Braves", short: "Braves", espnId: '15', espnAbbr: 'atl', conference: 'NL', division: "NL East", primary: '#0C2340', secondary: '#BA0C2F' },
  { sport: 'mlb', abbr: 'BAL', name: "Baltimore Orioles", short: "Orioles", espnId: '1', espnAbbr: 'bal', conference: 'AL', division: "AL East", primary: '#DF4601', secondary: '#000000' },
  { sport: 'mlb', abbr: 'BOS', name: "Boston Red Sox", short: "Red Sox", espnId: '2', espnAbbr: 'bos', conference: 'AL', division: "AL East", primary: '#0D2B56', secondary: '#BD3039' },
  { sport: 'mlb', abbr: 'CHC', name: "Chicago Cubs", short: "Cubs", espnId: '16', espnAbbr: 'chc', conference: 'NL', division: "NL Central", primary: '#0E3386', secondary: '#CC3433' },
  { sport: 'mlb', abbr: 'CHW', name: "Chicago White Sox", short: "White Sox", espnId: '4', espnAbbr: 'chw', conference: 'AL', division: "AL Central", primary: '#000000', secondary: '#C4CED4' },
  { sport: 'mlb', abbr: 'CIN', name: "Cincinnati Reds", short: "Reds", espnId: '17', espnAbbr: 'cin', conference: 'NL', division: "NL Central", primary: '#C6011F', secondary: '#FFFFFF' },
  { sport: 'mlb', abbr: 'CLE', name: "Cleveland Guardians", short: "Guardians", espnId: '5', espnAbbr: 'cle', conference: 'AL', division: "AL Central", primary: '#002B5C', secondary: '#E31937' },
  { sport: 'mlb', abbr: 'COL', name: "Colorado Rockies", short: "Rockies", espnId: '27', espnAbbr: 'col', conference: 'NL', division: "NL West", primary: '#33006F', secondary: '#000000' },
  { sport: 'mlb', abbr: 'DET', name: "Detroit Tigers", short: "Tigers", espnId: '6', espnAbbr: 'det', conference: 'AL', division: "AL Central", primary: '#0A2240', secondary: '#FF4713' },
  { sport: 'mlb', abbr: 'HOU', name: "Houston Astros", short: "Astros", espnId: '18', espnAbbr: 'hou', conference: 'AL', division: "AL West", primary: '#002D62', secondary: '#EB6E1F' },
  { sport: 'mlb', abbr: 'KC', name: "Kansas City Royals", short: "Royals", espnId: '7', espnAbbr: 'kc', conference: 'AL', division: "AL Central", primary: '#004687', secondary: '#7AB2DD' },
  { sport: 'mlb', abbr: 'LAA', name: "Los Angeles Angels", short: "Angels", espnId: '3', espnAbbr: 'laa', conference: 'AL', division: "AL West", primary: '#BA0021', secondary: '#C4CED4' },
  { sport: 'mlb', abbr: 'LAD', name: "Los Angeles Dodgers", short: "Dodgers", espnId: '19', espnAbbr: 'lad', conference: 'NL', division: "NL West", primary: '#005A9C', secondary: '#FFFFFF' },
  { sport: 'mlb', abbr: 'MIA', name: "Miami Marlins", short: "Marlins", espnId: '28', espnAbbr: 'mia', conference: 'NL', division: "NL East", primary: '#00A3E0', secondary: '#000000' },
  { sport: 'mlb', abbr: 'MIL', name: "Milwaukee Brewers", short: "Brewers", espnId: '8', espnAbbr: 'mil', conference: 'NL', division: "NL Central", primary: '#13294B', secondary: '#FFC72C' },
  { sport: 'mlb', abbr: 'MIN', name: "Minnesota Twins", short: "Twins", espnId: '9', espnAbbr: 'min', conference: 'AL', division: "AL Central", primary: '#031F40', secondary: '#E20E32' },
  { sport: 'mlb', abbr: 'NYM', name: "New York Mets", short: "Mets", espnId: '21', espnAbbr: 'nym', conference: 'NL', division: "NL East", primary: '#002D72', secondary: '#FF5910' },
  { sport: 'mlb', abbr: 'NYY', name: "New York Yankees", short: "Yankees", espnId: '10', espnAbbr: 'nyy', conference: 'AL', division: "AL East", primary: '#132448', secondary: '#C4CED4' },
  { sport: 'mlb', abbr: 'PHI', name: "Philadelphia Phillies", short: "Phillies", espnId: '22', espnAbbr: 'phi', conference: 'NL', division: "NL East", primary: '#E81828', secondary: '#003278' },
  { sport: 'mlb', abbr: 'PIT', name: "Pittsburgh Pirates", short: "Pirates", espnId: '23', espnAbbr: 'pit', conference: 'NL', division: "NL Central", primary: '#000000', secondary: '#FDB827' },
  { sport: 'mlb', abbr: 'SD', name: "San Diego Padres", short: "Padres", espnId: '25', espnAbbr: 'sd', conference: 'NL', division: "NL West", primary: '#2F241D', secondary: '#FFC425' },
  { sport: 'mlb', abbr: 'SF', name: "San Francisco Giants", short: "Giants", espnId: '26', espnAbbr: 'sf', conference: 'NL', division: "NL West", primary: '#000000', secondary: '#FD5A1E' },
  { sport: 'mlb', abbr: 'SEA', name: "Seattle Mariners", short: "Mariners", espnId: '12', espnAbbr: 'sea', conference: 'AL', division: "AL West", primary: '#005C5C', secondary: '#0C2C56' },
  { sport: 'mlb', abbr: 'STL', name: "St. Louis Cardinals", short: "Cardinals", espnId: '24', espnAbbr: 'stl', conference: 'NL', division: "NL Central", primary: '#BE0A14', secondary: '#001541' },
  { sport: 'mlb', abbr: 'TB', name: "Tampa Bay Rays", short: "Rays", espnId: '30', espnAbbr: 'tb', conference: 'AL', division: "AL East", primary: '#092C5C', secondary: '#8FBCE6' },
  { sport: 'mlb', abbr: 'TEX', name: "Texas Rangers", short: "Rangers", espnId: '13', espnAbbr: 'tex', conference: 'AL', division: "AL West", primary: '#003278', secondary: '#C0111F' },
  { sport: 'mlb', abbr: 'TOR', name: "Toronto Blue Jays", short: "Blue Jays", espnId: '14', espnAbbr: 'tor', conference: 'AL', division: "AL East", primary: '#134A8E', secondary: '#6CACE5' },
  { sport: 'mlb', abbr: 'WSH', name: "Washington Nationals", short: "Nationals", espnId: '20', espnAbbr: 'wsh', conference: 'NL', division: "NL East", primary: '#AB0003', secondary: '#11225B' },
];

export const TEAMS_BY_SPORT: Record<Sport, Team[]> = { nhl: NHL_TEAMS, nfl: NFL_TEAMS, nba: NBA_TEAMS, mlb: MLB_TEAMS };

const BY_ABBR = new Map(Object.values(TEAMS_BY_SPORT).flat().map((t) => [`${t.sport}:${t.abbr}`, t]));
const BY_ESPN = new Map(Object.values(TEAMS_BY_SPORT).flat().map((t) => [`${t.sport}:${t.espnId}`, t]));

export function getTeam(sport: Sport, abbr: string | undefined | null): Team | undefined {
  return abbr ? BY_ABBR.get(`${sport}:${abbr}`) : undefined;
}

export function getTeamByEspnId(sport: Sport, id: string | undefined | null): Team | undefined {
  return id ? BY_ESPN.get(`${sport}:${id}`) : undefined;
}

const q = encodeURIComponent;
const youtube = (query: string) => `https://www.youtube.com/results?search_query=${q(query)}&sp=CAI%253D`;

export function teamLinks(t: Team) {
  const slugName = t.name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/\s+/g, '-');
  const league = t.sport;
  return {
    nhlVideo: `https://www.nhl.com/${t.nhlSlug}/video/`,
    nhlNews: `https://www.nhl.com/${t.nhlSlug}/news/`,
    dailyFaceoffLines: `https://www.dailyfaceoff.com/teams/${slugName}/line-combinations`,
    espnTeam: `https://www.espn.com/${league}/team/_/name/${t.espnAbbr}`,
    espnDepth: `https://www.espn.com/${league}/team/depth/_/name/${t.espnAbbr}`,
    youtubeInterviews: youtube(`${t.name} postgame interview`),
    youtubePresser: youtube(`${t.name} press conference`),
    youtubeHighlights: youtube(`${t.name} highlights`),
  };
}
