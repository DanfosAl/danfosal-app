// Qiraja: machines rented out by the day. The screens are js/lease/lease-ui.js - the same file as
// Danfosal's Service › Leases (resources/app/www/app/lease/), shown here in Albanian.
// The agreement prints from the Danfosal page on danfosal-app.web.app, opened in the browser
// (main.js sends http(s) links there), the same way the warranty card does.
import { renderHeader, renderAuroraBackground, announceConnection } from './garanci-shared.js';
import { db, ready, showError } from './garanci-app.js';
import { mountLeases } from './lease/lease-ui.js';

const $ = id => document.getElementById(id);
$('header-slot').outerHTML = renderHeader('qira');
$('app-root').insertAdjacentHTML('afterbegin', renderAuroraBackground());
const printUrl = id => `https://danfosal-app.web.app/lease-agreement.html?id=${encodeURIComponent(id)}`;

ready.then(() => {
    announceConnection('connected');
    mountLeases($('lease-root'), { db, lang: 'sq', app: 'Garanci', openPrint: id => window.open(printUrl(id), '_blank') });
}).catch(error => showError($('lease-error'), error));
