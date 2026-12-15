import type { APIRoute } from 'astro';
import soul27 from '../../data/soul27.json';
import site from '../../data/site.json';

// Read by the Soul27 app's in-app updater. The newest release is always first in src/data/soul27.json.
export const GET: APIRoute = ({ site: astroSite }) => {
  const latest = soul27.releases[0];
  const base = astroSite ?? new URL(site.url);
  return new Response(JSON.stringify({
    versionCode: latest.versionCode,
    versionName: latest.versionName,
    apkUrl: new URL(latest.apk, base).href,
    size: latest.size,
    sha256: latest.sha256,
    releaseDate: latest.date,
    notes: latest.notes,
    page: new URL('/soul27/', base).href,
  }, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
