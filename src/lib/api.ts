const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

export type Provider = "komiku" | "komikindo" | "doujindesu";

export type Comic = {
  title: string;
  slug: string;
  url?: string;
  cover?: string;
  image?: string;
  thumbnail?: string;
  description?: string;
  synopsis?: string;
  status?: string;
  type?: string;
  rating?: string | number;
  latestChapter?: string;
  chapters?: Chapter[];
  [key: string]: unknown;
};

export type Chapter = {
  title: string;
  slug: string;
  url?: string;
  [key: string]: unknown;
};

function extractArray(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;

  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;

    for (const key of ["data", "results", "comics", "manga", "items", "chapters"]) {
      const value = obj[key];
      if (Array.isArray(value)) return value;
      if (value && typeof value === "object") {
        const nested = extractArray(value);
        if (nested.length) return nested;
      }
    }
  }

  return [];
}

function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? value as Record<string, unknown>
    : {};
}

function textValue(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number") return String(value);
  }
  return "";
}

export function normalizeComic(value: unknown): Comic {
  const item = asObject(value);

  return {
    ...item,
    title: textValue(item.title, item.name, item.judul) || "Tanpa judul",
    slug: textValue(item.slug, item.id, item.url),
    cover: textValue(
      item.cover,
      item.image,
      item.thumbnail,
      item.poster,
      item.img
    ),
    description: textValue(item.description, item.synopsis, item.sinopsis),
    status: textValue(item.status),
    type: textValue(item.type, item.kind),
    rating: item.rating as string | number | undefined,
    latestChapter: textValue(
      item.latestChapter,
      item.latest_chapter,
      item.chapter,
      item.lastChapter
    ),
  };
}

export function normalizeChapter(value: unknown): Chapter {
  const item = asObject(value);

  return {
    ...item,
    title: textValue(item.title, item.name, item.chapter) || "Chapter",
    slug: textValue(item.slug, item.id, item.url),
  };
}

async function request(path: string): Promise<unknown> {
  if (!API_URL) throw new Error("NEXT_PUBLIC_API_URL belum dikonfigurasi.");

  const response = await fetch(`${API_URL}${path}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`API error: HTTP ${response.status}`);
  }

  return response.json();
}

export async function getComics(
  provider: Provider,
  category: "latest" | "popular",
  page = 1
): Promise<Comic[]> {
  const data = await request(`/api/${provider}/${category}?page=${page}`);
  return extractArray(data).map(normalizeComic);
}

export async function searchComics(
  provider: Provider,
  query: string,
  page = 1
): Promise<Comic[]> {
  const data = await request(
    `/api/${provider}/search?q=${encodeURIComponent(query)}&page=${page}`
  );
  return extractArray(data).map(normalizeComic);
}

export async function getComicDetail(
  provider: Provider,
  slug: string
): Promise<Comic> {
  const data = await request(
    `/api/${provider}/detail?slug=${encodeURIComponent(slug)}`
  );

  const obj = asObject(data);
  const nested = obj.data ?? obj.result ?? data;
  return normalizeComic(nested);
}

export async function getChapter(
  provider: Provider,
  slug: string
): Promise<{ data: unknown; images: string[] }> {
  const data = await request(
    `/api/${provider}/chapter?slug=${encodeURIComponent(slug)}`
  );

  const images: string[] = [];
  const seen = new Set<string>();

  function scan(value: unknown, depth = 0) {
    if (depth > 7 || value == null) return;

    if (Array.isArray(value)) {
      value.forEach((item) => scan(item, depth + 1));
      return;
    }

    if (typeof value === "string") {
      if (
        /^https?:\/\//i.test(value) &&
        /\.(jpe?g|png|webp|gif|avif)(\?|#|$)/i.test(value) &&
        !seen.has(value)
      ) {
        seen.add(value);
        images.push(value);
      }
      return;
    }

    if (typeof value === "object") {
      const obj = value as Record<string, unknown>;
      for (const [key, child] of Object.entries(obj)) {
        if (/image|img|picture|page|src|photo/i.test(key)) {
          scan(child, depth + 1);
        } else if (typeof child === "object") {
          scan(child, depth + 1);
        }
      }
    }
  }

  scan(data);
  return { data, images };
}

export function getImage(comic: Comic): string {
  return textValue(comic.cover, comic.image, comic.thumbnail);
}

export function getChapters(comic: Comic): Chapter[] {
  const value = comic.chapters;
  return Array.isArray(value) ? value.map(normalizeChapter) : [];
}
