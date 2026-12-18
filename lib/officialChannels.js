// Official YouTube channels we accept live broadcasts from. Nothing outside this list is ever shown.
// IDs were read from each channel's own page; handles alone are not safe, because several
// obvious ones (@BCCI, @ILT20, @PSL, @tapmad, @bcb) belong to unrelated people.
// To add one: open the channel from the organisation's own website and copy its UC… id.
const CR = 'cricket', FB = 'football'

export const OFFICIAL_CHANNELS = [
  // Broadcasters
  { id: 'UC2iihojySb58j_Q4zL7VI5w', name: 'Star Sports', sports: [CR, FB] },
  { id: 'UC0PTktRYpZXb6On0_zFKWIg', name: 'JioHotstar', sports: [CR, FB] },
  { id: 'UC2V_LHwvaNS2XWZ5l8x3jLQ', name: 'Willow', sports: [CR] },
  { id: 'UClhp9g6TPiqCTOlcw0ROfNg', name: 'TNT Sports', sports: [CR, FB, 'mma', 'motorsport'] },
  { id: 'UCPHOf3lVS8bUSwR1h55EO6g', name: 'Tapmad', sports: [CR, FB] },
  { id: 'UC2t9imwIR7xlDfma3CmRKJQ', name: 'T Sports', sports: [CR, FB] },
  { id: 'UC_WKb6N9iTGc77hxwXLDrbA', name: 'Sony Sports', sports: [CR, FB] },
  { id: 'UCF10AG_t1AYW3mlmX7g1VJA', name: 'FanCode', sports: [CR, FB] },
  { id: 'UCJUCcJUeh0Cz2xyKwkw5Q1w', name: 'beIN SPORTS', sports: [FB] },
  { id: 'UCdi3n18zcIZeTk_x9qvSgZw', name: 'DAZN', sports: [FB, 'mma'] },
  // Cricket: ICC, boards and leagues
  { id: 'UCt2JXOLNxqry7B_4rRZME3Q', name: 'ICC', sports: [CR] },
  { id: 'UCkBY0aHJP9BwjZLDYxAQrKg', name: 'cricket.com.au', sports: [CR] },
  { id: 'UCiWrjBhlICf_L_RK5y6Vrxw', name: 'Pakistan Cricket', sports: [CR] },
  { id: 'UCJA-NQ4MtcRIog66wziD8fA', name: 'Sri Lanka Cricket', sports: [CR] },
  { id: 'UC2MHTOXktfTK26aDKyQs3cQ', name: 'Windies Cricket', sports: [CR] },
  { id: 'UC1xHJoiSXk4JGRlSG1XrjYg', name: 'Proteas Cricket', sports: [CR] },
  { id: 'UC0oyi_CF3v9fsKmBM2m6wPA', name: 'IPL', sports: [CR] },
  { id: 'UCdUn7eu7JiznWVqvop5RbfA', name: 'ILT20', sports: [CR] },
  { id: 'UCv5-1Ypl3Adf4uGaR_H0mlg', name: 'Big Bash', sports: [CR] },
  // Football: governing bodies and leagues
  { id: 'UCpcTrCXblq78GZrTUTLWeBw', name: 'FIFA', sports: [FB] },
  { id: 'UCyGa1YEx9ST66rYrJTGIKOw', name: 'UEFA', sports: [FB] },
  { id: 'UCJD_ajImG_lpeuK6WTvYI0A', name: 'AFC', sports: [FB] },
  { id: 'UCG5qGWdu8nIRZqJ_GgDwQ-w', name: 'Premier League', sports: [FB] },
  { id: 'UCTv-XvfzLX3i4IGWAm4sbmA', name: 'LALIGA', sports: [FB] },
  { id: 'UCBJeMCIeLQos7wacox4hmLQ', name: 'Serie A', sports: [FB] },
  { id: 'UC6UL29enLNe4mqwTfAyeNuw', name: 'Bundesliga', sports: [FB] },
  { id: 'UCQsH5XtIc9hONE1BQjucM0g', name: 'Ligue 1', sports: [FB] },
  { id: 'UCSZbXT5TLLW_i-5W8FZpFsg', name: 'MLS', sports: [FB] },
  { id: 'UCJk-aQ7NZtqYtpcqKDt_vZg', name: 'Indian Super League', sports: [FB] },
  // Other sports
  { id: 'UCWJ2lWNubArHWmf3FIHbfcQ', name: 'NBA', sports: ['basketball'] },
  { id: 'UCDVYQ4Zhbm3S2dlz7P1GBDg', name: 'NFL', sports: ['amfootball'] },
]

const BY_ID = new Map(OFFICIAL_CHANNELS.map((c) => [c.id, c]))
export const officialChannel = (id) => BY_ID.get(id) || null
export const channelsForSport = (sport) => OFFICIAL_CHANNELS.filter((c) => c.sports.includes(sport))
