import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { figma, FigmaError } from '@/lib/figma';
import { analyze, FileRecord, Version } from '@/lib/analysis';
import { parseFileLinks } from '@/lib/file-input';
import { collectVersionHistory } from '@/lib/version-history';
import { pickFrames, mapPreviews } from '@/lib/frame-previews';
import { collectDesign, createDesignCounts, summarizeDesign, designArchetype } from '@/lib/design-analysis';

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Your session has expired. Please reconnect.' }, { status: 401 });
  try {
    const { fileLinks, year, includeDesign, includePreviews } = await request.json();
    if (includeDesign !== undefined && typeof includeDesign !== 'boolean') return NextResponse.json({error:'Invalid design analysis setting.'}, {status:400});
    if (includePreviews !== undefined && typeof includePreviews !== 'boolean') return NextResponse.json({error:'Invalid preview setting.'}, {status:400});
    if ((includeDesign || includePreviews) && !session.content) return NextResponse.json({error:'Reconnect with design-content access before enabling design details.'}, {status:403});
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
      const history=await collectVersionHistory(file.key, query => figma<unknown>(`/files/${encodeURIComponent(file.key)}/versions?${query}`,session.token));
      if(history.available){ versionFiles++; historyKeys.push(file.key); }
      if(history.partial || !history.available) versionHistoryPartial=true;
      versions.push(...history.versions);
    }
    let design;
    if (includeDesign || includePreviews) {
      const counts=createDesignCounts(); let filesAnalyzed=0; let partial=false;
      for (const file of files) {
        try {
          const response=await figma<{document?:unknown}>(`/files/${encodeURIComponent(file.key)}?depth=4`,session.token);
          if (!response.document || typeof response.document !== 'object') { partial=true; if(includePreviews)file.previewStatus='unavailable'; continue; }
          if(includeDesign) {
            const local=createDesignCounts();const localPartial=collectDesign(response.document,local);
            partial=collectDesign(response.document,counts)||localPartial||partial;filesAnalyzed++;
            file.design=summarizeDesign(local,1,1,localPartial);
          }
          if(includePreviews){
            const frames=pickFrames(response.document);
            if(!frames.length){file.previews=[];file.previewStatus='none';}
            else {
              try {
                const q=new URLSearchParams({ids:frames.map(f=>f.id).join(','),format:'png',scale:'0.5'});
                const rendered=await figma<unknown>(`/images/${encodeURIComponent(file.key)}?${q}`,session.token);
                file.previews=mapPreviews(frames,rendered);file.previewStatus=file.previews.length===frames.length?'available':file.previews.length?'partial':'unavailable';
              } catch(e){if(e instanceof FigmaError&&[401,429].includes(e.status))throw e;file.previewStatus='unavailable';}
            }
          }
        } catch (e) {
          if (e instanceof FigmaError && [401,429].includes(e.status)) throw e;
          if(includeDesign)partial=true;if(includePreviews)file.previewStatus='unavailable';
        }
      }
      if(includeDesign)design=summarizeDesign(counts,filesAnalyzed,files.length,partial);
    }
    const result=analyze(files, versions, year, versionFiles, historyKeys);
    const archetype=design ? designArchetype(design) : null;
    return NextResponse.json({ result: { ...result, personality:archetype?.name||(versionHistoryPartial?'No label yet':result.personality), personalityRule:archetype?.rule, versionHistoryPartial, design } }, {headers:{'Cache-Control':'private, no-store'}});
  } catch (e) {
    return NextResponse.json({ error: e instanceof FigmaError ? e.message : 'Could not analyze these files. Please try again.' }, { status: e instanceof FigmaError && e.status >= 400 && e.status <= 599 ? e.status : 500 });
  }
}
