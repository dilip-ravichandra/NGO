/** One programme on its own page: description, pictures and videos, impact, upcoming events, donate and volunteer. */
import { useEffect } from 'react';
import { G, t, tr } from '../lib/gigf.js';
import { A } from '../ui/nav.jsx';
import { Empty, Words, programsSorted, upcoming, INLINE_IMG } from '../ui/common.jsx';
import { EventCard } from '../ui/cards.jsx';
import { AwarenessButton } from './Programs.jsx';

const picture = (u) => (INLINE_IMG.test(u || '') ? u : G.safeUrl(u, ''));

export default function Program({ route }) {
  const slug = new URLSearchParams(route.search).get('p');
  const p = programsSorted().find((x) => x.slug === slug || x.id === slug);
  useEffect(() => {
    if (!p) return;
    document.title = tr(p.title) + ' | Green India Gokul Foundation';
    const meta = document.querySelector('meta[name=description]');
    if (meta) meta.setAttribute('content', String(tr(p.desc)).slice(0, 160));
  });
  const title = p ? tr(p.title) : 'Programme';
  const media = p ? G.programMedia(p) : null;
  const events = p ? upcoming().filter((e) => e.program === p.id) : [];
  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <div className="crumbs"><A to="index.html">{t('nav.home')}</A>{' › '}<A to="programs.html">{t('nav.programs')}</A>{' › '}<span>{title}</span></div>
          <Words text={title} />
          {p && <p>{tr(p.tagline)}</p>}
        </div>
      </section>
      <section className="section"><div className="wrap prog-page" id="detail">
        {!p ? <Empty icon="🌿">This programme was not found. <A to="programs.html">See all programmes</A></Empty> : (
          <>
            <article className="card card-body detail">
              {picture(p.img) && <img className="detail-img" src={picture(p.img)} alt={title} />}
              <h3>About this programme</h3>
              <p>{tr(p.desc)}</p>
              {(p.initiatives || []).length > 0 && <><h4>What we do</h4><ul className="pg-list">{p.initiatives.map((i, k) => <li key={k}>{tr(i)}</li>)}</ul></>}
              <div className="pg-actions"><A className="btn btn-orange" to="donate.html">{'💚 ' + t('btn.donate')}</A><A className="btn btn-primary" to={'volunteer.html?program=' + p.id}>{'🤝 ' + t('btn.volprog')}</A><AwarenessButton p={p} /></div>
            </article>

            <h3 className="pg-head" id="media">📸 Photos and videos</h3>
            {media.photos.length + media.videos.length > 0 && (
              <div className="detail-media">
                {media.photos.map((m) => <img key={m.src} src={m.src} alt={m.title} loading="lazy" />)}
                {media.videos.map((m) => (m.file
                  ? <video key={m.src} src={m.src + '#t=0.6'} poster={G.posterFor(m.src) || undefined} controls preload={G.posterFor(m.src) ? 'none' : 'metadata'} playsInline aria-label={m.title} />
                  : <a key={m.src} className="link-more" href={m.src} target="_blank" rel="noopener">▶ Watch video</a>))}
              </div>
            )}
            {media.videos.length === 0 && <p className="pg-none">No video has been added for this programme yet.</p>}

            <h3 className="pg-head" id="impact">📊 Impact</h3>
            {(p.impact || []).length > 0
              ? <div className="impact-row">{p.impact.map((m, k) => <span key={k}><b>{m.value}</b> {m.label}</span>)}</div>
              : <p className="pg-none">Impact figures will appear here once the Foundation has recorded them.</p>}

            <h3 className="pg-head" id="upcoming">{'📅 ' + t('home.events')}</h3>
            {events.length > 0
              ? <div className="grid g2">{events.map((e) => <EventCard key={e.id} e={e} />)}</div>
              : <p className="pg-none">No upcoming event is scheduled for this programme yet. <A to="events.html">See all events</A></p>}

            <h3 className="pg-head" id="join">Take part</h3>
            <div className="grid g2">
              <div className="card card-body"><h4>💚 Donate</h4><p>Your donation supports the Foundation’s whole mission, including this programme.</p><A className="btn btn-orange" to="donate.html">{t('btn.donate')}</A></div>
              <div className="card card-body"><h4>🤝 Volunteer</h4><p>Give your time and skills to this programme.</p><A className="btn btn-primary" to={'volunteer.html?program=' + p.id}>{t('btn.volprog')}</A></div>
            </div>

            <h3 className="pg-head">Other programmes</h3>
            <div className="pg-others">{programsSorted().filter((x) => x.id !== p.id).map((x) => <A key={x.id} className="pill" to={G.programHref(x)}>{x.icon + ' ' + tr(x.title)}</A>)}</div>
          </>
        )}
      </div></section>
    </>
  );
}
