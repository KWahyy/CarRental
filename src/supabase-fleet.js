import {versions} from "./photo-versions.js";
import { galleryAssets } from "./vehicle-gallery-assets.js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabase-config.js";

const configured = Boolean(SUPABASE_URL && SUPABASE_URL.startsWith("https://"));

const ANALYTICS_SESSION_KEY = "prestige_luxor_fleet_analytics_session";
const VEHICLE_SLUG_ALIASES = Object.freeze({ porschepanamera: "porsche-panamera" });

export const isSupabaseFleetConfigured = configured;

// Reviewed exterior portraits: crop excess sky/road in the preview, never in
// the full-screen viewer. Match asset identity so CRM replacements stay intact.
const galleryPreviewPositions = Object.freeze({
  '30a042653098f02f': '50% 65%',
  '367408482e5e1893': '50% 65%',
  'c67be8051b10ec59': '50% 65%',
  '44ec93b03542dfea': '50% 65%',
});

export function galleryPreviewPosition(url) {
  return galleryPreviewPositions[galleryAssets[String(url || '').split('?')[0]]] || '';
}

export function mapCar(row) {
  const photos = [...(row.car_photos || [])].sort((a, b) => Number(a.position) - Number(b.position));
  const gallery = photos.map((photo) => photo.url).filter(Boolean);
  const image = gallery[0] || row.image_url || "/assets/prestige-luxor-hero.png";

  return {
    slug: row.slug,
    name: row.name,
    make: row.make,
    model: row.model,
    category: row.category,
    categoryLabel: row.category_label,
    price: row.price,
    mileage: row.mileage,
    color: row.color,
    year: row.year || '',
    engine: row.engine || '',
    acceleration: row.acceleration || '',
    listingType: row.listing_type || 'vehicle',
    summary: row.summary,
    seats: row.seats,
    image,
    gallery: gallery.length ? gallery : [image],
    tags: Array.isArray(row.tags) ? row.tags : [],
    details: Array.isArray(row.details) ? row.details : [],
    competitorPrice: row.competitor_price || null,
    competitorName: row.competitor_name || "",
    competitorUrl: row.competitor_url || "",
    competitorCheckedAt: row.competitor_checked_at || "",
    updatedAt: row.updated_at || "",
  };
}

export function cacheSafeFleetImageUrl(url, updatedAt = "") {
  const source = String(url || "");
  if (!source || !updatedAt || !source.includes("/storage/v1/object/public/")) return source;

  try {
    const parsed = new URL(source, (typeof window !== "undefined" ? window.location.origin : "https://www.prestigeluxor.com"));
    parsed.searchParams.set("v", String(Date.parse(updatedAt) || updatedAt));
    return parsed.href;
  } catch {
    return source;
  }
}

const localGalleryCopies = new Map(Object.entries({
  "https://vqkuggjlpmzqgyouaryt.supabase.co/storage/v1/object/public/fleet/2022-lamborghini-huracan/01-1784106393633-ChatGPT-Image-Jul-15-2026-01-59-45-AM.png": "/assets/owned-fleet/huracan-evo/gallery-01.jpg",
  "https://vqkuggjlpmzqgyouaryt.supabase.co/storage/v1/object/public/fleet/2022-lamborghini-huracan/02-1784106394983-ChatGPT-Image-Jul-15-2026-02-05-43-AM.png": "/assets/owned-fleet/huracan-evo/gallery-02.jpg",
  "https://vqkuggjlpmzqgyouaryt.supabase.co/storage/v1/object/public/fleet/2022-lamborghini-huracan/03-1784106419676-ChatGPT-Image-Jul-15-2026-02-06-47-AM.png": "/assets/owned-fleet/huracan-evo/gallery-03.jpg"
}));

function localPhotos(url) {
  const path = String(url).split('?')[0];
  const key = galleryAssets[path];
  if (key) {
    const [hash,...widths] = versions[key];
    return ['thumb','view','large'].map((size,i) => ({
      url: '/photo-cache/'+hash+'/vehicle-gallery/'+key+'-'+size+'.webp', width: widths[i]
    }));
  }
  const copy = localGalleryCopies.get(path);
  if (!copy) return null;
  const id = copy.slice(-6,-4);
  const [hash,width,...sizes] = versions[id];
  const base = '/photo-cache/'+hash+copy.slice(7,-4);
  return [...sizes.map(w => ({url:base+'-'+hash+'-'+w+'.webp',width:w})),{url:base+'.jpg',width}];
}

export function optimizedFleetImageUrl(url, { width = 900, height = 675, quality = 78, updatedAt = "" } = {}) {
  const source = cacheSafeFleetImageUrl(url, updatedAt);
  if (!source) return source;

  const photos = localPhotos(source);
  if (photos) {
    if (width <= 400) return photos[0].url;
    if (width <= 1000 && photos.length > 1) return photos[1].url;
    return photos.at(-1).url;
  }
  if (width <= 400 && source.split('?')[0] === 'https://vqkuggjlpmzqgyouaryt.supabase.co/storage/v1/object/public/fleet/cadillac-coupe-deville-convertible-rental/01-1791544666048-ba483aae-ef28-4c88-b257-ea3e85b03222.png') {
    return '/photo-cache/'+versions.cadillac[0]+'/partner-fleet/cadillac-coupe-deville-convertible/picker.webp';
  }

  if (source.includes("/storage/v1/object/public/")) {
    try {
      const parsed = new URL(source, (typeof window !== "undefined" ? window.location.origin : "https://www.prestigeluxor.com"));
      parsed.pathname = parsed.pathname.replace("/storage/v1/object/public/", "/storage/v1/render/image/public/");
      parsed.searchParams.set("width", String(width));
      // A width-only gallery request preserves the original framing.
      if (height) {
        parsed.searchParams.set("height", String(height));
        parsed.searchParams.set("resize", "cover");
      }
      parsed.searchParams.set("quality", String(quality));
      return parsed.href;
    } catch {
      return source;
    }
  }

  const [path, query = ""] = source.split("?");
  let optimized = "";
  if (/^\/assets\/fleet\/[^/]+\.(jpe?g|png)$/i.test(path)) {
    optimized = path.replace("/assets/fleet/", "/assets/fleet-optimized/").replace(/\.(jpe?g|png)$/i, ".webp");
  } else if (/^\/assets\/fleet-galleries\/.+\.(jpe?g|png)$/i.test(path)) {
    optimized = path.replace("/assets/fleet-galleries/", "/assets/fleet-galleries-optimized/").replace(/\.(jpe?g|png)$/i, ".webp");
  } else if (path === "/assets/prestige-luxor-hero.png") {
    optimized = "/assets/optimized/prestige-luxor-hero.webp";
  }
  return optimized ? `${optimized}${query ? `?${query}` : ""}` : source;
}

function escapeImageAttribute(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function fleetImageSources(url, options = {}) {
  const fallback = cacheSafeFleetImageUrl(url, options.updatedAt || "") || "/assets/prestige-luxor-hero.png";
  const optimized = optimizedFleetImageUrl(fallback, options) || fallback;
  return { optimized, fallback: localGalleryCopies.has(fallback.split("?")[0]) ? optimized : fallback };
}

// Matches the inset mobile gallery and the 60% column in the desktop grid.
const gallerySizes = "(max-width: 680px) calc(100vw - 42px), min(877px, calc(60vw - 40px - clamp(12px, 1.5vw, 21.6px)))";
const galleryWidths = [400, 640, 768, 960, 1200, 1536];

export function galleryImageSources(url, updatedAt = "") {
  const photos = localPhotos(url);
  if (photos) {
    const last = photos.at(-1);
    const candidates = photos.filter((photo,i) => i === photos.length-1 ||
      (photo.width >= 640 && photo.width < last.width));
    return {optimized:last.url, fallback:last.url, type:'',
      srcset:candidates.map(photo => photo.url+' '+photo.width+'w').join(', '), sizes:gallerySizes};
  }
  const options = { width: 1200, height: null, quality: 82, updatedAt };
  const { optimized, fallback } = fleetImageSources(url, options);
  const type = /\.webp(?:\?|$)/i.test(optimized) ? "image/webp" : "";
  if (!fallback.includes("/storage/v1/object/public/") || !optimized.includes("/storage/v1/render/image/public/")) {
    return { optimized, fallback, type, srcset: optimized, sizes: "" };
  }

  const srcset = galleryWidths.map(width => {
    const candidate = optimizedFleetImageUrl(fallback, { ...options, width });
    return `${candidate} ${width}w`;
  }).join(", ");
  return { optimized, fallback, type, srcset, sizes: gallerySizes };
}

export function fleetPictureMarkup(url, {
  alt = "",
  width = 900,
  height = 675,
  quality = 78,
  updatedAt = "",
  loading = "lazy",
  fetchPriority = "",
  pictureClass = "",
  imageClass = "",
  preferOriginalLocal = false,
} = {}) {
  const { optimized, fallback } = fleetImageSources(url, { width, height, quality, updatedAt });
  const isLocalGallery = /^\/assets\/fleet-galleries\//i.test(fallback.split("?")[0]);
  const displaySource = preferOriginalLocal && isLocalGallery ? fallback : optimized;
  const sourceType = /\.webp(?:\?|$)/i.test(displaySource) ? ' type="image/webp"' : "";
  const loadingAttribute = loading === "eager" || loading === "lazy" ? ` loading="${loading}"` : "";
  const priorityAttribute = ["high", "low", "auto"].includes(fetchPriority) ? ` fetchpriority="${fetchPriority}"` : "";
  const pictureClassAttribute = pictureClass ? ` class="${escapeImageAttribute(pictureClass)}"` : "";
  const imageClassAttribute = imageClass ? ` class="${escapeImageAttribute(imageClass)}"` : "";
  return `<picture${pictureClassAttribute}><source srcset="${escapeImageAttribute(displaySource)}"${sourceType} /><img${imageClassAttribute} src="${escapeImageAttribute(fallback)}" alt="${escapeImageAttribute(alt)}" width="${Number(width)}" height="${Number(height)}"${loadingAttribute} decoding="async"${priorityAttribute} /></picture>`;
}

function analyticsSessionId() {
  try {
    let id = window.sessionStorage.getItem(ANALYTICS_SESSION_KEY);
    if (!id) {
      id = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      window.sessionStorage.setItem(ANALYTICS_SESSION_KEY, id);
    }
    return id;
  } catch {
    return "anonymous";
  }
}

// Public traffic only needs anonymous telemetry and a small special lookup.
// Keep employee authentication and the full client out of these requests.
const publicHeaders = {apikey: SUPABASE_PUBLISHABLE_KEY};
export async function recordFleetEvent(eventType, { carSlug = "", metadata = {} } = {}) {
  if (!configured) return false;
  try {
    const response = await fetch(SUPABASE_URL+"/rest/v1/fleet_events", {
      method:"POST", credentials:"omit", keepalive:true,
      headers:{...publicHeaders,"Content-Type":"application/json",Prefer:"return=minimal"},
      body: JSON.stringify({
        event_type:eventType, car_slug:String(carSlug || "").slice(0,120),
        session_id:analyticsSessionId().slice(0,120), page_path:window.location.pathname.slice(0,240), metadata
      })
    });
    return response.ok;
  } catch { return false; }
}

export async function loadMonthlySpecialFromSupabase(month) {
  if (!configured) return null;
  try {
    const query=new URLSearchParams({select:"month,headline,description,car_slugs",month:"eq."+month,limit:"1"});
    const response=await fetch(SUPABASE_URL+"/rest/v1/monthly_specials?"+query,{headers:publicHeaders,credentials:"omit"});
    return response.ok ? (await response.json())[0] || null : null;
  } catch { return null; }
}
