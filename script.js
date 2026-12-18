{
  // les textes sont dans index.html (provisoires, à réécrire plus tard)
  const ORDRE = ['b1', 'b2', 'b3', 'b4'];
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = document.getElementById('arbre');
  const svg = document.querySelector('.arbre');
  const branches = [...svg.querySelectorAll('.branche')];
  const bulles = [...document.querySelectorAll('.bulle')];
  const grande = document.getElementById('grande');
  const fenetre = document.getElementById('fenetre');
  const volets = [...document.querySelectorAll('.volet')];
  const volees = document.getElementById('volees');
  const large = matchMedia('(min-width:761px)');
  const NS = 'http://www.w3.org/2000/svg';
  // grand écran : chaque point clé a son panneau dans un coin, Clément ouvre un bandeau
  const coinsMode = matchMedia('(min-width:1000px) and (min-height:600px)');
  const coins = [...document.querySelectorAll('.coin')];
  const bandeau = document.getElementById('bandeau');
  const fils = document.getElementById('fils');
  let actif = null, minuterie = null, tour = 0, epingle = false, fin;

  // quelques feuilles s'envolent de la branche touchée
  const envol = g => {
    if (reduit || !g) return;
    const z = g.querySelector('.zone');
    const cx = +z.getAttribute('cx'), cy = +z.getAttribute('cy');
    for (let i = 0; i < 6; i++) {
      const box = document.createElementNS(NS, 'g');
      box.setAttribute('transform', `translate(${cx + (Math.random() - .5) * 90} ${cy + (Math.random() - .5) * 60})`);
      const f = document.createElementNS(NS, 'path');
      f.setAttribute('d', 'M0 0C7-10 19-12 30 0C19 12 7 10 0 0Z');
      f.setAttribute('class', 'volee');
      f.style.setProperty('--tx', `${(Math.random() - .3) * 160}px`);
      f.style.setProperty('--ty', `${110 + Math.random() * 200}px`);
      f.style.setProperty('--tr', `${(Math.random() - .5) * 540}deg`);
      box.append(f); volees.append(box);
      setTimeout(() => box.remove(), 2500);
    }
  };

  // la carte se pose à côté de la bulle, du côté du centre de l'écran
  const place = () => {
    if (actif === null || !large.matches) return;
    const b = bulles.find(x => x.dataset.b === actif).getBoundingClientRect();
    const s = scene.getBoundingClientRect();
    const w = grande.offsetWidth, h = grande.offsetHeight, ecart = 18;
    const versGauche = b.left + b.width / 2 > s.left + s.width / 2;
    let x = (versGauche ? b.left - ecart - w : b.right + ecart) - s.left;
    x = Math.max(12, Math.min(s.width - w - 12, x));
    let y = b.top + b.height / 2 - h / 2 - s.top;
    y = Math.max(84, Math.min(s.height - h - 12, y));
    grande.style.left = `${x}px`; grande.style.top = `${y}px`;
  };
  const hauteur = place;

  const choisir = (cle, source) => {
    const ouvrait = actif === null;
    actif = cle;
    clearTimeout(fin);
    arreteRoue();
    const b = bulles.find(x => x.dataset.b === cle);
    bulles.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-expanded', x === b); });
    if (coinsMode.matches) {
      scene.classList.add('ouvert');
      coins.forEach(c => { const a = c.dataset.b === cle; c.classList.toggle('ouvert', a); c.querySelector('.coin-tete').setAttribute('aria-expanded', a); });
      bandeau.classList.toggle('ouvert', cle === 'b4'); bandeau.setAttribute('aria-hidden', cle !== 'b4');
      filsOn(cle); relance(900);
      if (source === 'arbre' && cle !== 'b4') envol(branches.find(g => g.dataset.b === cle));
      if (scrollY > 40) scene.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth' });
      return;
    }
    volets.forEach(v => { const a = v.dataset.b === cle; v.classList.toggle('actif', a); v.inert = !a; });
    grande.dataset.b = cle;
    scene.classList.add('ouvert');
    if (ouvrait || grande.hidden) {
      grande.classList.add('fixe');
      grande.hidden = false;
      place();
      void grande.offsetWidth;
      grande.classList.remove('fixe');
      grande.classList.add('pret');
      if (source === 'clavier') setTimeout(() => document.getElementById('fermer').focus({ preventScroll: true }), 50);
    } else place();
    if (source === 'arbre' && cle !== 'b4') envol(branches.find(g => g.dataset.b === cle));
    if (scrollY > 40) scene.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth' });
  };

  const fermer = () => {
    if (actif === null) return;
    epingle = false; clearTimeout(survolT);
    const b = bulles.find(x => x.dataset.b === actif);
    actif = null;
    grande.classList.remove('pret');
    scene.classList.remove('ouvert');
    bulles.forEach(x => { x.classList.remove('on'); x.setAttribute('aria-expanded', false); });
    coins.forEach(c => { c.classList.remove('ouvert'); c.querySelector('.coin-tete').setAttribute('aria-expanded', false); });
    bandeau.classList.remove('ouvert'); bandeau.setAttribute('aria-hidden', true);
    filsOn(null);
    if (grande.contains(document.activeElement)) b.focus({ preventScroll: true });
    fin = setTimeout(() => { if (actif === null) grande.hidden = true; }, reduit ? 0 : 230);
    lanceRoue();
  };
  const decale = d => choisir(ORDRE[(ORDRE.indexOf(actif) + d + 4) % 4]);
  let survolT;
  const survole = cle => {
    clearTimeout(survolT);
    if (actif === cle) return;
    survolT = setTimeout(() => choisir(cle), actif === null ? 140 : 220);
  };
  const quitte = () => {
    clearTimeout(survolT);
    if (coinsMode.matches) return;   // sur grand écran, le dernier panneau ouvert reste ouvert
    if (actif !== null && !epingle) survolT = setTimeout(fermer, 420);
  };
  grande.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') clearTimeout(survolT); });
  grande.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') quitte(); });
  grande.addEventListener('pointerdown', () => { epingle = true; });

  bulles.forEach(b => {
    b.setAttribute('aria-expanded', false);
    b.setAttribute('aria-controls', 'grande');
    b.addEventListener('click', e => { e.stopPropagation(); clearTimeout(survolT); epingle = true; if (actif !== b.dataset.b) choisir(b.dataset.b, e.detail === 0 ? 'clavier' : 'arbre'); });
    // à la souris : la bulle s'ouvre dès qu'on passe dessus
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') survole(b.dataset.b); });
    b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') quitte(); });
    const g = branches.find(x => x.dataset.b === b.dataset.b);
    b.addEventListener('mouseenter', () => g?.classList.add('survol'));
    b.addEventListener('mouseleave', () => g?.classList.remove('survol'));
  });
  coins.forEach(c => {
    const cle = c.dataset.b, tete = c.querySelector('.coin-tete'), g = branches.find(x => x.dataset.b === cle);
    c.addEventListener('click', e => e.stopPropagation());
    tete.addEventListener('click', e => {
      e.stopPropagation(); clearTimeout(survolT);
      if (actif === cle && epingle) fermer(); else { epingle = true; choisir(cle); }
    });
    tete.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') survole(cle); });
    tete.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') quitte(); });
    tete.addEventListener('mouseenter', () => g?.classList.add('survol'));
    tete.addEventListener('mouseleave', () => g?.classList.remove('survol'));
  });
  bandeau.addEventListener('click', e => e.stopPropagation());

  // fils : de chaque bulle de verre jusqu'à son panneau
  const filsG = {};
  coins.forEach(c => {
    const g = document.createElementNS(NS, 'g'), p = document.createElementNS(NS, 'path'), o = document.createElementNS(NS, 'circle');
    o.setAttribute('r', 3.5); g.append(p, o); fils.append(g); filsG[c.dataset.b] = { g, p, o, c };
  });
  const filsOn = cle => Object.entries(filsG).forEach(([k, f]) => f.g.classList.toggle('on', k === cle));
  const trace = () => {
    if (!coinsMode.matches) return;
    const s = scene.getBoundingClientRect();
    Object.entries(filsG).forEach(([k, f]) => {
      const L = bulles.find(x => x.dataset.b === k).getBoundingClientRect();
      const H = f.c.querySelector('.coin-tete').getBoundingClientRect();
      const droite = H.left > L.right;
      const ex = (droite ? H.left : H.right) - s.left, ey = H.top + H.height / 2 - s.top;
      const cx = L.left + L.width / 2 - s.left, cy = L.top + L.height / 2 - s.top, r = L.width / 2 + 6;
      let dx = ex - cx, dy = ey - cy; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const sx = cx + dx * r, sy = cy + dy * r, k1 = Math.max(20, (d - r) * .45);
      f.p.setAttribute('d', `M${sx.toFixed(1)} ${sy.toFixed(1)}C${(sx + dx * k1).toFixed(1)} ${(sy + dy * k1).toFixed(1)} ${(ex + (droite ? -k1 : k1)).toFixed(1)} ${ey.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`);
      f.o.setAttribute('cx', ex.toFixed(1)); f.o.setAttribute('cy', ey.toFixed(1));
    });
  };
  let finT = 0, boucle = false;
  const anime = () => { trace(); if (performance.now() < finT) requestAnimationFrame(anime); else boucle = false; };
  const relance = (ms = 1000) => { finT = Math.max(finT, performance.now() + ms); if (!boucle) { boucle = true; requestAnimationFrame(anime); } };
  relance(4500);
  document.fonts?.ready.then(() => relance(300));
  addEventListener('resize', () => relance(400));
  scene.addEventListener('pointermove', () => relance(1100));
  coinsMode.addEventListener('change', () => { fermer(); relance(400); });

  branches.forEach(g => g.addEventListener('click', e => { e.stopPropagation(); epingle = true; choisir(g.dataset.b, 'arbre'); }));
  document.getElementById('fermer').addEventListener('click', fermer);
  grande.addEventListener('click', e => e.stopPropagation());
  scene.addEventListener('click', () => fermer());   // toucher à côté referme
  addEventListener('keydown', e => {
    if (actif === null) return;
    if (e.key === 'Escape') fermer();
    if (grande.contains(document.activeElement) && e.key === 'ArrowRight') decale(1);
    if (grande.contains(document.activeElement) && e.key === 'ArrowLeft') decale(-1);
  });
  addEventListener('resize', hauteur);
  // au doigt : glisser pour passer d'une bulle à l'autre
  let x0 = null;
  fenetre.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  fenetre.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) decale(dx < 0 ? 1 : -1);
  });

  // tant que rien n'est ouvert, les bulles s'allument chacune leur tour
  const montre = cle => {
    bulles.forEach(b => b.classList.toggle('eveil', b.dataset.b === cle));
    branches.forEach(g => g.classList.toggle('survol', g.dataset.b === cle));
    coins.forEach(c => c.classList.toggle('eveil', c.dataset.b === cle));
    Object.entries(filsG).forEach(([k, f]) => f.g.classList.toggle('eveil', k === cle));
  };
  const arreteRoue = () => {
    clearInterval(minuterie); minuterie = null;
    bulles.forEach(b => b.classList.remove('eveil'));
    branches.forEach(g => g.classList.remove('survol'));
    coins.forEach(c => c.classList.remove('eveil'));
    Object.values(filsG).forEach(f => f.g.classList.remove('eveil'));
  };
  const lanceRoue = () => {
    if (reduit || minuterie) return;
    minuterie = setInterval(() => { tour = (tour + 1) % 4; montre(ORDRE[tour]); }, 2200);
  };
  if (!reduit) setTimeout(() => { if (actif === null) { montre('b1'); lanceRoue(); } }, 3400);

  // la barre prend un fond dès qu'on descend
  const haut = document.getElementById('haut');
  const colle = () => haut.classList.toggle('colle', scrollY > 10);
  addEventListener('scroll', colle, { passive: true }); colle();

  // l'arbre suit doucement la souris
  const cadre = scene;
  if (!reduit) addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = cadre.getBoundingClientRect();
    cadre.style.setProperty('--mx', Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2))).toFixed(3));
    cadre.style.setProperty('--my', Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2))).toFixed(3));
  });

  // pollen doré
  const cv = document.getElementById('pollen');
  const ctx = cv.getContext('2d');
  let grains = [];
  const taille = () => {
    const d = devicePixelRatio || 1;
    cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    grains = Array.from({ length: 36 }, () => ({ x: Math.random() * cv.clientWidth, y: Math.random() * cv.clientHeight, r: .8 + Math.random() * 2, v: .12 + Math.random() * .4, p: Math.random() * 6.28 }));
  };
  const dessine = t => {
    ctx.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
    ctx.fillStyle = '#b8863a';
    for (const g of grains) {
      g.y -= g.v; g.x += Math.sin(t / 1600 + g.p) * .35;
      if (g.y < -10) { g.y = cv.clientHeight + 10; g.x = Math.random() * cv.clientWidth; }
      ctx.globalAlpha = .25 + .3 * Math.sin(t / 900 + g.p);
      ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, 6.283); ctx.fill();
    }
    requestAnimationFrame(dessine);
  };
  const ro = new ResizeObserver(taille); ro.observe(cv);
  if (!reduit) requestAnimationFrame(dessine);

  // photos : bande doublée pour un défilement sans fin
  const defile = document.getElementById('defile');
  const base = [...defile.children];
  while (defile.children.length < 8) base.forEach(f => { const c = f.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.querySelector('img').alt = ''; defile.append(c); });

  // avis : la bande est doublée pour défiler sans fin
  const bande = document.getElementById('avis-defile');
  [...bande.children].forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); bande.append(c); });

  document.getElementById('annee').textContent = new Date().getFullYear();

  const EMAIL = 'contact@exemple.fr'; // à remplacer par l'e-mail de Clément
  document.getElementById('formulaire').addEventListener('submit', ev => {
    ev.preventDefault();
    const f = ev.target;
    const sujet = `Demande de contact : ${f.nom.value} (${f.commune.value})`;
    const corps = `Bonjour,\n\n${f.message.value}\n\n${f.nom.value}, ${f.commune.value}\nPour me joindre : ${f.joindre.value}\n`;
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`;
    document.getElementById('retour').textContent = `Si rien ne s'ouvre, écrivez à ${EMAIL}.`;
  });
}
