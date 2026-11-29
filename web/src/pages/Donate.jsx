/**
 * Donate. The form, UPI payment and status screens are the shared script js/upi.js (one copy of the money rules
 * for both versions of the site); React only gives it a place on the page.
 */
import { useEffect, useRef } from 'react';
import { G, t } from '../lib/gigf.js';
import { requireLogin } from '../ui/nav.jsx';
import { PageHero } from '../ui/common.jsx';

export default function Donate() {
  const box = useRef(null);
  useEffect(() => G.donate.mount(box.current, { requireLogin: (next) => requireLogin('donate', next) }), []);
  return (
    <>
      <PageHero title={t('page.donate')} lead="Every contribution helps us plant, protect and empower." />
      <section className="section"><div className="wrap"><div id="donateRoot" ref={box} /></div></section>
    </>
  );
}
