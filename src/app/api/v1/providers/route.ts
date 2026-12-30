import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export type WatchProviderItem = {
  id: number;
  name: string;
  logo: string;
  type: 'stream' | 'rent' | 'buy' | 'free';
};

type TmdbProviderRaw = {
  provider_id: number;
  provider_name: string;
  logo_path?: string;
};

type TmdbCountryResult = {
  link?: string;
  flatrate?: TmdbProviderRaw[];
  free?: TmdbProviderRaw[];
  ads?: TmdbProviderRaw[];
  rent?: TmdbProviderRaw[];
  buy?: TmdbProviderRaw[];
};

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG = 'https://image.tmdb.org/t/p/w92';

async function tmdbFetch(path: string, apiKey?: string, bearer?: string) {
  const url = new URL(`${TMDB_BASE}${path}`);
  const headers: Record<string, string> = { accept: 'application/json' };
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  } else if (apiKey) {
    url.searchParams.set('api_key', apiKey);
  }
  const res = await fetch(url.toString(), { headers, next: { revalidate: 3600 } });
  if (!res.ok) return null;
  return res.json();
}

export async function GET(request: NextRequest) {
  const title = request.nextUrl.searchParams.get('title')?.trim() || '';
  const year = request.nextUrl.searchParams.get('year')?.trim() || '';
  const kind = request.nextUrl.searchParams.get('kind')?.trim().toLowerCase() || '';
  const imdb = request.nextUrl.searchParams.get('imdb')?.trim() || '';

  const apiKey = process.env.TMDB_API_KEY;
  const bearer = process.env.TMDB_ACCESS_TOKEN;

  if (!apiKey && !bearer) {
    return NextResponse.json({
      region: 'IN',
      providers: [] as WatchProviderItem[],
      justWatchLink: title
        ? `https://www.justwatch.com/in/search?q=${encodeURIComponent(title)}`
        : 'https://www.justwatch.com/in',
      configured: false,
    });
  }

  try {
    let tmdbId: number | null = null;
    let mediaType: 'movie' | 'tv' = kind === 'series' || kind === 'tv' ? 'tv' : 'movie';

    if (imdb && /^tt\d+$/i.test(imdb)) {
      const found = (await tmdbFetch(`/find/${encodeURIComponent(imdb)}?external_source=imdb_id`, apiKey, bearer)) as {
        movie_results?: { id: number }[];
        tv_results?: { id: number }[];
      } | null;
      if (found?.movie_results?.[0]?.id) {
        tmdbId = found.movie_results[0].id;
        mediaType = 'movie';
      } else if (found?.tv_results?.[0]?.id) {
        tmdbId = found.tv_results[0].id;
        mediaType = 'tv';
      }
    }

    if (!tmdbId && title) {
      const searchQs = new URLSearchParams({ query: title });
      if (year && mediaType === 'movie') searchQs.set('year', year);
      if (year && mediaType === 'tv') searchQs.set('first_air_date_year', year);
      const searched = (await tmdbFetch(`/search/${mediaType}?${searchQs}`, apiKey, bearer)) as {
        results?: { id: number }[];
      } | null;
      tmdbId = searched?.results?.[0]?.id || null;
    }

    if (!tmdbId) {
      return NextResponse.json({
        region: 'IN',
        providers: [] as WatchProviderItem[],
        justWatchLink: `https://www.justwatch.com/in/search?q=${encodeURIComponent(title)}`,
        configured: true,
      });
    }

    const wp = (await tmdbFetch(`/${mediaType}/${tmdbId}/watch/providers`, apiKey, bearer)) as {
      results?: { IN?: TmdbCountryResult };
    } | null;
    const india = wp?.results?.IN;
    if (!india) {
      return NextResponse.json({
        region: 'IN',
        providers: [] as WatchProviderItem[],
        justWatchLink: `https://www.justwatch.com/in/search?q=${encodeURIComponent(title)}`,
        configured: true,
      });
    }

    const seen = new Set<number>();
    const providers: WatchProviderItem[] = [];
    const addGroup = (list: TmdbProviderRaw[] | undefined, type: WatchProviderItem['type']) => {
      for (const item of list || []) {
        if (seen.has(item.provider_id) || !item.logo_path) continue;
        seen.add(item.provider_id);
        providers.push({
          id: item.provider_id,
          name: item.provider_name,
          logo: `${TMDB_IMG}${item.logo_path}`,
          type,
        });
      }
    };

    addGroup(india.flatrate, 'stream');
    addGroup(india.free, 'free');
    addGroup(india.ads, 'free');
    addGroup(india.rent, 'rent');
    addGroup(india.buy, 'buy');

    return NextResponse.json({
      region: 'IN',
      providers: providers.slice(0, 12),
      justWatchLink: india.link || `https://www.justwatch.com/in/search?q=${encodeURIComponent(title)}`,
      configured: true,
    });
  } catch {
    return NextResponse.json({
      region: 'IN',
      providers: [] as WatchProviderItem[],
      justWatchLink: title
        ? `https://www.justwatch.com/in/search?q=${encodeURIComponent(title)}`
        : 'https://www.justwatch.com/in',
      configured: true,
    });
  }
}
