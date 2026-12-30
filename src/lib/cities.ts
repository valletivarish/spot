// Client-safe city catalogue (no DB). Spot works anywhere in India by your location; these are
// only the cities where we also know the areas, a few landmarks and how people say hello.

/** [name, lng, lat] */
type Pt = [string, number, number];

export interface City {
  id: string;
  name: string;
  state: string;
  center: [number, number]; // [lng, lat]
  /** how far from the centre still counts as this city, for naming where you are */
  radiusKm: number;
  /** what maps and people also call it */
  aliases: string[];
  /** a hello in the city's language, shown on Home */
  hello: string;
  areas: Pt[];
  /** built-up, recognisable places for the 3D Spotlight; [name, lng, lat, bearing] */
  landmarks: [string, number, number, number][];
  /** one-tap plan ideas that only make sense here */
  local: { title: string; label: string; category: string; players: number; mins: number }[];
}

export const CITIES: City[] = [
  {
    id: "hyderabad", name: "Hyderabad", state: "Telangana", center: [78.4867, 17.385], radiusKm: 45,
    aliases: ["Secunderabad", "Cyberabad", "Rangareddy"], hello: "Namaskaram",
    areas: [
      ["Gachibowli", 78.3489, 17.4401], ["Madhapur", 78.3915, 17.4483], ["Hitech City", 78.3756, 17.4453], ["Kondapur", 78.3618, 17.4615],
      ["Jubilee Hills", 78.4072, 17.4316], ["Banjara Hills", 78.4376, 17.4156], ["Kukatpally", 78.4011, 17.4849], ["Begumpet", 78.4672, 17.4447],
      ["Secunderabad", 78.4983, 17.4399], ["Khairatabad", 78.4636, 17.4126], ["Charminar", 78.4747, 17.3616],
    ],
    landmarks: [["Hi-Tech City", 78.3815, 17.4475, -24], ["Tank Bund", 78.4796, 17.4154, 68], ["Charminar", 78.4747, 17.3616, -14], ["Banjara Hills", 78.436, 17.415, 30], ["Secunderabad", 78.4983, 17.4399, -32], ["Jubilee Hills", 78.409, 17.431, 14]],
    local: [
      { title: "Irani chai and Osmania biscuits", label: "Irani chai", category: "cafe", players: 6, mins: 60 },
      { title: "Necklace Road evening walk", label: "Necklace Road walk", category: "running", players: 8, mins: 60 },
    ],
  },
  {
    id: "bengaluru", name: "Bengaluru", state: "Karnataka", center: [77.5946, 12.9716], radiusKm: 40,
    aliases: ["Bangalore", "Bengaluru Urban", "Bangalore Urban"], hello: "Namaskara",
    areas: [
      ["Koramangala", 77.6245, 12.9352], ["Indiranagar", 77.6408, 12.9784], ["HSR Layout", 77.6387, 12.9116], ["Whitefield", 77.75, 12.9698],
      ["Jayanagar", 77.5838, 12.925], ["Malleshwaram", 77.5713, 13.0035], ["Electronic City", 77.677, 12.8452], ["Hebbal", 77.597, 13.0358], ["MG Road", 77.607, 12.9756],
    ],
    landmarks: [["MG Road", 77.607, 12.9756, -20], ["Cubbon Park", 77.5929, 12.9763, 30], ["UB City", 77.5962, 12.9716, -12], ["Koramangala", 77.6245, 12.9352, 24]],
    local: [
      { title: "Cubbon Park morning run", label: "Cubbon Park run", category: "running", players: 10, mins: 60 },
      { title: "Filter coffee and a chat", label: "Filter coffee", category: "cafe", players: 6, mins: 60 },
    ],
  },
  {
    id: "mumbai", name: "Mumbai", state: "Maharashtra", center: [72.8777, 19.076], radiusKm: 40,
    aliases: ["Bombay", "Mumbai Suburban", "Thane", "Navi Mumbai"], hello: "Namaskar",
    areas: [
      ["Bandra", 72.84, 19.0596], ["Andheri", 72.8697, 19.1136], ["Powai", 72.9051, 19.1176], ["Lower Parel", 72.8311, 18.9986],
      ["Colaba", 72.8258, 18.9067], ["Juhu", 72.8296, 19.1075], ["Dadar", 72.8426, 19.0178], ["Thane", 72.9781, 19.2183], ["Vashi", 72.9986, 19.0771],
    ],
    landmarks: [["Marine Drive", 72.8236, 18.9432, 20], ["Gateway of India", 72.8347, 18.922, -18], ["Bandra-Worli Sea Link", 72.8165, 19.038, 34], ["BKC", 72.8656, 19.066, -26]],
    local: [
      { title: "Marine Drive sunset walk", label: "Marine Drive sunset", category: "running", players: 8, mins: 60 },
      { title: "Cutting chai and vada pav", label: "Cutting chai", category: "cafe", players: 6, mins: 45 },
    ],
  },
  {
    id: "delhi", name: "Delhi NCR", state: "Delhi", center: [77.209, 28.6139], radiusKm: 45,
    aliases: ["Delhi", "New Delhi", "Gurugram", "Gurgaon", "Noida", "Ghaziabad", "Faridabad", "Greater Noida"], hello: "Namaste",
    areas: [
      ["Connaught Place", 77.2167, 28.6315], ["Hauz Khas", 77.2066, 28.5494], ["Saket", 77.2167, 28.5245], ["Lajpat Nagar", 77.2373, 28.5677],
      ["Dwarka", 77.046, 28.5921], ["Karol Bagh", 77.19, 28.6519], ["Gurugram", 77.0266, 28.4595], ["Noida", 77.391, 28.5355],
    ],
    landmarks: [["India Gate", 77.2295, 28.6129, -16], ["Connaught Place", 77.2167, 28.6315, 28], ["Cyber City", 77.0889, 28.495, -30], ["Qutub Minar", 77.1855, 28.5245, 12]],
    local: [
      { title: "Lodhi Garden evening walk", label: "Lodhi Garden walk", category: "running", players: 8, mins: 60 },
      { title: "Chai and chaat in CP", label: "Chai and chaat", category: "cafe", players: 6, mins: 60 },
    ],
  },
  {
    id: "chennai", name: "Chennai", state: "Tamil Nadu", center: [80.2707, 13.0827], radiusKm: 40,
    aliases: ["Madras", "Chennai District"], hello: "Vanakkam",
    areas: [
      ["T. Nagar", 80.2341, 13.0418], ["Adyar", 80.2574, 13.0012], ["Anna Nagar", 80.2101, 13.085], ["Velachery", 80.2209, 12.9815],
      ["Besant Nagar", 80.2668, 13.0003], ["Nungambakkam", 80.2425, 13.0569], ["Sholinganallur", 80.2279, 12.901], ["Mylapore", 80.2676, 13.0368],
    ],
    landmarks: [["Marina Beach", 80.2829, 13.05, -20], ["Mylapore", 80.2676, 13.0368, 18], ["Tidel Park", 80.2486, 12.9894, -28], ["Besant Nagar", 80.2668, 13.0003, 26]],
    local: [
      { title: "Besant Nagar beach walk", label: "Elliot's Beach walk", category: "running", players: 8, mins: 60 },
      { title: "Filter coffee meetup", label: "Filter coffee", category: "cafe", players: 6, mins: 60 },
    ],
  },
  {
    id: "pune", name: "Pune", state: "Maharashtra", center: [73.8567, 18.5204], radiusKm: 35,
    aliases: ["Poona", "Pimpri-Chinchwad", "Pimpri Chinchwad"], hello: "Namaskar",
    areas: [
      ["Koregaon Park", 73.8939, 18.5362], ["Baner", 73.7868, 18.559], ["Hinjewadi", 73.7389, 18.5913], ["Kothrud", 73.8077, 18.5074],
      ["Viman Nagar", 73.9143, 18.5679], ["Aundh", 73.8077, 18.558], ["Kalyani Nagar", 73.9022, 18.5463], ["Shivajinagar", 73.8478, 18.5308],
    ],
    landmarks: [["Shaniwar Wada", 73.8553, 18.5195, -14], ["Koregaon Park", 73.8939, 18.5362, 26], ["Hinjewadi", 73.7389, 18.5913, -30], ["FC Road", 73.841, 18.5236, 16]],
    local: [
      { title: "Sinhagad sunrise trek", label: "Sinhagad trek", category: "hiking", players: 10, mins: 240 },
      { title: "Misal pav and a chat", label: "Misal meetup", category: "cafe", players: 6, mins: 60 },
    ],
  },
  {
    id: "kolkata", name: "Kolkata", state: "West Bengal", center: [88.3639, 22.5726], radiusKm: 35,
    aliases: ["Calcutta", "Howrah", "Bidhannagar", "New Town"], hello: "Nomoshkar",
    areas: [
      ["Park Street", 88.352, 22.553], ["Salt Lake", 88.417, 22.5867], ["New Town", 88.4796, 22.5925], ["Ballygunge", 88.365, 22.527],
      ["Gariahat", 88.368, 22.519], ["Esplanade", 88.351, 22.5645], ["Behala", 88.311, 22.498], ["Dum Dum", 88.42, 22.62],
    ],
    landmarks: [["Victoria Memorial", 88.3426, 22.5448, -18], ["Howrah Bridge", 88.3468, 22.5851, 30], ["Park Street", 88.352, 22.553, -24], ["New Town", 88.4796, 22.5925, 14]],
    local: [
      { title: "Adda over chai and telebhaja", label: "Adda over chai", category: "cafe", players: 6, mins: 90 },
      { title: "Maidan football, all welcome", label: "Maidan football", category: "football", players: 12, mins: 90 },
    ],
  },
  {
    id: "ahmedabad", name: "Ahmedabad", state: "Gujarat", center: [72.5714, 23.0225], radiusKm: 30,
    aliases: ["Amdavad", "Gandhinagar"], hello: "Kem cho",
    areas: [
      ["Navrangpura", 72.56, 23.037], ["Satellite", 72.518, 23.03], ["Prahlad Nagar", 72.507, 23.012], ["Bodakdev", 72.507, 23.04],
      ["Maninagar", 72.601, 22.996], ["Thaltej", 72.507, 23.05], ["Vastrapur", 72.529, 23.037],
    ],
    landmarks: [["Sabarmati Riverfront", 72.578, 23.03, -20], ["Kankaria Lake", 72.601, 23.006, 24], ["Law Garden", 72.56, 23.027, -12], ["SG Highway", 72.507, 23.05, 30]],
    local: [
      { title: "Riverfront evening walk", label: "Riverfront walk", category: "running", players: 8, mins: 60 },
      { title: "Manek Chowk late-night food walk", label: "Manek Chowk food walk", category: "cafe", players: 6, mins: 90 },
    ],
  },
  {
    id: "jaipur", name: "Jaipur", state: "Rajasthan", center: [75.7873, 26.9124], radiusKm: 30,
    aliases: ["Pink City"], hello: "Khamma ghani",
    areas: [
      ["C-Scheme", 75.805, 26.91], ["Malviya Nagar", 75.816, 26.855], ["Vaishali Nagar", 75.73, 26.912], ["Mansarovar", 75.77, 26.85],
      ["Raja Park", 75.827, 26.895], ["Bani Park", 75.79, 26.93],
    ],
    landmarks: [["Hawa Mahal", 75.8267, 26.9239, -16], ["City Palace", 75.8237, 26.9258, 22], ["Jawahar Circle", 75.808, 26.841, -26], ["C-Scheme", 75.805, 26.91, 14]],
    local: [
      { title: "Nahargarh sunset trek", label: "Nahargarh sunset", category: "hiking", players: 8, mins: 180 },
      { title: "Chai and pyaaz kachori", label: "Chai and kachori", category: "cafe", players: 6, mins: 45 },
    ],
  },
  {
    id: "kochi", name: "Kochi", state: "Kerala", center: [76.2673, 9.9312], radiusKm: 25,
    aliases: ["Cochin", "Ernakulam"], hello: "Namaskaram",
    areas: [
      ["Fort Kochi", 76.2425, 9.9658], ["Kakkanad", 76.347, 10.0159], ["Edappally", 76.308, 10.026], ["Panampilly Nagar", 76.295, 9.96],
      ["Marine Drive", 76.277, 9.977], ["Vyttila", 76.32, 9.968],
    ],
    landmarks: [["Fort Kochi", 76.2425, 9.9658, -18], ["Marine Drive", 76.277, 9.977, 24], ["Lulu Mall", 76.308, 10.027, -28], ["Infopark", 76.36, 10.01, 12]],
    local: [
      { title: "Fort Kochi heritage walk", label: "Fort Kochi walk", category: "photography-walk", players: 8, mins: 120 },
      { title: "Marine Drive evening walk", label: "Marine Drive walk", category: "running", players: 8, mins: 60 },
    ],
  },
  {
    id: "chandigarh", name: "Chandigarh", state: "Chandigarh", center: [76.7794, 30.7333], radiusKm: 25,
    aliases: ["Mohali", "Panchkula", "Tricity", "Sahibzada Ajit Singh Nagar"], hello: "Sat Sri Akal",
    areas: [
      ["Sector 17", 76.784, 30.74], ["Sector 35", 76.76, 30.724], ["Sector 22", 76.77, 30.733], ["Mohali", 76.7179, 30.7046], ["Panchkula", 76.8606, 30.6942],
    ],
    landmarks: [["Sukhna Lake", 76.81, 30.742, -20], ["Rock Garden", 76.807, 30.752, 26], ["Sector 17", 76.784, 30.74, -14], ["Elante", 76.801, 30.706, 18]],
    local: [
      { title: "Sukhna Lake morning walk", label: "Sukhna Lake walk", category: "running", players: 8, mins: 60 },
      { title: "Cycling the sectors", label: "Sector ride", category: "cycling", players: 8, mins: 90 },
    ],
  },
  {
    id: "lucknow", name: "Lucknow", state: "Uttar Pradesh", center: [80.9462, 26.8467], radiusKm: 30,
    aliases: ["Lakhnau"], hello: "Adaab",
    areas: [
      ["Hazratganj", 80.947, 26.85], ["Gomti Nagar", 81.01, 26.85], ["Aliganj", 80.94, 26.89], ["Indira Nagar", 80.99, 26.88], ["Aminabad", 80.93, 26.845], ["Mahanagar", 80.96, 26.875],
    ],
    landmarks: [["Bara Imambara", 80.913, 26.869, -18], ["Hazratganj", 80.947, 26.85, 24], ["Gomti Riverfront", 80.96, 26.86, -26], ["Gomti Nagar", 81.01, 26.85, 14]],
    local: [
      { title: "Hazratganj chai walk", label: "Hazratganj chai", category: "cafe", players: 6, mins: 60 },
      { title: "Old Lucknow kebab trail", label: "Kebab trail", category: "cafe", players: 6, mins: 120 },
    ],
  },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

/** The launch city a name refers to ("Bangalore", "Gurgaon", "bengaluru urban"), if any. */
export function cityByName(name: unknown): City | undefined {
  if (typeof name !== "string" || !name.trim()) return undefined;
  const n = norm(name);
  return CITIES.find((c) => norm(c.name) === n || norm(c.id) === n || c.aliases.some((a) => norm(a) === n));
}

/** Our name for a city when we know it, else the name as given (Spot still works there). */
export function canonicalCity(name: unknown): string {
  const c = cityByName(name);
  if (c) return c.name;
  return typeof name === "string" ? name.trim().slice(0, 80) : "";
}

/** How people say hello, state by state, for the places that aren't in the list above. */
const HELLO: Record<string, string> = {
  "Andhra Pradesh": "Namaskaram", Telangana: "Namaskaram", Kerala: "Namaskaram", Karnataka: "Namaskara", "Tamil Nadu": "Vanakkam", Puducherry: "Vanakkam",
  Maharashtra: "Namaskar", Odisha: "Namaskar", Assam: "Nomoskar", "West Bengal": "Nomoshkar", Tripura: "Nomoshkar",
  Gujarat: "Kem cho", Rajasthan: "Khamma ghani", Punjab: "Sat Sri Akal", Chandigarh: "Sat Sri Akal", Ladakh: "Julley",
};

/** "Vanakkam, Priya" in Chennai or Madurai; "Namaste" where we don't have a local hello. */
export function greeting(city: unknown, name?: string, state?: string): string {
  const first = (name ?? "").trim().split(/\s+/)[0];
  const hi = cityByName(city)?.hello ?? HELLO[state ?? ""] ?? "Namaste";
  return first ? `${hi}, ${first}` : `${hi}!`;
}
