(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PortesPartners = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var partners = {
    everaldo: { id: 'everaldo', name: 'Everaldo', link: true },
    portes: { id: 'portes', name: 'Portes', link: false },
    none: { id: 'none', name: 'Sem parceiro identificado', link: false }
  };
  var domains = ['viabilidade-estrategica.porteseng.com.br', 'lp.portesnegocios.com.br'];
  function get(id) { return typeof id === 'string' && Object.prototype.hasOwnProperty.call(partners, id) ? partners[id] : null; }
  function fromPath(path) {
    var match = String(path || '').match(/^\/([a-z0-9-]+)\/?$/);
    var partner = match && get(match[1]);
    return partner && partner.link ? partner : null;
  }
  function domain(value) {
    var name = String(value || '').toLowerCase().split(':')[0];
    return domains.includes(name) ? name : '';
  }
  function entryPath(value) {
    var path = String(value || '');
    return ['/', '/index.html', '/analise', '/analise/'].includes(path) || fromPath(path) ? path : '';
  }
  function defaultPartner(host) { return get(domain(host) === domains[0] ? 'portes' : 'none'); }
  return { get: get, fromPath: fromPath, domain: domain, entryPath: entryPath, defaultPartner: defaultPartner };
});
