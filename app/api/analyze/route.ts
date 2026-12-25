import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { figma, FigmaError } from '@/lib/figma';
import { analyze, FileRecord, Version } from '@/lib/analysis';
import { parseFileLinks } from '@/lib/file-input';
import { collectDesign, createDesignCounts, summarizeDesign, designArchetype } from '@/lib/design-analysis';

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Your session has expired. Please reconnect.' }, { status: 401 });
  try {
    const { fileLinks, year, includeDesign } = await request.json();
    if (includeDesign !== undefined && typeof includeDesign !== 'boolean') return NextResponse.json({error:'Invalid design analysis setting.'}, {status:400});
    if (includeDesign && !session.content) return NextResponse.json({error:'Reconnect with design-content access before enabling design details.'}, {status:403});
    let keys: string[];
    try { keys = parseFileLinks(fileLinks); } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Invalid file links.' }, { status: 400 }); }
    if (!Number.isInteger(year) || year < 2015 || year > new Date().getFullYear()) return NextResponse.json({ error: 'Choose a valid year.' }, { status: 400 });
    const files: FileRecord[] = [];
    for (const key of keys) {
      try {
        const meta = await figma<{file?: {name?: unknown; last_touched_at?: unknown; folder_name?: unknown; editor_type?: unknown}}>(`/files/${encodeURIComponent(key)}/meta`, session.token);
        if (typeof meta.file?.name !== 'string' || typeof meta.file.last_touched_at !== 'string' || !Number.isFinite(Date.parse(meta.file.last_touched_at))) throw new Error('Invalid file metadata');
        files.push({ key, name: meta.file.name.slice(0, 200), last_modified: meta.file.last_touched_at, folder_name: typeof meta.file.folder_name === 'string' ? meta.file.folder_name.slice(0, 200) : undefined, editor_type: typeof meta.file.editor_type === 'string' ? meta.file.editor_type.slice(0, 40) : undefined });
      } catch (e) {
        if (e instanceof FigmaError && [401,429,500,502,503,504].includes(e.status)) throw e;
        if (e instanceof FigmaError && [403,404].includes(e.status)) return NextResponse.json({ error: 'Figma could not access one of those files. Check that each link is correct and that your connected account can open it.' }, { status: e.status });
        throw e;
      }
    }
    let versionFiles = 0;
    const versions: Version[] = [];
    const historyKeys: string[] = [];
    let versionHistoryPartial = false;
    for (const file of files) {
      try {
        let q = new URLSearchParams({ page_size: '100' });
        const seen = new Set<string>();
        for (let page = 0; page < 5; page++) {
          if (seen.has(q.toString())) { versionHistoryPartial = true; break; }
          seen.add(q.toString());
          const v = await figma<{versions: Version[]; pagination?: {next_page?: string}}>(`/files/${encodeURIComponent(file.key)}/versions?${q}`, session.token);
          if (!Array.isArray(v.versions)) break;
          if (page === 0) { versionFiles++; historyKeys.push(file.key); }
          versions.push(...v.versions.filter(x => typeof x.created_at === 'string').map(x => ({created_at:x.created_at, file_key:file.key})));
          const next = v.pagination?.next_page;
          if (!next) break;
          const nextUrl = new URL(next);
          const allowed = ['page_size', 'column', 'secondary_column', 'after', 'before', 'secondary_after', 'secondary_before'];
          const nextQuery = new URLSearchParams();
          for (const param of allowed) { const value = nextUrl.searchParams.get(param); if (value) nextQuery.set(param, value); }
          if ((!nextQuery.has('after') && !nextQuery.has('before')) || page === 4) { versionHistoryPartial = true; break; }
          q = nextQuery;
        }
      } catch (e) {
        if (e instanceof FigmaError && (e.status === 401 || e.status === 429)) throw e;
        versionHistoryPartial = true;
      }
    }
    let design;
    if (includeDesign) {
      const counts=createDesignCounts(); let filesAnalyzed=0; let partial=false;
      for (const file of files) {
        try {
          const document=await figma<{document?:unknown}>(`/files/${encodeURIComponent(file.key)}?depth=4`,session.token);
          if (!document.document || typeof document.document !== 'object') { partial=true; continue; }
          partial=collectDesign(document.document,counts)||partial; filesAnalyzed++;
        } catch (e) {
          if (e instanceof FigmaError && e.status===401) throw e;
          partial=true;
        }
      }
      design=summarizeDesign(counts,filesAnalyzed,files.length,partial);
    }
    const result=analyze(files, versions, year, versionFiles, historyKeys);
    const archetype=design ? designArchetype(design) : null;
    return NextResponse.json({ result: { ...result, personality:archetype?.name||result.personality, personalityRule:archetype?.rule, versionHistoryPartial, design } });
  } catch (e) {
    return NextResponse.json({ error: e instanceof FigmaError ? e.message : 'Could not analyze these files. Please try again.' }, { status: e instanceof FigmaError && e.status >= 400 && e.status <= 599 ? e.status : 500 });
  }
}
