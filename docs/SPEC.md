# Specificație — Maison Dar

## Scop și arhitectură

Magazin static, găzduit ca fișiere HTML/CSS/JavaScript. Catalogul este în `data/baskets.json`. Nu există server personalizat, bază de date, conturi, panou de administrare sau plăți proprii.

Solicitările sunt trimise către un furnizor de formulare configurat în `config.js`. Coșul „Mulțumesc din inimă” folosește butonul de cumpărare Gomag cu ID-ul `2`; pagina afișează prețul 119 RON, prețul obișnuit 149 RON și cel mai mic preț anterior de 30 de zile de 149 RON. Alte coșuri rămân pe placeholder până la configurarea unui checkout găzduit.

Interfața poate fi afișată în română, engleză sau germană. Traducerile sunt păstrate în `i18n/en.json` și `i18n/de.json`, iar limba aleasă este memorată local în browser.

## Pagini

- Acasă: coșuri recomandate, colecții pe ocazii, promisiune de livrare și linkuri SAL/ANPC.
- Coșuri: filtre după nivel de preț, ocazie și alcool.
- Detaliu coș: fotografii, produse, cantități, ingrediente, alergeni și preț. Pentru coșurile cu `gomagWidgetId`, comanda se finalizează în Gomag; mesajul cadou și data preferată se colectează numai dacă sunt configurate acolo.
- Coș personalizat: buget de minimum 100 lei, cu validare vizibilă pentru valori mai mici, și secțiuni pentru preferințe de cadou, restricții, livrare/adresă, facturare opțională și contact; propunerea se trimite în maximum o zi lucrătoare.
- Corporate: cerere de ofertă pentru cantități, branding și facturare.
- Povestea noastră, Contact și Livrare/FAQ.
- Termeni, confidențialitate, cookie-uri, retur și notificare online de retragere. Textele legale sunt șabloane.
- Coșuri, Coș personalizat, Corporate, Povestea noastră și Contact au același banner burgundy cu text alb și imagine cadou; pe desktop titlul este pe un singur rând, iar bannerul are 268 px înălțime.

## Catalog

Fiecare coș conține identificator, nume, nivel, preț RON, ocazii, indicator alcool, stoc, fotografii și produse. Fiecare produs are nume, cantitate/volum și producător. Ingrediente, alergeni și contacte de producători trebuie completate și verificate de operator înainte de lansare.

La reduceri, datele `discountPrice` și `lowestPrice30Days` afișează prețul redus și cel mai mic preț din perioada de referință. Operatorul trebuie să țină evidența corectă a prețurilor și să verifice regulile aplicabile.

## Formulare și checkout

Formularele nu trimit date până când `formEndpoint` nu este setat. Răspunsul automat prin e-mail se activează în contul furnizorului de formulare. Site-ul indică explicit când formularul nu este conectat. Zona de livrare se selectează înaintea metodei: în Sibiu + 30 km sunt disponibile curier, locker și ridicare; în alte localități sunt disponibile doar curier și locker. Termenele minime în zile lucrătoare sunt curier: aceeași zi în Sibiu + 30 km, altfel 1 zi; ridicare: aceeași zi în Sibiu + 30 km; locker EasyBox/FANBox: 2 zile. Weekendurile sunt excluse din calcul, iar sărbătorile legale se confirmă separat. Zona este aleasă de client și nu se verifică prin geolocalizare.

Pentru coșul Gomag, stocul, coșul și finalizarea comenzii sunt gestionate de Gomag. Widgetul este încărcat programatic o singură dată și afișat în pagina produsului și în bara fixă mobilă; site-ul nu transmite către acesta valorile din câmpuri de mesaj sau livrare. Pentru celelalte coșuri, butonul generic rămâne dezactivat cât timp `checkoutUrl` este gol. Linkul generic poate conține `{productId}`.

Ocaziile din listele derulante sunt sortate alfabetic după limba selectată. Traducerile includ și textele produselor, formularelor, paginilor juridice, navigării, atributelor accesibile și textelor alternative ale imaginilor.

## Cerințe de lansare

- Înlocuiește datele demonstrative din `config.js`, fotografiile și conținutul produselor.
- Completează datele reale de contact ale producătorilor și verifică etichetele de ingrediente/alergeni.
- Configurează, testează și documentează furnizorii terți pentru formulare și checkout.
- Înlocuiește și verifică textele juridice cu un specialist; completează operatorul, condițiile comerciale, livrarea, confidențialitatea și păstrarea datelor.
- Publică pe o platformă statică prin HTTPS și trimite formulare de test înainte de lansare.
