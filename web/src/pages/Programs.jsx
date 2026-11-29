/** All programmes. Each card opens that programme's own page (Program.jsx). */
import { useEffect } from 'react';
import { G, t, tr } from '../lib/gigf.js';
import { A } from '../ui/nav.jsx';
import { PageHero, programsSorted, INLINE_IMG } from '../ui/common.jsx';

const picture = (u) => (INLINE_IMG.test(u || '') ? u : G.safeUrl(u, ''));

export function AwarenessButton({ p, size = '' }) {
  const a = G.awarenessFor(p);
  return a ? <A className={'btn btn-primary aware-btn ' + size} data-notr="" to={a.href}>{'📰 ' + a.label}</A> : null;
}

function Card({ p }) {
  const href = G.programHref(p);
  return (
    <article className="card lift prog-card reveal" id={p.slug} data-id={p.id}>
      <A className="img" to={href} aria-label={tr(p.title)} style={{ backgroundImage: `url('${picture(p.img)}')` }}>{picture(p.img) && <img src={picture(p.img)} alt="" loading="lazy" />}<span className="ico">{p.icon}</span></A>
      <div className="card-body">
        <h4><A to={href}>{tr(p.title)}</A></h4><p>{tr(p.tagline)}</p>
        <div className="prog-btns"><A className="btn btn-ghost btn-sm" to={href}>{t('btn.know') + ' →'}</A><AwarenessButton p={p} size="btn-sm" /></div>
      </div>
    </article>
  );
}

export default function Programs({ route }) {
  const wanted = programsSorted().find((p) => p.slug === route.anchor);
  // an old address such as programs.html#cow-protection now opens that programme's own page
  useEffect(() => { if (wanted) location.replace('#program?p=' + wanted.slug); }, [wanted]);
  return (
    <>
      <PageHero title={t('page.programs')} lead="Tap any card to read more, donate or volunteer." />
      <section className="section"><div className="wrap"><div className="grid g3" id="progGrid">
        {programsSorted().map((p) => <Card key={p.id} p={p} />)}
      </div></div></section>
    </>
  );
}
