'use client';

import { useState, useRef } from 'react';
import type { StudyFields } from '@/lib/study-fields';
import { MediaField } from './media-field';
import { renderStudyContent } from '@/lib/study-preview';
import { Preview } from './preview';

function RichText({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const editor = useRef<HTMLDivElement>(null);
  const [initial] = useState(value);
  const commands = [['Heading', 'formatBlock', 'h3'], ['Bold', 'bold'], ['Italic', 'italic'],
    ['Bullets', 'insertUnorderedList'], ['Numbered list', 'insertOrderedList'], ['Quote', 'formatBlock', 'blockquote']];
  return <div className="grid gap-2">
    <p className="text-sm font-semibold">{label}</p>
    <div className="flex flex-wrap gap-2 rounded-t-lg border border-outline-variant p-2" role="toolbar" aria-label={`${label} formatting`}>
      {commands.map(([title, command, argument]) => <button key={command + title} type="button"
        className="rounded px-2 text-sm hover:bg-surface-container-high" onMouseDown={(event) => event.preventDefault()} onClick={() => {
          editor.current?.focus();
          document.execCommand(command, false, argument);
          if (editor.current) onChange(editor.current.innerHTML);
        }}>{title}</button>)}
    </div>
    <div ref={editor} role="textbox" aria-label={label} aria-multiline="true"
      contentEditable className="field study-copy min-h-36" onDrop={(event) => event.preventDefault()}
      onPaste={(event) => {
        event.preventDefault();
        document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
        onChange(event.currentTarget.innerHTML);
      }}
      onInput={(event) => onChange(event.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: initial }} />
  </div>;
}

export function CaseStudyFields({ initial, saved, currentThumbnail }: { initial: StudyFields; saved?: StudyFields; currentThumbnail: string }) {
  const [data, setData] = useState(initial);
  const [showSaved, setShowSaved] = useState(false);
  function update<Key extends keyof StudyFields>(key: Key, value: StudyFields[Key]) {
    setData((current) => ({ ...current, [key]: value }));
  }
  const input = (label: string, value: string, setter: (value: string) => void) => <label className="admin-label">{label}
    <input className="field" value={value} onChange={(event) => setter(event.target.value)} />
  </label>;
  const title = (label: string) => <h3 className="border-b border-outline-variant pb-2 text-headline-sm">{label}</h3>;
  const add = (label: string, action: () => void) => <button type="button" className="justify-self-start rounded border border-outline-variant px-3 py-1" onClick={action}>+ {label}</button>;
  const remove = (action: () => void) => <button type="button" className="justify-self-start text-sm text-error" onClick={action}>Remove row</button>;

  const preview = renderStudyContent(showSaved && saved ? saved : data) ||
    '<p class="p-6">Project images, challenge, solution and results will appear here as you add them.</p>';
  return <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
    <div className="grid min-w-0 gap-5">
    <input type="hidden" name="study_fields" value={JSON.stringify(data)} />
    <div className="rounded-xl border border-outline-variant p-3">
      <p className="mb-2 text-sm text-on-surface-variant">Shown on the Home and Work cards.</p>
      <MediaField label="Client thumbnail" value={data.thumbnail ?? currentThumbnail} crop={data.thumbnailPosition ?? 'center'} onChange={(value) => update('thumbnail', value)} />
      {(data.thumbnail ?? currentThumbnail) && <label className="admin-label mt-3">Thumbnail crop
        <select className="field" value={data.thumbnailPosition ?? 'center'} onChange={(event) => {
          const position = event.target.value as StudyFields['thumbnailPosition'];
          setData((current) => ({ ...current, thumbnail: current.thumbnail ?? currentThumbnail, thumbnailPosition: position }));
        }}>
          {(['center','top','bottom','left','right'] as const).map((point) => <option key={point}>{point}</option>)}
        </select>
      </label>}
    </div>
    <MediaField label="Case study hero image" value={data.image} onChange={(value) => update('image', value)} />
    {title('Key stats')}
    <div className="grid gap-3 md:grid-cols-3">
      {data.stats.map((stat,index) => <div key={index}>{input(`Stat ${index + 1}`, stat, (value) =>
        update('stats', data.stats.map((old, i) => i === index ? value : old)))}</div>)}
    </div>
    {title('Case study details')}
    <div className="grid gap-3 md:grid-cols-2">
      {([['Client','client'],['Industry','industry'],['Duration','duration'],['Services provided','services']] as const)
        .map(([label,key]) => <div key={key}>{input(label,data[key],(value) => update(key,value))}</div>)}
    </div>
    <RichText label="Challenge" value={data.challenge} onChange={(value) => update('challenge', value)} />
    <RichText label="Solution" value={data.solution} onChange={(value) => update('solution', value)} />
    {title('Case study images')}
    {data.images.map((image, index) => <div className="grid gap-2" key={index}>
      <MediaField label={`Gallery image ${index + 1}`} value={image.url} onChange={(url) =>
        update('images', data.images.map((item, i) => i === index ? { ...item, url } : item))} />
      {input('Image description', image.alt, (alt) => update('images', data.images.map((item, i) => i === index ? { ...item, alt } : item)))}
      {remove(() => update('images', data.images.filter((_, i) => i !== index)))}
    </div>)}
    {data.images.length < 12 && add('Add image', () => update('images', [...data.images, { alt: '', url: '' }]))}
    {title('Case study reels')}
    {data.reels.map((reel,index) => <div className="grid gap-2" key={index}>
      {input('Reel or video URL', reel, (value) => update('reels', data.reels.map((old,i) => i === index ? value : old)))}
      {remove(() => update('reels', data.reels.filter((_, i) => i !== index)))}
    </div>)}
    {data.reels.length < 12 && add('Add reel', () => update('reels', [...data.reels,'']))}
    {title('Project results')}
    {data.results.map((result,index) => <div className="grid gap-3 rounded-lg border border-outline-variant p-3 md:grid-cols-3" key={index}>
      {([['Metric name','metric'],['Value','value'],['Growth','growth']] as const).map(([label,key]) => <div key={key}>
        {input(label,result[key],(value) => update('results', data.results.map((old,i) => i === index ? { ...old, [key]: value } : old)))}
      </div>)}
      {remove(() => update('results', data.results.filter((_,i) => i !== index)))}
    </div>)}
    {data.results.length < 12 && add('Add result', () => update('results', [...data.results, { metric: '', value: '', growth: '' }]))}
    {title('Testimonial')}
    <label className="admin-label">Quote<textarea className="field" rows={3} value={data.quote} onChange={(event) => update('quote',event.target.value)} /></label>
    <div className="grid gap-3 md:grid-cols-2">
      {input('Author',data.author,(value) => update('author',value))}
      {input('Role',data.role,(value) => update('role',value))}
    </div>
    </div>
    <div className="grid min-w-0 gap-2 self-start xl:sticky xl:top-24">
      {saved && <button type="button" onClick={() => setShowSaved(!showSaved)} className="justify-self-start rounded border border-outline-variant px-3 py-1 text-sm">
        {showSaved ? 'Show draft' : 'Compare with last saved version'}
      </button>}
      <Preview html={preview} showingPublished={showSaved} />
    </div>
  </div>;
}

export function ResumeField({ current, choices }: { current: string; choices: { id: string; filename: string }[] }) {
  const [id, setId] = useState(current);
  const [uploaded, setUploaded] = useState('');
  return <>
    <label className="admin-label">Public résumé
      <select className="field" name="resume_id" value={id} onChange={(event) => setId(event.target.value)}>
        <option value="">Hide download link</option>
        {choices.map((pdf) => <option key={pdf.id} value={pdf.id}>{pdf.filename}</option>)}
        {uploaded && !choices.some((pdf) => pdf.id === uploaded) && <option value={uploaded}>Newly uploaded PDF</option>}
      </select>
    </label>
    <MediaField label="Résumé PDF" pdf value={id && `/media/${id}`} onChange={(url) => {
      const next = url.split('/').pop() ?? '';
      if (next) setUploaded(next);
      setId(next);
    }} />
  </>;
}
