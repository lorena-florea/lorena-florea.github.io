// Tiny renderer for the interactive pages (Work, About). No dependencies.
class DCLogic {
  constructor() { this.state = {}; }
  setState(patch) { this.state = Object.assign({}, this.state, patch); window.__dcRender(); }
}
window.DCLogic = DCLogic;
window.__dcBoot = function (Comp) {
  const tpl = document.getElementById('dc-template');
  const root = document.getElementById('dc-root');
  const inst = new Comp();
  const get = (ctx, p) => {
    p = p.trim();
    if (p === 'true') return true;
    if (p === 'false') return false;
    return p.split('.').reduce((o, k) => (o == null ? undefined : o[k]), ctx);
  };
  const interp = (s, ctx) => {
    const m = s.match(/^\s*\{\{([^}]+)\}\}\s*$/);
    if (m) return get(ctx, m[1]);
    return s.replace(/\{\{([^}]+)\}\}/g, (_, p) => { const v = get(ctx, p); return v == null ? '' : v; });
  };
  const walk = (node, ctx, out) => {
    for (const ch of Array.from(node.childNodes)) {
      if (ch.nodeType === 3) {
        out.appendChild(document.createTextNode(ch.textContent.indexOf('{{') >= 0 ? interp(ch.textContent, ctx) : ch.textContent));
        continue;
      }
      if (ch.nodeType !== 1) continue;
      const tag = ch.tagName.toLowerCase();
      if (tag === 'sc-for') {
        const list = interp(ch.getAttribute('list'), ctx) || [];
        const as = ch.getAttribute('as');
        list.forEach((item) => walk(ch, Object.assign({}, ctx, { [as]: item }), out));
        continue;
      }
      if (tag === 'sc-if') {
        if (interp(ch.getAttribute('value'), ctx)) walk(ch, ctx, out);
        continue;
      }
      const el = document.importNode(ch, false);
      for (const a of Array.from(ch.attributes)) {
        const n = a.name;
        if (n.indexOf('hint-') === 0) { el.removeAttribute(n); continue; }
        if (a.value.indexOf('{{') < 0) continue;
        const v = interp(a.value, ctx);
        if (n.indexOf('on') === 0) {
          el.removeAttribute(n);
          if (typeof v === 'function') el.addEventListener(n.slice(2).toLowerCase(), v);
          continue;
        }
        if (v === false || v == null) el.removeAttribute(n);
        else if (v === true) { el.setAttribute(n, ''); if (n in el) { try { el[n] = true; } catch (e) {} } }
        else el.setAttribute(n, v);
      }
      if (tag === 'video' && el.hasAttribute('muted')) el.muted = true;
      walk(ch, ctx, el);
      out.appendChild(el);
    }
  };
  window.__dcRender = () => {
    const frag = document.createDocumentFragment();
    walk(tpl.content, inst.renderVals(), frag);
    root.replaceChildren(frag);
  };
  window.__dcRender();
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !inst.state) return;
    if (inst.state.zoom) inst.setState({ zoom: null });
    else if (inst.state.open) inst.setState({ open: null });
  });
};
