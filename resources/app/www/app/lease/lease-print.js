// The lease agreement on A4 (lease-agreement.html?id=…): the contract in Albanian, the handover and
// return protocols, the photos and a copy of the ID, ready to print in 2 copies and sign by hand.
// Danfosal opens it in its own window (Save PDF there); Danfos Garanci and the phone open the
// hosted page (danfosal-app.web.app) in the browser, where it prints or saves as PDF.
//
// The terms follow the Albanian Civil Code (Law 7850/1994): lease art. 801-821, delay 450 and 482,
// set-off 514-516, surety 585-600 (600: sue the guarantor within 6 months), onerous clauses
// approved separately in writing 686, express termination 702. Personal data: Law 124/2024.
// lease-agreement.html?demo=person|company|returned shows made-up data, without signing in.
import {
    COMPANY, GRADES, METHODS, ID_TYPES, DAY, LATE_LIMIT_DAYS, SETTLE_DAYS, DEPOSIT_BACK_DAYS, ID_PHOTO_MONTHS,
    toMs, num, round2, totalDays, dueAt, rentAgreed, paid, eurSq, eurWordsSq, dateSq, timeSq, customerName, personName
} from './lease-core.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const params = new URLSearchParams(location.search);
const $ = id => document.getElementById(id);
const blank = (w = 38) => `<span class="blank" style="min-width:${w}mm"></span>`;
const or = (v, w) => String(v ?? '').trim() ? esc(v) : blank(w);
const box = on => `<span class="box">${on ? '✓' : ''}</span>`;
const sq = obj => obj ? obj.sq : '';
const opts = { photos: true, idCopy: true };

// ------------------------------------------------------------------ the document
function agreement(l, photos, settings) {
    const company = l.customerType === 'company';
    const p = l.person || {}, c = l.company || {}, co = l.conditionOut || {}, m = l.machine || {};
    const start = toMs(l.startAt), due = dueAt(l), days = totalDays(l), rent = rentAgreed(l);
    const rentIn = paid(l, 'rent'), depIn = paid(l, 'deposit');
    const firstRent = (l.payments || []).find(x => x.kind === 'rent'), firstDep = (l.payments || []).find(x => x.kind === 'deposit');
    const prepaid = l.status === 'draft' ? (l.plan?.prepaid ?? rent) : rentIn;
    const deposit = l.status === 'draft' ? num(l.deposit) : (depIn || num(l.deposit));
    const rep = String(settings.representative || '').trim();
    const mark = l.status === 'draft' ? 'DRAFT – JO PËR NËNSHKRIM' : l.status === 'cancelled' ? 'ANULUAR' : '';
    const idDoc = `${sq(ID_TYPES[p.idType] || ID_TYPES.id)} nr. ${or(p.idNumber, 30)}${p.idExpiry ? `, e vlefshme deri më ${esc(dateSq(toMs(p.idExpiry)))}` : ''}`;
    const out = photos.filter(x => x.kind === 'out'), back = photos.filter(x => x.kind === 'return'), ids = photos.filter(x => x.kind === 'id');
    const r = l.return || null;

    const personRows = `
        <tr><th>Emri dhe mbiemri</th><td><b>${or(personName(l), 60)}</b></td><th>Atësia</th><td>${or(p.fatherName, 25)}</td></tr>
        <tr><th>Numri personal</th><td class="mono">${or(p.personalNo, 30)}</td><th>Datëlindja</th><td>${p.birthDate ? esc(dateSq(toMs(p.birthDate))) : blank(25)}</td></tr>
        <tr><th>Dokumenti</th><td colspan="3">${idDoc}</td></tr>
        <tr><th>Adresa e banimit</th><td colspan="3">${or([p.address, p.city].filter(Boolean).join(', '), 90)}</td></tr>
        <tr><th>Telefoni</th><td>${or(p.phone, 30)}</td><th>E-mail</th><td>${or(p.email, 30)}</td></tr>`;

    const parties = `
    <h2>PALËT</h2>
    <table class="grid parties"><tr><td class="party">
        <div class="tag">QIRADHËNËSI</div>
        <b>${esc(COMPANY.name)}</b>, NIPT <b>${esc(COMPANY.nipt)}</b>, me seli në ${esc(COMPANY.address)}, tel. ${esc(COMPANY.phone)}, e-mail ${esc(COMPANY.email)},
        përfaqësuar nga ${rep ? `<b>${esc(rep)}</b>` : blank(45)}, Administrator (më poshtë “Qiradhënësi”).
    </td></tr><tr><td class="party">
        <div class="tag">QIRAMARRËSI</div>
        ${company ? `<p style="margin:0 0 1.5mm"><b>${or(c.name, 60)}</b>, NIPT <b class="mono">${or(c.nipt, 28)}</b>, me seli në ${or(c.address, 70)}${c.phone ? `, tel. ${esc(c.phone)}` : ''}${c.email ? `, e-mail ${esc(c.email)}` : ''},
            përfaqësuar nga personi i mëposhtëm${p.role ? `, në cilësinë e <b>${esc(p.role)}</b>` : ', në cilësinë e ' + blank(35)}, i cili e merr Makinerinë në dorëzim dhe garanton personalisht detyrimet e shoqërisë (neni 12) (më poshtë “Qiramarrësi”).</p>`
            : `<p style="margin:0 0 1.5mm">Personi fizik i mëposhtëm (më poshtë “Qiramarrësi”):</p>`}
        <table class="kv">${personRows}</table>
    </td></tr></table>
    <p class="pre">Palët, me vullnet të lirë dhe të plotë, në zbatim të neneve 801 e vijues të Kodit Civil të Republikës së Shqipërisë, lidhin këtë kontratë qiraje me kushtet e mëposhtme.</p>`;

    const accessoryText = (l.accessories || []).length ? (l.accessories || []).map(a => `${esc(a.name)} × ${esc(a.qty || 1)}`).join('; ') : 'Pa aksesorë';
    const table1 = `
    <h2>TABELA 1 – MAKINERIA</h2>
    <table class="kv">
        <tr><th>Makineria</th><td colspan="3"><b>${or(m.name, 80)}</b></td></tr>
        <tr><th>Kodi i produktit</th><td>${or(m.code, 30)}</td><th>Numri serial</th><td class="mono"><b>${or(m.serialNumber, 35)}</b></td></tr>
        <tr><th>Gjendja në dorëzim</th><td${m.hourMeter || co.hourMeter ? '' : ' colspan="3"'}>${esc(sq(GRADES[co.grade]) || '')}</td>${m.hourMeter || co.hourMeter ? `<th>Numëruesi i orëve</th><td>${or(co.hourMeter, 20)}${co.hourMeter ? ' orë' : ''}</td>` : ''}</tr>
        <tr><th>Aksesorët</th><td colspan="3">${accessoryText}</td></tr>
        <tr><th>Vlera e zëvendësimit</th><td colspan="3"><b>${num(m.replacementValue) ? eurSq(m.replacementValue) : blank(25)}</b>${num(m.replacementValue) ? ` (${esc(eurWordsSq(m.replacementValue))})` : ''} – shuma që paguhet në rast humbjeje, vjedhjeje ose shkatërrimi të plotë (pika 8.2)</td></tr>
    </table>`;

    const exts = (l.extensions || []).map(x => `+${esc(x.days)} ditë (${esc(dateSq(toMs(x.at)))})`).join(', ');
    const table2 = `
    <h2>TABELA 2 – AFATI DHE PAGESAT</h2>
    <table class="kv">
        <tr><th>Dorëzimi</th><td><b>${start ? `${esc(dateSq(start))}, ora ${esc(timeSq(start))}` : blank(35)}</b></td><th>Kohëzgjatja</th><td><b>${esc(days)} ditë</b> (çdo ditë 24 orë)${exts ? `<br><span class="small">nga të cilat zgjatje: ${exts}</span>` : ''}</td></tr>
        <tr><th>Kthimi deri më</th><td colspan="3"><b>${start ? `${esc(dateSq(due))}, ora ${esc(timeSq(due))}` : blank(35)}</b> (me tolerancë 1 orë), në magazinën e Qiradhënësit: ${esc(COMPANY.depot)}</td></tr>
        <tr><th>Vendi i përdorimit</th><td colspan="3">${or(l.placeOfUse, 90)}</td></tr>
        <tr><th>Qëllimi i përdorimit</th><td colspan="3">${or(l.purpose, 90)}</td></tr>
        <tr><th>Qiraja ditore</th><td>${eurSq(l.dailyPrice)} me TVSH</td><th>Qiraja për periudhën</th><td><b>${eurSq(rent)}</b><br><span class="small">${esc(eurWordsSq(rent))}</span></td></tr>
        <tr><th>Paguar në dorëzim</th><td colspan="3">${eurSq(prepaid)}${firstRent?.method || l.plan?.prepaidMethod ? `, ${esc(sq(METHODS[firstRent?.method || l.plan?.prepaidMethod]))}` : ''}${firstRent?.receipt || l.plan?.receipt ? `, fatura nr. ${esc(firstRent?.receipt || l.plan?.receipt)}` : ''}</td></tr>
        <tr><th>Depozita e garancisë</th><td colspan="3"><b>${eurSq(deposit)}</b> (${esc(eurWordsSq(deposit))})${firstDep?.method || l.plan?.depositMethod ? `, ${esc(sq(METHODS[firstDep?.method || l.plan?.depositMethod]))}` : ''} – i kthehet Qiramarrësit në kthimin e Makinerisë, sipas nenit 4</td></tr>
    </table>
    ${String(l.specialTerms || '').trim() ? `<div class="special"><b>Kushte të veçanta të rëna dakord:</b> ${esc(l.specialTerms).replace(/\n/g, '<br>')}</div>` : ''}`;

    const terms = `
    <h2 class="terms-h">KUSHTET E KONTRATËS</h2>
    <div class="terms">
    <h3>Neni 1 – Objekti dhe pronësia</h3>
    <p>1.1 Qiradhënësi i jep Qiramarrësit në përdorim të përkohshëm, kundrejt qirasë ditore, makinerinë dhe aksesorët e përshkruar në Tabelën 1 (më poshtë “Makineria”), për qëllimin dhe në vendin e treguar në Tabelën 2.</p>
    <p>1.2 Makineria mbetet gjatë gjithë kohës pronë e Qiradhënësit. Qiramarrësi nuk ka të drejtë ta shesë, ta lërë peng ose garanci, ta japë me nënqira ose në përdorim të të tretëve, t’ia kalojë këtë kontratë një tjetri, ta nxjerrë jashtë territorit të Republikës së Shqipërisë ose ta zhvendosë nga vendi i përdorimit pa pëlqimin me shkrim të Qiradhënësit (neni 818 i Kodit Civil).</p>
    <p>1.3 Kur të tretë pretendojnë të drejta mbi Makinerinë ose ajo sekuestrohet, Qiramarrësi njofton menjëherë Qiradhënësin dhe deklaron se Makineria është pronë e Qiradhënësit (neni 811).</p>
    <h3>Neni 2 – Afati, dita e qirasë dhe kthimi</h3>
    <p>2.1 Qiraja fillon në datën dhe orën e dorëzimit të shënuar në Tabelën 2 dhe zgjat për numrin e ditëve të rëna dakord. Një ditë qiraje është një periudhë 24-orëshe, e llogaritur nga ora e dorëzimit.</p>
    <p>2.2 Qiramarrësi e kthen Makinerinë në magazinën e Qiradhënësit, në orarin e punës, jo më vonë se data dhe ora e kthimit në Tabelën 2. Për kthimin jepet një tolerancë prej 1 (një) ore; çdo periudhë 24-orëshe e filluar pas tolerancës llogaritet si ditë e plotë qiraje.</p>
    <p>2.3 Afati zgjatet vetëm me marrëveshje të palëve, edhe me mesazh të shkruar (WhatsApp, SMS ose e-mail), dhe me pagesën paraprake të ditëve shtesë. Kontrata mbaron me mbarimin e afatit, pa qenë nevoja për njoftim (neni 820). Mbajtja e Makinerisë pas afatit nuk e përtërin kontratën: Qiradhënësi e kundërshton që tani përtëritjen e heshtur të saj (neni 821).</p>
    <p>2.4 Qiramarrësi mund ta kthejë Makinerinë para afatit. Në këtë rast i kthehet qiraja e paguar për ditët e plota të papërdorura, të llogaritura sipas pikës 2.2.</p>
    <h3>Neni 3 – Qiraja dhe pagesat</h3>
    <p>3.1 Shumat e kësaj kontrate janë në euro, me TVSH të përfshirë. Qiraja për periudhën e rënë dakord paguhet paraprakisht, në dorëzim. Pagesa mund të bëhet edhe në lekë, me kursin zyrtar të Bankës së Shqipërisë të ditës së pagesës.</p>
    <p>3.2 Për çdo pagesë Qiradhënësi lëshon faturë tatimore sipas legjislacionit në fuqi. Pagesat mbi kufirin që legjislacioni tatimor lejon për pagesat me para në dorë kryhen vetëm nëpërmjet bankës.</p>
    <p>3.3 Për çdo shumë të papaguar në afat, Qiramarrësi paguan kamatën ligjore nga dita e vonesës, pa cenuar të drejtën e Qiradhënësit për shpërblimin e dëmit më të madh (neni 450).</p>
    <h3>Neni 4 – Depozita e garancisë</h3>
    <p>4.1 Në dorëzim, Qiramarrësi i jep Qiradhënësit shumën e Tabelës 2 si depozitë garancie, për të siguruar përmbushjen e detyrimeve të tij sipas kësaj kontrate. Depozita nuk është kapar në kuptim të nenit 601 të Kodit Civil, nuk është sigurim dhe nuk e kufizon përgjegjësinë e Qiramarrësit.</p>
    <p>4.2 Depozita i kthehet Qiramarrësit pasi Makineria të jetë kthyer dhe kontrolluar, zakonisht në ditën e kthimit dhe jo më vonë se ${DEPOSIT_BACK_DAYS} (shtatë) ditë pune pas saj. Depozita nuk prodhon interes.</p>
    <p>4.3 Palët bien dakord që Qiradhënësi të kompensojë nga depozita (nenet 514–516 të Kodit Civil) çdo shumë që Qiramarrësi i detyrohet sipas kësaj kontrate: qiranë e papaguar dhe ditët e vonesës, koston e riparimit të dëmtimeve, vlerën e aksesorëve që mungojnë, pastrimin dhe shpenzime të tjera të dokumentuara. Llogaritja i jepet Qiramarrësit me shkrim në Procesverbalin e kthimit (Shtojca 2). Kur depozita nuk mjafton, Qiramarrësi paguan diferencën brenda ${SETTLE_DAYS} (pesë) ditëve nga njoftimi.</p>
    <p>4.4 Kur shuma e një dëmtimi kontestohet, Qiradhënësi mban nga depozita vetëm shumën e kontestuar dhe kthen pjesën tjetër.</p>
    <h3>Neni 5 – Dorëzimi dhe gjendja e Makinerisë</h3>
    <p>5.1 Makineria dorëzohet në gjendjen e përshkruar në Tabelën 1 dhe në Procesverbalin e dorëzimit (Shtojca 1), e provuar në prani të Qiramarrësit, me aksesorët e listuar dhe me fotografitë e bëra në dorëzim, të cilat janë pjesë e kësaj kontrate (neni 814).</p>
    <p>5.2 Qiramarrësi deklaron se e ka kontrolluar Makinerinë, se ajo punon dhe i përshtatet nevojës së tij, se ka marrë udhëzimet për përdorimin e sigurt dhe se nuk ka vërejtje të tjera përveç atyre të shënuara në Shtojcën 1.</p>
    <h3>Neni 6 – Përdorimi dhe kujdesi</h3>
    <p>6.1 Qiramarrësi e përdor Makinerinë me kujdes, vetëm për qëllimin e rënë dakord dhe sipas natyrës së saj (neni 812), sipas udhëzimeve të prodhuesit, dhe vetëm nga persona madhorë të udhëzuar për përdorimin e saj.</p>
    <p>6.2 Ndalohet: hapja, riparimi ose ndryshimi i Makinerisë; përdorimi me detergjentë, lëndë ose aksesorë të papërshtatshëm; lidhja me rrjet elektrik ose ujë të papërshtatshëm; lënia në ngricë me ujë brenda; përdorimi në kushte që rrezikojnë njerëzit, sendet ose vetë Makinerinë.</p>
    <p>6.3 Mirëmbajtja e përditshme gjatë përdorimit (pastrimi pas përdorimit, filtrat, rezervuarët) është në ngarkim të Qiramarrësit; riparimet e tjera i kryen Qiradhënësi (neni 805), përveç kur dëmi është shkaktuar nga Qiramarrësi.</p>
    <p>6.4 Qiradhënësi ka të drejtë ta shohë Makinerinë në vendin e përdorimit, me njoftim paraprak të arsyeshëm.</p>
    <h3>Neni 7 – Defektet gjatë qirasë</h3>
    <p>7.1 Në rast defekti ose avarie, Qiramarrësi ndalon menjëherë përdorimin dhe njofton Qiradhënësin po atë ditë. Riparimi nga të tretë nuk lejohet.</p>
    <p>7.2 Kur defekti nuk vjen nga faji i Qiramarrësit, Qiradhënësi, sipas zgjedhjes së tij, e riparon Makinerinë ose e zëvendëson me një të ngjashme brenda një kohe të arsyeshme; për ditët kur Makineria nuk ka qenë e përdorshme për këtë shkak, qiraja nuk paguhet ose kthehet (neni 809).</p>
    <p>7.3 Përveç rasteve me dashje ose pakujdesi të rëndë, Qiradhënësi nuk përgjigjet për fitimin e munguar, ndërprerjen e punës ose dëme të tjera të tërthorta nga mospërdorimi i Makinerisë.</p>
    <h3>Neni 8 – Rreziku, humbja, vjedhja dhe dëmtimi</h3>
    <p>8.1 Nga dorëzimi deri në kthim, Qiramarrësi përgjigjet për humbjen, vjedhjen, shkatërrimin dhe dëmtimin e Makinerisë dhe të aksesorëve (neni 813). Konsumimi i zakonshëm nga përdorimi i rregullt dhe vjetërsia nuk përbëjnë dëmtim (neni 814).</p>
    <p>8.2 Në rast humbjeje, vjedhjeje ose shkatërrimi të plotë, Qiramarrësi paguan vlerën e zëvendësimit të Tabelës 1, si dhe qiranë deri në ditën kur njofton Qiradhënësin me shkrim. Vjedhja denoncohet menjëherë në polici dhe kopja e kallëzimit i dorëzohet Qiradhënësit brenda 24 orëve.</p>
    <p>8.3 Dëmtimet riparohen vetëm nga Qiradhënësi ose nga servisi i autorizuar. Qiramarrësi paguan koston e riparimit sipas faturës ose preventivit të servisit, por jo më shumë se vlera e zëvendësimit.</p>
    <p>8.4 Qiramarrësi përgjigjet për dëmet që u shkaktohen të tretëve nga përdorimi i Makinerisë gjatë qirasë dhe e mban Qiradhënësin të pacenuar nga pretendimet e tyre.</p>
    <p>8.5 Gjatë vonesës në kthim, Qiramarrësi mban rrezikun edhe për humbjen ose dëmtimin aksidental të Makinerisë (neni 482).</p>
    <h3>Neni 9 – Kthimi i Makinerisë</h3>
    <p>9.1 Makineria kthehet e pastër dhe e zbrazët, me të gjithë aksesorët, në gjendjen në të cilën u mor, përveç konsumimit të zakonshëm. Kthimi kontrollohet në prani të Qiramarrësit dhe shënohet në Procesverbalin e kthimit (Shtojca 2), me fotografi.</p>
    <p>9.2 Kur Makineria kthehet e papastër, Qiradhënësi ngarkon koston e arsyeshme të pastrimit; aksesorët që mungojnë paguhen me vlerën e shënuar për to ose, në mungesë të saj, me çmimin e tyre aktual të shitjes.</p>
    <p>9.3 Kur Qiramarrësi nuk qëndron në kontrollin e kthimit, gjendja e konstatuar dhe e fotografuar nga Qiradhënësi vlen si e pranuar prej tij, përveç provës së kundërt.</p>
    <h3>Neni 10 – Vonesa në kthim</h3>
    <p>10.1 Për çdo ditë të filluar vonese pas tolerancës, Qiramarrësi paguan qiranë ditore të kësaj kontrate deri në kthimin e Makinerisë, pa nevojë për njoftim, si dhe dëmin e mëtejshëm (neni 815).</p>
    <p>10.2 Kur vonesa kalon ${LATE_LIMIT_DAYS} (tre) ditë dhe Qiramarrësi nuk e kthen Makinerinë ose nuk përgjigjet, Qiradhënësi mund ta deklarojë kontratën të zgjidhur (neni 702) dhe të kërkojë kthimin e menjëhershëm të Makinerisë, duke iu drejtuar edhe policisë, prokurorisë ose gjykatës. Shpenzimet për rikthimin e saj i paguan Qiramarrësi.</p>
    <h3>Neni 11 – Zgjidhja e kontratës</h3>
    <p>11.1 Qiradhënësi mund ta zgjidhë kontratën me njoftim me shkrim, me efekt të menjëhershëm (neni 702), kur Qiramarrësi: a) nuk paguan qiranë ose depozitën; b) e përdor Makinerinë në kundërshtim me nenin 6; c) e jep atë te të tretë ose e zhvendos pa leje; ç) ka dhënë të dhëna të rreme për identitetin e tij ose për shoqërinë; d) vonohet sipas pikës 10.2.</p>
    <p>11.2 Pas zgjidhjes, Qiramarrësi e kthen Makinerinë brenda 24 orëve dhe palët bëjnë llogaritjen sipas neneve 2, 4, 9 dhe 10.</p>
    <h3>Neni 12 – Dorëzania personale (kur Qiramarrësi është shoqëri)</h3>
    <p>12.1 Kur Qiramarrësi është shoqëri, personi fizik që nënshkruan për të bëhet, me nënshkrimin e tij të veçantë në fund të kësaj kontrate, dorëzanës dhe garanton personalisht përmbushjen e të gjitha detyrimeve të Qiramarrësit sipas kësaj kontrate, përfshirë qiranë, vlerën e zëvendësimit, dëmet, kamatat dhe shpenzimet (nenet 585–589 të Kodit Civil).</p>
    <p>12.2 Dorëzanësi përgjigjet solidarisht me Qiramarrësin (neni 590).</p>
    <h3>Neni 13 – Të dhënat personale</h3>
    <p>13.1 Qiradhënësi, si kontrollues, përpunon të dhënat personale të Qiramarrësit, të përfaqësuesit dhe të dorëzanësit (emri, atësia, numri personal, datëlindja, të dhënat dhe fotografia e dokumentit të identifikimit, adresa, telefoni, e-mail-i) vetëm për lidhjen dhe zbatimin e kësaj kontrate, për identifikimin e personit që merr në dorëzim pasurinë e tij, për detyrimet ligjore tatimore e kontabël dhe për mbrojtjen e të drejtave të tij, në përputhje me ligjin nr. 124/2024 “Për mbrojtjen e të dhënave personale”.</p>
    <p>13.2 Fotografitë e dokumentit të identifikimit fshihen ${ID_PHOTO_MONTHS} (gjashtë) muaj pas kthimit të Makinerisë dhe mbylljes së llogarive, përveç kur ka një mosmarrëveshje të hapur, deri në zgjidhjen e saj. Kontrata dhe dokumentet kontabël ruhen për afatet që parashikon ligji.</p>
    <p>13.3 Të dhënat nuk u jepen të tretëve, përveç autoriteteve publike kur ligji e kërkon dhe avokatëve, përmbaruesve, policisë ose gjykatës kur kjo është e nevojshme për mbrojtjen e të drejtave të Qiradhënësit.</p>
    <p>13.4 Personi ka të drejtë të kërkojë informacion, korrigjimin ose fshirjen e të dhënave të tij (kur nuk ka detyrim ligjor për ruajtjen e tyre), të kundërshtojë përpunimin dhe të ankohet te Komisioneri për të Drejtën e Informimit dhe Mbrojtjen e të Dhënave Personale. Kërkesat dërgohen në ${esc(COMPANY.email)}.</p>
    <h3>Neni 14 – Njoftimet</h3>
    <p>Njoftimet bëhen me shkrim në adresat, numrat e telefonit (edhe WhatsApp ose SMS) ose adresat e e-mail-it të kësaj kontrate dhe quhen të marra ditën e dërgimit. Palët njoftojnë menjëherë çdo ndryshim të tyre.</p>
    <h3>Neni 15 – Forca madhore</h3>
    <p>Asnjë palë nuk përgjigjet për mospërmbushjen e shkaktuar nga forca madhore (fatkeqësi natyrore, luftë, vendime të autoriteteve), me kusht që ta njoftojë menjëherë palën tjetër. Vjedhja dhe defektet nga përdorimi nuk janë forcë madhore. Forca madhore nuk e çliron Qiramarrësin nga ruajtja dhe kthimi i Makinerisë sapo kjo të jetë e mundur.</p>
    <h3>Neni 16 – Ligji dhe mosmarrëveshjet</h3>
    <p>Kjo kontratë rregullohet nga ligji shqiptar. Palët përpiqen t’i zgjidhin mosmarrëveshjet me mirëkuptim; në të kundërt, ato zgjidhen nga Gjykata e Shkallës së Parë e Juridiksionit të Përgjithshëm Tiranë. Kur Qiramarrësi është konsumator, kjo nuk i cenon të drejtën t’i drejtohet gjykatës që i njeh ligji, as të drejtat e tjera që i jep legjislacioni për mbrojtjen e konsumatorëve.</p>
    <h3>Neni 17 – Dispozita të fundit</h3>
    <p>17.1 Kontrata hyn në fuqi me nënshkrimin nga palët dhe dorëzimin e Makinerisë. Tabelat 1–2 dhe Shtojcat 1–2 (si dhe kopja e dokumentit të identifikimit, kur bashkëlidhet) janë pjesë përbërëse e saj.</p>
    <p>17.2 Çdo ndryshim bëhet me shkrim. Pavlefshmëria e një dispozite nuk prek dispozitat e tjera.</p>
    <p>17.3 Qiramarrësi deklaron se të dhënat e tij janë të vërteta, se ka zotësi të plotë për të vepruar dhe, kur nënshkruan për një shoqëri, se ka tagrin ta përfaqësojë atë.</p>
    <p>17.4 Kontrata hartohet në gjuhën shqipe, në 2 (dy) kopje origjinale, një për secilën palë. Palët deklarojnë se e kanë lexuar dhe kuptuar, e nënshkruajnë në fund dhe siglojnë çdo faqe.</p>
    </div>`;

    const signLine = (title, name, extra = '') => `<div class="sign"><div class="tag">${title}</div><div class="who">${name}</div>${extra}<div class="line"></div><div class="small">Nënshkrimi${title === 'QIRADHËNËSI' || company && title === 'QIRAMARRËSI' ? ' dhe vula' : ''}</div></div>`;
    const approval = `
    <div class="keep approval">
        <h3>Miratim i veçantë i kushteve (neni 686 i Kodit Civil)</h3>
        <p>Qiramarrësi${company ? ' dhe dorëzanësi' : ''} deklaron se i ka lexuar dhe i miraton veçmas me shkrim këto kushte: pika 1.2 (ndalimi i nënqirasë dhe i zhvendosjes); 2.2 (dita e filluar llogaritet ditë e plotë); 2.3 (kundërshtimi i përtëritjes); 4.3–4.4 (kompensimi nga depozita); 7.3 (kufizimi i përgjegjësisë së Qiradhënësit); 8.1–8.5 (rreziku, humbja dhe vlera e zëvendësimit); 9.3 (konstatimi pa praninë e Qiramarrësit); neni 10 (vonesa); neni 11 (zgjidhja e menjëhershme)${company ? '; neni 12 (dorëzania personale)' : ''}; neni 16 (gjykata kompetente).</p>
        <div class="signs">${signLine('QIRAMARRËSI', esc(customerName(l)) || blank(50))}${company ? signLine('DORËZANËSI', esc(personName(l)) || blank(50)) : '<div class="sign"></div>'}</div>
    </div>`;

    const surety = company ? `
    <div class="keep surety">
        <h3>Deklaratë dorëzanie (neni 12 dhe nenet 585–590 të Kodit Civil)</h3>
        <p>Unë, <b>${or(personName(l), 50)}</b>, me numër personal <b class="mono">${or(p.personalNo, 30)}</b>, ${idDoc}, banues në ${or([p.address, p.city].filter(Boolean).join(', '), 60)},
        deklaroj se bëhem dorëzanës dhe garantoj personalisht dhe solidarisht me shoqërinë <b>${or(c.name, 50)}</b> (NIPT ${or(c.nipt, 25)}) përmbushjen e të gjitha detyrimeve të saj sipas kontratës nr. ${esc(l.leaseNo || '')}.</p>
        <div class="signs"><div class="sign"></div>${signLine('DORËZANËSI', esc(personName(l)) || blank(50))}</div>
    </div>` : '';

    const signatures = `
    <div class="keep">
        <p class="pre" style="margin-top:3mm">Nënshkruar në Tiranë, më ${start ? esc(dateSq(start)) : blank(25)}, në 2 (dy) kopje origjinale.</p>
        <div class="signs">
            ${signLine('QIRADHËNËSI', `${esc(COMPANY.name)}<br>${rep ? esc(rep) : blank(45)}, Administrator`)}
            ${signLine('QIRAMARRËSI', company ? `${or(c.name, 50)}<br>${esc(personName(l))}${p.role ? `, ${esc(p.role)}` : ''}` : (esc(personName(l)) || blank(50)))}
        </div>
    </div>`;

    const photoGrid = (list, max = 9) => opts.photos && list.length ? `<div class="photos">${list.slice(0, max).map(x => `<figure><img src="${x.dataUrl}" alt=""><figcaption>${esc(x.name || '')} · ${esc(dateSq(toMs(x.createdAt)))}</figcaption></figure>`).join('')}</div>
        ${list.length > max ? `<p class="small">+ ${list.length - max} foto të tjera ruhen në dosjen elektronike të kontratës.</p>` : ''}` : list.length ? `<p class="small">${list.length} fotografi ruhen në dosjen elektronike të kontratës ${esc(l.leaseNo || '')}.</p>` : '';

    const annex1 = `
    <section class="annex">
        <h2>SHTOJCA 1 – PROCESVERBAL I DORËZIMIT</h2>
        <p class="pre">Kontrata nr. <b>${esc(l.leaseNo || '')}</b>. Sot, më ${start ? `<b>${esc(dateSq(start))}</b>, ora <b>${esc(timeSq(start))}</b>` : blank(40)}, Qiradhënësi i dorëzoi Qiramarrësit Makinerinë <b>${or(m.name, 60)}</b>, nr. serial <b class="mono">${or(m.serialNumber, 30)}</b>.</p>
        <table class="kv">
            <tr><th>Gjendja</th>${m.hourMeter || co.hourMeter ? `<td>${esc(sq(GRADES[co.grade]) || '')}</td><th>Numëruesi i orëve</th><td>${or(co.hourMeter, 20)}</td>` : `<td colspan="3">${esc(sq(GRADES[co.grade]) || '')}</td>`}</tr>
            <tr><th>Kontrolli</th><td colspan="3">${box(co.tested !== false)} U provua para Qiramarrësit dhe punon &nbsp; ${box(co.instructed !== false)} Iu tregua përdorimi i sigurt &nbsp; ${box(!!co.manual)} Iu dha manuali</td></tr>
            <tr><th>Vërejtje</th><td colspan="3">${String(co.notes || '').trim() ? esc(co.notes).replace(/\n/g, '<br>') : 'Asnjë vërejtje.'}</td></tr>
        </table>
        <table class="grid acc"><tr><th style="width:8mm">Nr.</th><th>Aksesori</th><th style="width:16mm">Sasia</th><th style="width:26mm">Vlera (pika 9.2)</th><th style="width:20mm">Dorëzuar</th></tr>
            ${(l.accessories || []).map((a, i) => `<tr><td>${i + 1}</td><td>${esc(a.name)}</td><td>${esc(a.qty || 1)}</td><td>${num(a.value) ? eurSq(a.value) : ''}</td><td>${box(true)}</td></tr>`).join('') || '<tr><td colspan="5">Pa aksesorë.</td></tr>'}</table>
        ${photoGrid(out)}
        <div class="signs keep">${signLine('DORËZOI (Qiradhënësi)', esc(COMPANY.name))}${signLine('MORI NË DORËZIM (Qiramarrësi)', esc(customerName(l)) || blank(50))}</div>
    </section>`;

    const money = n => eurSq(n);
    const annex2 = r ? `
    <section class="annex">
        <h2>SHTOJCA 2 – PROCESVERBAL I KTHIMIT</h2>
        <p class="pre">Kontrata nr. <b>${esc(l.leaseNo || '')}</b>. Makineria <b>${esc(m.name || '')}</b>, nr. serial <b class="mono">${esc(m.serialNumber || '')}</b>, u kthye më <b>${esc(dateSq(toMs(r.at)))}</b>, ora <b>${esc(timeSq(toMs(r.at)))}</b>.</p>
        <table class="kv">
            <tr><th>Gjendja</th>${r.hourMeter ? `<td>${esc(sq(GRADES[r.grade]) || '')}</td><th>Numëruesi i orëve</th><td>${esc(r.hourMeter)}</td>` : `<td colspan="3">${esc(sq(GRADES[r.grade]) || '')}</td>`}</tr>
            <tr><th>Aksesorët</th><td colspan="3">${(r.missingItems || []).length ? `Mungojnë: ${(r.missingItems || []).map(x => `${esc(x.name)} × ${esc(x.qty || 1)}`).join('; ')}` : 'U kthyen të gjithë.'}</td></tr>
            <tr><th>Vërejtje</th><td colspan="3">${String(r.notes || '').trim() ? esc(r.notes).replace(/\n/g, '<br>') : 'Asnjë vërejtje.'}</td></tr>
        </table>
        <table class="grid calc">
            <tr><td>Ditë të llogaritura (pika 2.2)</td><td>${esc(r.chargedDays)} ditë × ${money(r.daily)} (rënë dakord ${esc(r.agreedDays)}${r.extraDays ? `; vonesë ${esc(r.extraDays)}` : ''}${r.unusedDays ? `; të papërdorura ${esc(r.unusedDays)}` : ''})</td><td>${money(r.rentDue)}</td></tr>
            ${num(r.missing) ? `<tr><td>Aksesorë që mungojnë</td><td></td><td>${money(r.missing)}</td></tr>` : ''}
            ${num(r.damage) ? `<tr><td>Dëmtime / riparim</td><td>${esc(r.damageNote || '')}</td><td>${money(r.damage)}</td></tr>` : ''}
            ${num(r.cleaning) ? `<tr><td>Pastrim</td><td></td><td>${money(r.cleaning)}</td></tr>` : ''}
            ${num(r.other) ? `<tr><td>Të tjera</td><td>${esc(r.otherNote || '')}</td><td>${money(r.other)}</td></tr>` : ''}
            <tr><td>Qira e paguar më parë</td><td></td><td>−${money(r.rentPaid)}</td></tr>
            ${num(r.chargesPaid) ? `<tr><td>Detyrime të paguara më parë</td><td></td><td>−${money(r.chargesPaid)}</td></tr>` : ''}
            <tr><td>Depozita e garancisë</td><td></td><td>${money(r.depositHeld)}</td></tr>
            ${num(r.fromDeposit) ? `<tr><td>Mbajtur nga depozita (pika 4.3)</td><td></td><td>${money(r.fromDeposit)}</td></tr>` : ''}
            ${num(r.rentRefund) ? `<tr><td>Qira e kthyer për ditët e papërdoruara (pika 2.4)</td><td></td><td>${money(r.rentRefund)}</td></tr>` : ''}
            <tr><td><b>Depozita e kthyer Qiramarrësit</b></td><td></td><td><b>${money(r.depositRefund)}</b></td></tr>
            ${num(r.stillOwed) ? `<tr><td><b>Detyrim i mbetur i Qiramarrësit</b> (pika 4.3, brenda ${SETTLE_DAYS} ditëve)</td><td></td><td><b>${money(r.stillOwed)}</b></td></tr>` : ''}
        </table>
        ${photoGrid(back, 6)}
        <div class="signs keep">${signLine('DORËZOI (Qiramarrësi)', esc(customerName(l)))}${signLine('MORI NË DORËZIM (Qiradhënësi)', esc(COMPANY.name))}</div>
    </section>` : `
    <section class="annex">
        <h2>SHTOJCA 2 – PROCESVERBAL I KTHIMIT</h2>
        <p class="pre">Kontrata nr. <b>${esc(l.leaseNo || '')}</b>. Makineria <b>${esc(m.name || '')}</b>, nr. serial <b class="mono">${esc(m.serialNumber || '')}</b>, u kthye më ${blank(30)}, ora ${blank(15)}.</p>
        <table class="kv">
            <tr><th>Gjendja</th>${m.hourMeter || co.hourMeter ? `<td>${blank(55)}</td><th>Numëruesi i orëve</th><td>${blank(20)}</td>` : `<td colspan="3">${blank(90)}</td>`}</tr>
            <tr><th>Aksesorët e kthyer</th><td colspan="3">${(l.accessories || []).map(a => `${box(false)} ${esc(a.name)} × ${esc(a.qty || 1)}`).join(' &nbsp; ') || 'Pa aksesorë.'}</td></tr>
            <tr><th>Dëmtime / vërejtje</th><td colspan="3"><div class="lines"></div></td></tr>
        </table>
        <table class="grid calc">
            <tr><td>Ditë të llogaritura (pika 2.2)</td><td>${blank(20)} ditë × ${eurSq(l.dailyPrice)}</td><td>${blank(22)}</td></tr>
            <tr><td>Dëmtime, aksesorë që mungojnë, pastrim</td><td></td><td>${blank(22)}</td></tr>
            <tr><td>Qira e paguar më parë</td><td></td><td>${blank(22)}</td></tr>
            <tr><td>Mbajtur nga depozita (pika 4.3)</td><td></td><td>${blank(22)}</td></tr>
            <tr><td><b>Depozita e kthyer Qiramarrësit</b></td><td></td><td>${blank(22)}</td></tr>
        </table>
        <div class="signs keep">${signLine('DORËZOI (Qiramarrësi)', esc(customerName(l)) || blank(50))}${signLine('MORI NË DORËZIM (Qiradhënësi)', esc(COMPANY.name))}</div>
    </section>`;

    const annex3 = opts.idCopy && ids.length ? `
    <section class="annex">
        <h2>KOPJE E DOKUMENTIT TË IDENTIFIKIMIT</h2>
        <p class="small">Bashkëlidhur kontratës nr. ${esc(l.leaseNo || '')}, vetëm për identifikimin e Qiramarrësit${company ? ' / përfaqësuesit' : ''}. Fshihet ${ID_PHOTO_MONTHS} muaj pas mbylljes së kontratës (pika 13.2).</p>
        <div class="ids">${ids.map(x => `<img src="${x.dataUrl}" alt="">`).join('')}</div>
    </section>` : '';

    return `
    <header class="head">
        <img src="assets/danfos-logo.jpg" alt="DANFOS">
        <div class="title"><h1>KONTRATË QIRAJE</h1><div class="sub">për makineri dhe pajisje</div>
            <div class="no">Nr. <b>${esc(l.leaseNo || '')}</b> · Tiranë, ${start ? esc(dateSq(start)) : esc(dateSq(Date.now()))}</div>${mark ? `<div class="mark">${mark}</div>` : ''}</div>
    </header>
    <div class="bar"></div>
    ${parties}${table1}${table2}${terms}${signatures}${approval}${surety}${annex1}${annex2}${annex3}`;
}

// ------------------------------------------------------------------ made-up data for ?demo=
function demo(kind) {
    const start = new Date(); start.setHours(10, 0, 0, 0);
    const T = start.getTime(), ts = ms => ({ seconds: ms / 1000 });
    const l = {
        leaseNo: 'QRA-2026-0001', status: 'active', customerType: kind === 'company' ? 'company' : 'person',
        company: kind === 'company' ? { name: 'Shembull Sh.p.k', nipt: 'L00000000X', address: 'Rr. e Shembullit 1, Tiranë', phone: '+355 69 000 0000', email: 'info@shembull.al' } : null,
        person: { firstName: 'Emri', lastName: 'Mbiemri', fatherName: 'Atësia', personalNo: 'A00000000A', idType: 'id', idNumber: '000000000', idExpiry: '2030-01-01', birthDate: '1990-01-01', address: 'Rr. Shembull 2', city: 'Tiranë', phone: '+355 69 000 0001', email: '', role: kind === 'company' ? 'Administrator' : '' },
        machine: { name: 'Kärcher Puzzi 10/1', code: '1.100-130.0', serialNumber: '000000', replacementValue: 520, hourMeter: false },
        accessories: [{ name: 'Grykë dore për tapiceri', qty: 1, value: 45 }, { name: 'Tub thithës 2,5 m', qty: 1, value: 60 }, { name: 'Grykë dyshemeje', qty: 1, value: 55 }],
        conditionOut: { grade: 'very_good', notes: 'Gërvishtje e vogël në kapakun e rezervuarit.', tested: true, instructed: true, manual: true },
        placeOfUse: 'Rr. Shembull 2, Tiranë', purpose: 'Pastrim tapetesh dhe divanesh në shtëpi', specialTerms: '',
        startAt: ts(T), days: 3, dailyPrice: 25, deposit: 150, extensions: [],
        payments: [{ kind: 'rent', amount: 75, method: 'cash', at: ts(T) }, { kind: 'deposit', amount: 150, method: 'cash', at: ts(T) }]
    };
    if (kind === 'returned') {
        Object.assign(l, { status: 'closed', return: { at: ts(T + 3 * DAY + 2 * 3600e3), grade: 'good', notes: 'Kthyer e pastër.', missingItems: [], agreedDays: 3, chargedDays: 4, extraDays: 1, unusedDays: 0, daily: 25, rentDue: 100, rentPaid: 75, chargesPaid: 0, missing: 0, damage: 0, cleaning: 0, other: 0, depositHeld: 150, fromDeposit: 25, rentRefund: 0, depositRefund: 125, stillOwed: 0 } });
    }
    return l;
}

// ------------------------------------------------------------------ page
function setFooter(no) {
    const safe = String(no || '').replace(/[^A-Z0-9-]/gi, '');
    let st = $('page-footer');
    if (!st) { st = document.createElement('style'); st.id = 'page-footer'; document.head.appendChild(st); }
    st.textContent = `@page { @bottom-left { content: "Kontratë qiraje ${safe}"; } }`;
}

async function main() {
    const id = params.get('id'), demoKind = params.get('demo');
    let lease, photos = [], settings = {};
    try {
        if (demoKind) lease = demo(demoKind);
        else {
            if (!id) throw new Error('Mungon numri i kontratës në adresë.');
            const { db, ready, doc, getDoc, collection, getDocs } = await import('../firebase.js');
            await ready;
            const [snap, ph, st] = await Promise.all([getDoc(doc(db, 'leases', id)), getDocs(collection(db, 'leases', id, 'photos')), getDoc(doc(db, 'leaseSettings', 'main'))]);
            if (!snap.exists()) throw new Error('Kontrata nuk u gjet.');
            lease = { id: snap.id, ...snap.data() };
            photos = ph.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => toMs(a.createdAt) - toMs(b.createdAt));
            settings = st.exists() ? st.data() : {};
        }
    } catch (e) {
        console.error(e);
        $('doc').innerHTML = `<p class="err">Kontrata nuk u hap: ${esc(e.message || e)}</p>`;
        return;
    }
    document.title = `${lease.leaseNo || 'Kontratë'} – ${customerName(lease) || 'Kontratë qiraje'}`;
    setFooter(lease.leaseNo);
    const draw = () => { $('doc').innerHTML = agreement(lease, photos, settings); };
    $('opt-photos').checked = opts.photos; $('opt-id').checked = opts.idCopy;
    $('opt-id').closest('label').hidden = !photos.some(x => x.kind === 'id');
    $('opt-photos').addEventListener('change', e => { opts.photos = e.target.checked; draw(); });
    $('opt-id').addEventListener('change', e => { opts.idCopy = e.target.checked; draw(); });
    const pdf = window.electronAPI && window.electronAPI.savePagePDF;
    $('btn-pdf').hidden = !pdf;
    $('btn-pdf').addEventListener('click', async () => {
        try {
            const r = await window.electronAPI.savePagePDF(`${lease.leaseNo || 'Kontrate'} ${customerName(lease) || ''}`.trim(), { landscape: false, folder: 'Leases', cssPage: true });
            if (r && r.saved) $('status').textContent = `U ruajt: ${r.filePath}`;
        } catch (e) { $('status').textContent = `PDF nuk u ruajt: ${e.message}`; }
    });
    $('btn-print').addEventListener('click', () => window.print());
    $('btn-close').addEventListener('click', () => { if (window.opener || history.length <= 1) window.close(); else history.back(); });
    draw();
    await Promise.all([...document.images].map(img => img.complete ? null : new Promise(res => { img.onload = img.onerror = res; })));
    document.body.dataset.ready = '1';
}
main();
