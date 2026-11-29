/** General settings. The controls themselves are drawn by the shared js/settings.js, as on the live site. */
import { useEffect, useRef } from 'react';
import { G, t } from '../lib/gigf.js';
import { PageHero } from '../ui/common.jsx';

export default function Settings() {
  const box = useRef(null);
  useEffect(() => G.settingsPage.mount(box.current), []);
  return (
    <>
      <PageHero title={t('nav.settings')} badge={false} />
      <section className="section"><div className="wrap"><div id="settingsBox" className="set-grid" ref={box} /></div></section>
    </>
  );
}
