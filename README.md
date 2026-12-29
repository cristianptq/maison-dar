# Maison Dar — magazin static

Site-ul folosește HTML, CSS și JavaScript simplu. Nu are server propriu, bază de date, conturi, biblioteci plătite sau dependențe de instalat. Catalogul se încarcă din `data/baskets.json`, iar textele și datele firmei se editează direct în fișiere.

## Deschidere și publicare

Nu deschide `index.html` prin dublu-click: browserul poate bloca încărcarea catalogului JSON. Rulează un server static din folderul proiectului, de exemplu în PowerShell:

```powershell
py -m http.server 8080
```

Apoi deschide `http://localhost:8080`. Dacă această comandă nu este disponibilă, folosește un server static simplu din editorul tău.

Poți publica fișierele din folderul `gift-basket-copilot` direct, fără build:

- **Netlify:** conectează repository-ul și setează `gift-basket-copilot` ca director publicat; nu este necesară o comandă de build.
- **GitHub Pages:** workflow-ul din `.github/workflows/pages.yml` publică automat site-ul la fiecare actualizare a ramurii `main`. În repository, deschide **Settings → Pages** și selectează **GitHub Actions** ca sursă. După prima publicare, site-ul va fi disponibil la `https://cristianptq.github.io/maison-dar/`. Site-ul este public.
- **Vercel:** folosește folderul ca proiect static și nu seta o comandă de build.

HTTPS este recomandat când activezi un furnizor de formulare.

## Adăugarea sau editarea unui coș

Deschide `data/baskets.json`. Catalogul este o listă JSON; fiecare coș are:

- `id`: identificator unic, cu litere mici și cratime;
- `name`, `description`, `tier`, `tierId`, `price`;
- opțional, `discountPrice`, `lowestPrice30Days` pentru o reducere și `gomagWidgetId` pentru butonul de cumpărare Gomag;
- `occasion`: una sau mai multe ocazii. Valorile recomandate sunt `Crăciun`, `Paște`, `1 și 8 Martie`, `Aniversare`, `Nou-născut`, `Mulțumesc` și `Corporate`;
- `alcohol`: `true` sau `false`;
- `stock`: `available` sau `out-of-stock`; opțional, setează `active` la `false` ca să ascunzi un produs;
- `photos`: trei imagini, în ordinea imagine completă, detaliu și ambalare. Înlocuiește URL-urile demonstrative cu propriile imagini;
- `items`: conținutul, cantitatea/volumul și producătorul fiecărui produs;
- `ingredients`, `allergens`, `producerContact`: informațiile afișate pe pagina coșului.

Păstrează JSON-ul valid: ghilimele duble, virgulă între câmpuri, fără virgulă după ultimul câmp. Copiază un obiect existent ca șablon și schimbă `id`-ul.

### Schimbarea prețurilor și reduceri

Editează `price` în lei (RON). La reducere, adaugă și `discountPrice` și `lowestPrice30Days`, de exemplu:

```json
"price": 250,
"discountPrice": 220,
"lowestPrice30Days": 250
```

Site-ul afișează prețul redus și cel mai mic preț din ultimele 30 de zile. Păstrează un istoric corect al prețurilor înainte de a publica o reducere și verifică regulile aplicabile produselor perisabile.

## Conectarea formularelor

Formularele pentru coșuri personalizate, companii, contact și notificarea de retragere trimit către un serviciu găzduit. Nu trimit nimic până nu este configurat endpoint-ul.

1. Creează un formular la furnizorul ales, de exemplu Formspree, și configurează notificările către adresa ta.
2. În `config.js`, setează `formEndpoint` la endpoint-ul public primit de la furnizor:

   ```js
   formEndpoint: "https://formspree.io/f/ID-UL-TAU"
   ```

3. Configurează în contul furnizorului mesajul automat de confirmare pentru câmpul `email`. Confirmarea automată prin e-mail nu este trimisă de site-ul static.
4. Fă o trimitere de test pentru fiecare formular și verifică notificarea, răspunsul automat, protecția anti-spam și informarea de confidențialitate.

Toate formularele folosesc același endpoint și includ câmpul `formType`. Dacă vrei formulare sau reguli distincte, configurează endpoint-uri separate și adaptează `app.js`. Nu pune chei secrete într-un site static.

Cererea pentru coșul personalizat este împărțită în preferințe, restricții, livrare, facturare și contact. Bugetul minim este 100 lei; datele de facturare apar doar dacă clientul cere factură. Zona se selectează înaintea metodei: în Sibiu și maximum 30 km sunt disponibile curier, locker și ridicare; pentru alte localități sunt disponibile doar curier și locker. Termenele minime în zile lucrătoare sunt curier — aceeași zi în zona locală, o zi în rest; ridicare — aceeași zi în zona locală; locker EasyBox/FANBox — două zile. Weekendurile sunt excluse din calcul; sărbătorile legale și disponibilitatea se confirmă separat. Zona este declarată de client, nu verificată automat; site-ul nu trimite adresa către un serviciu de geolocalizare.

## Checkout găzduit (Gomag sau Shopify)

Coșul „Mulțumesc din inimă” este conectat prin butonul Gomag cu ID-ul widgetului `2`, configurat în `data/baskets.json`. Widgetul este încărcat o singură dată de la `maisondar.gomag.ro` și afișează butonul în pagina coșului și în bara fixă de pe mobil. Pentru a conecta un alt produs, configurează produsul și butonul de cumpărare în Gomag, verifică prețul și moneda, apoi setează `gomagWidgetId` pe ID-ul nou. Nu copia codul script în șablonul paginii: paginile sunt randate din JavaScript, iar scripturile inserate ca HTML nu se execută.

Pentru coșul conectat, prețul afișat pe site trebuie să corespundă cu produsul Gomag. În exemplul actual, prețul este 119 RON, prețul obișnuit este 149 RON, iar cel mai mic preț din ultimele 30 de zile este 149 RON. Actualizează aceste câmpuri în ambele locuri și verifică stocul înainte de publicare. Adresa și livrarea se introduc la checkout-ul Gomag; mesajul cadou și data preferată funcționează numai dacă ai configurat colectarea lor acolo. Site-ul nu transmite aceste câmpuri către Gomag.

Înainte de lansare, verifică fluxul Gomag pe telefon și desktop fără a finaliza o comandă reală și completează informațiile despre procesarea datelor în paginile de confidențialitate/cookie-uri. Butonul și limba interfeței de checkout sunt controlate de Gomag; configurează separat limbile magazinului, deoarece selectorul de limbă al site-ului nu traduce conținutul extern. Coșurile fără `gomagWidgetId` păstrează butonul placeholder. `checkoutUrl` rămâne disponibil pentru integrarea generică și se setează în `config.js`; poți include `{productId}` în URL.

## Date de completat înainte de lansare

Editează `config.js` cu numele firmei, adresa, numărul Registrului Comerțului, CUI-ul, telefonul, e-mailul, programul și linkul WhatsApp. Valorile demonstrative trebuie înlocuite.

Textele din paginile juridice sunt șabloane, nu consultanță juridică. Completează condițiile comerciale, costurile și termenele reale, operatorul de date, destinatarii și perioadele de păstrare; solicită verificarea lor de către un specialist. Păstrează pictograma/linkul SAL și linkul ANPC. Actualizează politica de confidențialitate când alegi furnizori externi.

Site-ul pornește în română și oferă comutatoare RO, EN și DE în meniul principal. Alegerea limbii se păstrează în browser. Traducerile pentru engleză și germană sunt în `i18n/en.json` și `i18n/de.json`; fiecare cheie este textul românesc exact afișat de site, iar valoarea este traducerea. Când modifici un text în `app.js`, `index.html` sau `data/baskets.json`, actualizează aceeași cheie în ambele fișiere de limbă. Numele de producători și marca rămân neschimbate.

Lista ocaziilor din filtre și din formular este sortată alfabetic după limba de afișare. Pentru bugetul personalizat, câmpul acceptă numai valori de minimum 100 RON și afișează un mesaj de eroare lângă câmp când valoarea este prea mică.
