/**
 * Météo du jour via Open-Meteo : gratuit, sans clé, sans compte.
 * https://open-meteo.com — usage non commercial gratuit ; offre payante peu chère au lancement
 * commercial (à prévoir dans le budget, voir docs/ARCHITECTURE.md).
 *
 * Règle : ne JAMAIS afficher une température inventée. Sans réseau, on reprend la dernière météo connue
 * (moins de 24 h, même ville) en le disant ; sinon, pas de météo du tout.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { localDate } from '@/lib/date';
import type { Weather } from '@/types';

/** Ville choisie. Avec ses coordonnées, on ne confond pas les villes du même nom (Saint-Denis 93 / La Réunion). */
export type CityChoice = { city: string; latitude?: number; longitude?: number };
export type CityResult = CityChoice & { id: number; region: string; population: number; inFrance: boolean };

export type WeatherResult = {
  weather: Weather | null;
  /** « live » : météo du jour ; « last » : dernière météo connue ; « none » : aucune. */
  source: 'live' | 'last' | 'none';
  /** « city » : ville introuvable ; « network » : pas de réseau ou service en panne. */
  problem?: 'city' | 'network';
  /** Date de la dernière météo connue. */
  at?: number;
};

type GeoRow = { id: number; name: string; latitude: number; longitude: number; admin1?: string; admin2?: string; country?: string; country_code?: string; population?: number };

const TIMEOUT = 8_000;
const LAST_KEY = 'dressing-ai:last-weather';
const LAST_MAX_AGE = 24 * 3_600_000;
const cache = new Map<string, { at: number; weather: Weather }>();

async function getJson<T>(url: string): Promise<T> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT);
  try {
    const r = await fetch(url, { signal: abort.signal });
    if (!r.ok) throw new Error(`Météo : réponse ${r.status}`);
    return (await r.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/** Villes correspondant à la saisie, de la plus probable à la moins probable. Lève une erreur sans réseau. */
export async function searchCities(query: string): Promise<CityResult[]> {
  const j = await getJson<{ results?: GeoRow[] }>(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=5&language=fr&format=json`);
  return (j.results ?? []).map((g) => ({
    id: g.id, city: g.name, latitude: g.latitude, longitude: g.longitude, population: g.population ?? 0, inFrance: g.country_code === 'FR',
    region: [g.admin2 && g.admin2 !== g.name ? g.admin2 : g.admin1, g.country].filter((x, i, all) => x && all.indexOf(x) === i).join(', '),
  }));
}

/** Même ville, sans tenir compte des accents, majuscules et tirets. */
export const cityKey = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-'’\s]+/g, ' ');

/**
 * Nom tapé en entier : la ville évidente, ou null s'il y a un doute (à la personne de choisir dans la liste).
 * Doute = une autre ville du même nom de taille comparable, ou en France quand la plus grande ne l'est pas.
 */
export function obviousCity(query: string, results: CityResult[]): CityResult | null {
  const [top, ...others] = results.filter((r) => cityKey(r.city) === cityKey(query)).sort((a, b) => b.population - a.population);
  if (!top) return null;
  const doubt = others.some((o) => (o.inFrance && !top.inFrance) || o.population > top.population / (top.inFrance && !o.inFrance ? 5 : 20));
  return doubt ? null : top;
}

/** Codes météo WMO → nos trois icônes. */
function toCondition(code: number): Weather['condition'] {
  if (code <= 1) return 'sun';
  if (code >= 51) return 'rain';
  return 'cloud';
}

async function lastKnown(key: string): Promise<WeatherResult> {
  try {
    const last = JSON.parse((await AsyncStorage.getItem(LAST_KEY)) ?? 'null') as { key: string; at: number; weather: Weather } | null;
    if (last && last.key === key && Date.now() - last.at < LAST_MAX_AGE) return { weather: last.weather, source: 'last', problem: 'network', at: last.at };
  } catch { /* copie abîmée : comme s'il n'y en avait pas */ }
  return { weather: null, source: 'none', problem: 'network' };
}

export async function getTodayWeather(place: CityChoice): Promise<WeatherResult> {
  const key = place.latitude != null && place.longitude != null ? `${place.latitude},${place.longitude}` : cityKey(place.city);
  const cacheKey = `${localDate()}:${key}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < 30 * 60_000) return { weather: hit.weather, source: 'live' };
  try {
    const geo = place.latitude != null && place.longitude != null ? place : (await searchCities(place.city))[0];
    if (!geo) return { weather: null, source: 'none', problem: 'city' };
    const j = await getJson<{ daily: { temperature_2m_max: number[]; temperature_2m_min: number[]; weather_code: number[]; precipitation_probability_max: number[] } }>(
      `https://api.open-meteo.com/v1/forecast?latitude=${geo.latitude}&longitude=${geo.longitude}` +
        '&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&timezone=auto&forecast_days=1',
    );
    const max = j.daily.temperature_2m_max[0];
    const min = j.daily.temperature_2m_min[0];
    if (!Number.isFinite(max) || !Number.isFinite(min)) return lastKnown(key);
    const rainy = (j.daily.precipitation_probability_max[0] ?? 0) >= 50;
    // On s'habille pour la journée : moyenne pondérée vers le minimum (le matin est plus frais).
    const weather: Weather = {
      city: geo.city,
      tempC: Math.round(min * 0.6 + max * 0.4),
      minC: Math.round(min),
      maxC: Math.round(max),
      condition: rainy ? 'rain' : toCondition(j.daily.weather_code[0]),
    };
    const at = Date.now();
    cache.set(cacheKey, { at, weather });
    AsyncStorage.setItem(LAST_KEY, JSON.stringify({ key, at, weather })).catch(() => {});
    return { weather, source: 'live' };
  } catch {
    return lastKnown(key);
  }
}
