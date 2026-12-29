import { config } from "./config.js";

const main = document.querySelector("#main");
const footer = document.querySelector("#site-footer");
const occasionList = ["Crăciun", "Paște", "1 și 8 Martie", "Aniversare", "Nou-născut", "Mulțumesc", "Corporate"];
const languageNames = { ro: "Română", en: "English", de: "Deutsch" };
let activeLanguage = ["ro", "en", "de"].includes(localStorage.getItem("cuib-language"))
  ? localStorage.getItem("cuib-language")
  : "ro";
let localeDictionaries = { en: {}, de: {} };
let currentPageTitle = "Coșuri cadou cu rost";
let gomagButtonLoaderStarted = false;
const originalTextNodes = new WeakMap();
const originalAttributes = new WeakMap();
const originalFormMessages = new WeakMap();
const tierNames = {
  small: "Mică bucurie",
  classic: "Clasic",
  premium: "Premium",
  luxury: "Luxury / Corporate"
};
let baskets = [];

function localizedText(source) {
  const translation = localeDictionaries[activeLanguage]?.[source];
  if (translation) return translation;
  if (activeLanguage === "ro") return source;

  const money = source.match(/^(\d+) RON$/);
  if (money) return localizedMoneyText(Number(money[1]));
  const lowestPrice = source.match(/^(· )?Cel mai mic preț în ultimele 30 de zile: (\d+) RON$/);
  if (lowestPrice) {
    const label = activeLanguage === "en"
      ? "Lowest price in the last 30 days"
      : "Niedrigster Preis der letzten 30 Tage";
    return `${lowestPrice[1] || ""}${label}: ${localizedMoneyText(Number(lowestPrice[2]))}`;
  }
  const productSummary = source.match(/^(\d+) produse · (Fără alcool|Conține alcool) · Ocazii: (.+)$/);
  if (productSummary) {
    const occasions = productSummary[3].split(", ").map((occasion) => localizedText(occasion)).join(", ");
    const countLabel = activeLanguage === "en" ? "items" : "Produkte";
    return `${productSummary[1]} ${countLabel} · ${localizedText(productSummary[2])} · ${localizedText("Ocazii")}: ${occasions}`;
  }
  const shippingToday = source.match(/^(Curier|EasyBox \/ FANBox|Ridicare) în Sibiu și maximum 30 km poate fi disponibilă astăzi\.$/);
  if (shippingToday) {
    const method = localizedText(shippingToday[1]);
    return activeLanguage === "en"
      ? `${method} in Sibiu and within 30 km may be available today.`
      : `${method} in Sibiu und im Umkreis von 30 km kann heute verfügbar sein.`;
  }
  const shippingLeadTime = source.match(/^(Curier|EasyBox \/ FANBox|Ridicare): minimum (\d+) (zi lucrătoare|zile lucrătoare)\.$/);
  if (shippingLeadTime) {
    const [, methodName, days] = shippingLeadTime;
    const method = localizedText(methodName);
    return activeLanguage === "en"
      ? `${method}: at least ${days} working ${days === "1" ? "day" : "days"}.`
      : `${method}: mindestens ${days} Werktag${days === "1" ? "" : "e"}.`;
  }
  const reducedTotal = source.match(/^(\d+) RON \+ livrare$/);
  if (reducedTotal) {
    const delivery = localizedText("livrare");
    return `${localizedMoneyText(Number(reducedTotal[1]))} + ${delivery}`;
  }
  const termsOperator = source.match(/^(.+), cu sediul în (.+), înregistrată la (.+), CUI (.+)\. Contact: (.+)\.$/);
  if (termsOperator) {
    const [, name, address, registration, taxCode, email] = termsOperator;
    return activeLanguage === "en"
      ? `${localizedText(name)}, registered at ${localizedText(registration)}, with registered office at ${localizedText(address)}, tax ID ${localizedText(taxCode)}. Contact: ${email}.`
      : `${localizedText(name)}, eingetragen unter ${localizedText(registration)}, mit Sitz in ${localizedText(address)}, Steuernummer ${localizedText(taxCode)}. Kontakt: ${email}.`;
  }
  const privacyOperator = source.match(/^Operator: (.+), (.+)\. Contact pentru protecția datelor: (.+)\.$/);
  if (privacyOperator) {
    const [, name, address, email] = privacyOperator;
    return activeLanguage === "en"
      ? `Operator: ${localizedText(name)}, ${localizedText(address)}. Data protection contact: ${email}.`
      : `Anbieter: ${localizedText(name)}, ${localizedText(address)}. Kontakt zum Datenschutz: ${email}.`;
  }
  const withdrawalContact = source.match(/^Contactează-ne la (.+) cu numărul comenzii, descrierea situației și, dacă este posibil, fotografii ale ambalajului și produselor\.$/);
  if (withdrawalContact) {
    return activeLanguage === "en"
      ? `Contact us at ${withdrawalContact[1]} with your order number and a description of the issue. If possible, include photos of the packaging and products.`
      : `Kontaktiere uns unter ${withdrawalContact[1]} mit deiner Bestellnummer und einer Beschreibung des Problems. Füge nach Möglichkeit Fotos der Verpackung und Produkte bei.`;
  }
  const registrationNumber = source.match(/^Nr\. Reg\. Com\.: (.+)$/);
  if (registrationNumber) return `${localizedText("Nr. Reg. Com.:")} ${localizedText(registrationNumber[1])}`;
  const taxNumber = source.match(/^CUI: (.+)$/);
  if (taxNumber) return `${localizedText("CUI:")} ${localizedText(taxNumber[1])}`;
  const copyright = source.match(/^© (\d{4}) (.+)\. Toate drepturile rezervate\.$/);
  if (copyright) {
    return `© ${copyright[1]} ${copyright[2]}. ${localizedText("Toate drepturile rezervate.")}`;
  }
  return source;
}
function localizeNodeValue(value, translated) {
  const start = value.search(/\S/);
  if (start < 0) return value;
  const end = value.length - value.trimEnd().length;
  return `${value.slice(0, start)}${translated}${end ? value.slice(-end) : ""}`;
}
function localizedFormMessage(source) {
  const failurePrefix = "Nu am putut trimite formularul.";
  if (!source.startsWith(failurePrefix)) return localizedText(source);
  const detail = source.slice(failurePrefix.length).trim();
  const statusMatch = detail.match(/^Serviciul de formulare a răspuns cu statusul (\d+)\.$/);
  if (statusMatch) {
    return `${localizedText(failurePrefix)} ${localizedText("Serviciul de formulare a răspuns cu statusul")} ${statusMatch[1]}.`;
  }
  return `${localizedText(failurePrefix)} ${localizedText("Verifică legătura și încearcă din nou.")}`;
}
function applyLocalization(root = document.documentElement) {
  const documentRef = root.ownerDocument || document;
  const walker = documentRef.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return node.parentElement?.closest("script, style") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    }
  });
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!originalTextNodes.has(node)) originalTextNodes.set(node, node.nodeValue);
    const formStatus = node.parentElement?.closest(".form-status");
    const source = formStatus && originalFormMessages.has(formStatus)
      ? originalFormMessages.get(formStatus)
      : originalTextNodes.get(node);
    const translated = formStatus ? localizedFormMessage(source) : localizedText(source.trim());
    node.nodeValue = localizeNodeValue(source, translated);
  }
  root.querySelectorAll?.("*").forEach((element) => {
    let originals = originalAttributes.get(element);
    if (!originals) {
      originals = new Map();
      originalAttributes.set(element, originals);
    }
    ["aria-label", "placeholder", "alt", "title", "content"].forEach((attribute) => {
      if (!element.hasAttribute(attribute)) return;
      if (!originals.has(attribute)) originals.set(attribute, element.getAttribute(attribute));
      element.setAttribute(attribute, localizedText(originals.get(attribute)));
    });
  });
  document.documentElement.lang = activeLanguage;
  document.querySelectorAll("[data-language]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.language === activeLanguage));
  });
}
function sortedOccasions(includeOther = false) {
  const items = includeOther ? [...occasionList, "Altă ocazie"] : [...occasionList];
  return items.sort((left, right) => localizedText(left).localeCompare(localizedText(right), activeLanguage));
}
function sortOccasionDropdowns() {
  document.querySelectorAll("#filter-occasion, #custom-occasion").forEach((select) => {
    const selectedValue = select.value;
    const placeholder = Array.from(select.options).find((option) => option.value === "");
    const options = Array.from(select.options).filter((option) => option.value !== "");
    options.sort((left, right) => left.textContent.localeCompare(right.textContent, activeLanguage));
    select.replaceChildren(...(placeholder ? [placeholder] : []), ...options);
    select.value = selectedValue;
  });
}
function selectLanguage(language) {
  if (!Object.prototype.hasOwnProperty.call(languageNames, language)) return;
  activeLanguage = language;
  localStorage.setItem("cuib-language", language);
  applyLocalization();
  document.title = `${localizedText(currentPageTitle)} — Maison Dar`;
  sortOccasionDropdowns();
  const budgetInput = document.querySelector("#custom-budget");
  if (budgetInput) syncCustomBudgetValidation(budgetInput);
}
function initializeGomagWidgets() {
  const widgets = Array.from(document.querySelectorAll("[data-gomag-widget]"));
  if (!widgets.length) return;

  const widgetId = widgets[0].dataset.gomagWidget;
  if (!widgetId) return;
  const targetId = `__G${widgetId}`;

  if (!gomagButtonLoaderStarted) {
    gomagButtonLoaderStarted = true;
    window.GomagObj = { u: "https://maisondar.gomag.ro", o: widgetId };
    window.Gomag = window.Gomag || function (...args) {
      (window.Gomag.q = window.Gomag.q || []).push(args);
    };
    const script = document.createElement("script");
    script.src = "https://maisondar.gomag.ro/buy/button.js";
    script.async = true;
    const showGomagError = () => {
      document.querySelectorAll("[data-gomag-error]").forEach((message) => {
        message.hidden = false;
        message.textContent = localizedText(message.textContent.trim());
      });
    };
    script.onerror = showGomagError;
    const handleGomagError = (event) => {
      const gomagScriptError = event.filename?.startsWith("https://maisondar.gomag.ro/buy/");
      const crossOriginScriptError = !event.filename && event.message === "Script error.";
      if (!gomagScriptError && !crossOriginScriptError) return;
      showGomagError();
      window.removeEventListener("error", handleGomagError);
    };
    window.addEventListener("error", handleGomagError);
    document.head.appendChild(script);
  }

  widgets.forEach((widget) => {
    if (widget.id !== targetId) {
      window.Gomag("display", widgetId, widget.id);
    }
  });
}

const localDateString = (daysFromToday = 0) => {
  const date = new Date();
  let remainingWorkingDays = daysFromToday;
  while (remainingWorkingDays > 0) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0 && date.getDay() !== 6) remainingWorkingDays -= 1;
  }
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
function deliveryLeadTime(area, method) {
  if (area === "sibiu" && (method === "courier" || method === "pickup")) return 0;
  return method === "locker" ? 2 : 1;
}
function syncDeliveryMethodOptions(form) {
  const deliveryArea = form.querySelector('[name="deliveryArea"]');
  const deliveryMethod = form.querySelector('[name="deliveryMethod"]');
  const addressFields = form.querySelector("#delivery-address-fields");
  if (!deliveryArea || !deliveryMethod || !addressFields) return;

  const hasArea = Boolean(deliveryArea.value);
  const placeholder = deliveryMethod.querySelector('option[value=""]');
  const pickupOption = deliveryMethod.querySelector('option[value="pickup"]');
  deliveryMethod.disabled = !hasArea;
  if (placeholder) placeholder.textContent = hasArea ? "Alege metoda" : "Alege mai întâi zona";
  if (pickupOption) {
    pickupOption.disabled = hasArea && deliveryArea.value !== "sibiu";
    pickupOption.hidden = hasArea && deliveryArea.value !== "sibiu";
  }
  if (deliveryArea.value !== "sibiu" && deliveryMethod.value === "pickup") {
    deliveryMethod.value = "";
  }
}
function syncDeliveryDateMinimum(form) {
  const deliveryDate = form.querySelector('[name="deliveryDate"]');
  if (!deliveryDate) return;
  const deliveryArea = form.querySelector('[name="deliveryArea"]');
  const deliveryMethod = form.querySelector('[name="deliveryMethod"]');
  deliveryDate.min = localDateString(deliveryLeadTime(deliveryArea?.value, deliveryMethod?.value));
  if (deliveryDate.value && deliveryDate.value < deliveryDate.min) deliveryDate.value = "";
  const help = form.querySelector("#delivery-date-note");
  if (help && deliveryMethod?.value) {
    const methodLabels = { courier: "Curier", locker: "EasyBox / FANBox", pickup: "Ridicare" };
    const leadTime = deliveryLeadTime(deliveryArea?.value, deliveryMethod.value);
    help.textContent = leadTime === 0
      ? `${methodLabels[deliveryMethod.value]} în Sibiu și maximum 30 km poate fi disponibilă astăzi.`
      : `${methodLabels[deliveryMethod.value]}: minimum ${leadTime} ${leadTime === 1 ? "zi lucrătoare" : "zile lucrătoare"}.`;
  } else if (help) {
    help.textContent = "Alege metoda și zona de livrare pentru a calcula prima dată disponibilă.";
  }
}
function syncDeliveryAddressFields(form) {
  const method = form.querySelector('[name="deliveryMethod"]')?.value || "";
  const fields = form.querySelector("#delivery-address-fields");
  if (!fields) return;
  const previousMethod = fields.dataset.deliveryMethod || "";
  if (previousMethod && previousMethod !== method) {
    const addressInput = fields.querySelector("#delivery-address");
    const addressExtraInput = fields.querySelector("#delivery-address-extra");
    if (addressInput) addressInput.value = "";
    if (addressExtraInput) addressExtraInput.value = "";
  }
  fields.dataset.deliveryMethod = method;
  fields.hidden = !method;

  const addressLabel = fields.querySelector('label[for="delivery-address"]');
  const addressInput = fields.querySelector("#delivery-address");
  const addressExtra = fields.querySelector("#delivery-address-extra")?.closest(".field");
  const addressExtraInput = fields.querySelector("#delivery-address-extra");
  const cityInput = fields.querySelector("#city");
  const countyInput = fields.querySelector("#delivery-county");
  const addressLabels = {
    courier: ["Stradă și număr*", "ex. Str. Lalelelor 12"],
    locker: ["Locker EasyBox / FANBox*", "Numele sau adresa lockerului"],
    pickup: ["Punct de ridicare preferat*", "Localitate sau punct dorit"]
  };
  if (addressInput) {
    addressInput.required = Boolean(method);
    addressInput.disabled = !method;
  }
  if (addressLabel && addressInput && method in addressLabels) {
    const [label, placeholder] = addressLabels[method];
    addressLabel.textContent = label;
    addressInput.placeholder = placeholder;
    originalAttributes.get(addressInput)?.delete("placeholder");
    addressInput.autocomplete = method === "courier" ? "address-line1" : "off";
  }
  if (cityInput && countyInput) {
    cityInput.required = Boolean(method);
    countyInput.required = Boolean(method);
    cityInput.disabled = !method;
    countyInput.disabled = !method;
  }
  if (addressExtra && addressExtraInput) {
    addressExtra.hidden = method !== "courier";
    addressExtraInput.disabled = method !== "courier";
    if (method !== "courier") addressExtraInput.value = "";
    addressExtraInput.required = false;
  }
  const postalCodeInput = fields.querySelector("#delivery-postal-code");
  if (postalCodeInput) postalCodeInput.disabled = !method;
  applyLocalization(fields);
}
function syncCustomBudgetValidation(input) {
  const invalid = input.value !== "" && input.valueAsNumber < Number(input.min);
  const error = input.form?.querySelector("#custom-budget-error");
  input.setCustomValidity(invalid ? localizedText("Valoarea minimă pentru un coș este 100 lei.") : "");
  if (invalid) input.setAttribute("aria-invalid", "true");
  else input.removeAttribute("aria-invalid");
  if (error) error.hidden = !invalid;
  return !invalid;
}
function syncInvoiceFields(form) {
  const wantsInvoice = form.querySelector('[name="requestInvoice"]');
  const invoiceFields = form.querySelector("#invoice-fields");
  if (!wantsInvoice || !invoiceFields) return;
  invoiceFields.hidden = !wantsInvoice.checked;
  wantsInvoice.setAttribute("aria-expanded", String(wantsInvoice.checked));
  invoiceFields.querySelectorAll("input").forEach((input) => {
    input.required = wantsInvoice.checked && input.hasAttribute("data-required-for-invoice");
    input.disabled = !wantsInvoice.checked;
  });
  if (!wantsInvoice.checked) {
    invoiceFields.querySelectorAll("input").forEach((input) => { input.value = ""; });
  }
}

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const imageUrl = (basket, index = 0) => basket.photos?.[index]?.url || "";
const imageAlt = (basket, index = 0) => basket.photos?.[index]?.alt || basket.name;
const moneyText = (value) => new Intl.NumberFormat(
  "ro-RO",
  { style: "currency", currency: "RON", maximumFractionDigits: 0 }
).format(Number(value) || 0).replace(/\u00a0/g, " ");
const localizedMoneyText = (value) => new Intl.NumberFormat(
  { en: "en-GB", de: "de-DE" }[activeLanguage] || "ro-RO",
  { style: "currency", currency: "RON", maximumFractionDigits: 0 }
).format(Number(value) || 0).replace(/\u00a0/g, " ");
const currentPrice = (basket) => Number(basket.discountPrice) || Number(basket.price);
const priceMarkup = (basket) => basket.discountPrice
  ? `<span class="price">${moneyText(basket.discountPrice)}</span><br><small class="form-hint"><s>${moneyText(basket.price)}</s> · Cel mai mic preț în ultimele 30 de zile: ${moneyText(basket.lowestPrice30Days)}</small>`
  : `<span class="price">${moneyText(basket.price)}</span>`;
const pageIntro = (eyebrow, title, copy, className = "") => `
  <section class="page-intro ${className}">
    <p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p>${copy}</p>
  </section>`;

function card(basket) {
  return `<article class="product-card">
    <a href="#basket/${encodeURIComponent(basket.id)}" aria-label="Vezi coșul ${escapeHtml(basket.name)}">
      <img src="${escapeHtml(imageUrl(basket))}" alt="${escapeHtml(imageAlt(basket))}" loading="lazy">
    </a>
    <div class="product-card-body">
      <div class="product-card-meta"><span class="tag">${escapeHtml(basket.tier)}</span><span>${priceMarkup(basket)}</span></div>
      <h3><a href="#basket/${encodeURIComponent(basket.id)}">${escapeHtml(basket.name)}</a></h3>
      <p>${escapeHtml(basket.description)}</p>
      <div class="card-bottom"><span class="form-hint">${basket.alcohol ? "Include alcool" : "Fără alcool"}</span>
        <a class="button button-outline button-small" href="#basket/${encodeURIComponent(basket.id)}">Vezi coșul <span aria-hidden="true">↗</span></a>
      </div>
    </div>
  </article>`;
}

function productGrid(list) {
  return list.length ? `<div class="product-grid">${list.map(card).join("")}</div>` :
    `<div class="empty-state">Nu am găsit coșuri pentru filtrele alese. Încearcă o altă selecție.</div>`;
}

function renderHome() {
  const bestsellers = baskets.filter((basket) => basket.bestseller).slice(0, 4);
  const occasions = [
    ["Crăciun", "✳"], ["Paște", "❋"], ["1 și 8 Martie", "✿"], ["Aniversare", "✦"],
    ["Nou-născut", "♡"], ["Mulțumesc", "✉"], ["Corporate", "⌂"]
  ];
  return `<section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">Daruri alese cu rost</p>
        <h1>Un gând bun, frumos așezat.</h1>
        <p>Coșuri cadou cu bunătăți de la mici producători români. Pentru oamenii care fac viața mai frumoasă.</p>
        <div class="button-row">
          <a class="button button-light" href="#shop">Descoperă coșurile <span aria-hidden="true">↗</span></a>
          <a class="button button-light" href="#custom">Creează un coș personalizat</a>
        </div>
        <div class="hero-note"><span class="spark" aria-hidden="true">✦</span><span><strong>Livrare atentă, oriunde în România</strong><br>Răspundem solicitărilor personalizate în maximum o zi lucrătoare.</span></div>
      </div>
    </section>
    <section class="section">
      <div class="section-heading"><p class="eyebrow">Alese cu drag</p><h2>Preferatele celor care dăruiesc</h2><p>Fiecare coș adună produse bune, făcute cu grijă și ambalate frumos.</p></div>
      ${productGrid(bestsellers)}
      <div class="button-row"><a class="button button-outline" href="#shop">Vezi toate coșurile</a></div>
    </section>
    <section class="section band">
      <div class="section-heading"><p class="eyebrow">Pentru fiecare poveste</p><h2>Găsește prilejul potrivit</h2><p>Un dar mic sau unul memorabil — alegem împreună ceva potrivit.</p></div>
      <div class="occasion-grid">${occasions.map(([name, icon]) => `<a class="occasion-card" href="#shop?occasion=${encodeURIComponent(name)}"><span aria-hidden="true">${icon}</span><strong>${name}</strong></a>`).join("")}</div>
    </section>
    <section class="section">
      <div class="split">
        <div><p class="eyebrow">Din România, cu grijă</p><h2>Frumos de oferit. Și mai frumos de primit.</h2>
          <p>Lucrăm cu mici producători și pregătim fiecare comandă cu atenție. Adăugăm un mesaj scris de tine și livrăm direct la persoana dragă.</p>
          <div class="trust-row">
            <div class="trust-item"><span aria-hidden="true">✓</span><span>Produse de la artizani locali</span></div>
            <div class="trust-item"><span aria-hidden="true">✓</span><span>Mesaj personalizat inclus</span></div>
            <div class="trust-item"><span aria-hidden="true">✓</span><span>Livrare în toată țara</span></div>
          </div>
          <div class="button-row"><a class="button button-primary" href="#custom">Povestește-ne ideea ta</a></div>
        </div>
        <img class="split-image" src="https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=1200&q=85" alt="Cadou pregătit cu grijă, cu panglică și felicitare" loading="lazy">
      </div>
    </section>
    <section class="section band">
      <div class="split">
        <div class="soft-panel"><p class="eyebrow">Drepturile tale</p><h2>Ai o întrebare sau o sesizare?</h2>
          <p>Poți folosi platforma SAL a Comisiei Europene sau poți consulta informațiile Autorității Naționale pentru Protecția Consumatorilor.</p>
          <p><a class="sal-link" href="https://reclamatiisal.anpc.ro" target="_blank" rel="noopener noreferrer" aria-label="Deschide platforma SAL ANPC">
            <span class="sal-mark" aria-hidden="true">ANPC<br>SAL</span><span><strong>Soluționarea alternativă a litigiilor</strong><br><span class="form-hint">Deschide platforma ANPC ↗</span></span></a></p>
          <a class="text-link" href="https://anpc.ro" target="_blank" rel="noopener noreferrer">Autoritatea Națională pentru Protecția Consumatorilor ↗</a>
        </div>
        <div><p class="eyebrow">Livrare cu grijă</p><h2>Ajunge în siguranță, oriunde ai nevoie.</h2>
          <p>Pregătim coșul după confirmarea detaliilor și stabilim împreună data potrivită. Costul și intervalul exact de livrare sunt confirmate înainte de plată.</p>
          <a class="text-link" href="#delivery">Află mai multe despre livrare</a>
        </div>
      </div>
    </section>`;
}

function renderShop(initialOccasion = "") {
  return `${pageIntro("Colecția noastră", "Un coș pentru fiecare gând bun.", "Alege după buget, prilej și preferințe. Toate prețurile sunt în lei (RON).", "shop-page-intro page-hero")}
    <section class="section" style="padding-top:16px">
      <form class="filter-bar" id="shop-filters" aria-label="Filtrează coșurile">
        <div class="field"><label for="filter-tier">Nivel de preț</label><select id="filter-tier" name="tier">
          <option value="">Toate nivelurile</option>${Object.entries(tierNames).map(([id, name]) => `<option value="${id}">${name}</option>`).join("")}
        </select></div>
        <div class="field"><label for="filter-occasion">Ocazie</label><select id="filter-occasion" name="occasion">
          <option value="">Toate ocaziile</option>${sortedOccasions().map((item) => `<option value="${item}" ${item === initialOccasion ? "selected" : ""}>${item}</option>`).join("")}
        </select></div>
        <label class="check-field"><input type="checkbox" name="alcohol" value="without"> Fără alcool</label>
        <label class="check-field"><input type="checkbox" name="alcohol" value="with"> Cu alcool</label>
        <button class="button button-outline button-small" type="reset">Resetează</button>
      </form>
      <div id="shop-results" aria-live="polite">${productGrid(baskets)}</div>
    </section>`;
}

function renderBasket(id) {
  const basket = baskets.find((item) => item.id === id);
  if (!basket) return notFound();
  return `<section class="section" style="padding-top:40px">
      <p class="eyebrow"><a class="text-link" href="#shop">Toate coșurile</a> · ${escapeHtml(basket.tier)}</p>
      <div class="detail-grid">
        <div>
          <img class="gallery-main" id="gallery-main" src="${escapeHtml(imageUrl(basket))}" alt="${escapeHtml(imageAlt(basket))}">
          <div class="gallery-thumbs" aria-label="Fotografii coș">${basket.photos.map((photo, index) => `<button type="button" data-gallery-index="${index}" aria-pressed="${index === 0}">
            <img src="${escapeHtml(photo.url)}" alt="${escapeHtml(photo.alt)}" loading="lazy"></button>`).join("")}</div>
        </div>
        <div class="detail-info">
          <span class="tag">${escapeHtml(basket.tier)}</span><h1>${escapeHtml(basket.name)}</h1>
          <p>${escapeHtml(basket.description)}</p><p class="detail-price">${moneyText(currentPrice(basket))}</p>
          ${basket.discountPrice ? `<p class="form-hint"><s>${moneyText(basket.price)}</s> · Cel mai mic preț în ultimele 30 de zile: ${moneyText(basket.lowestPrice30Days)}</p>` : ""}
          <p class="form-hint">${basket.items.length} produse · ${basket.alcohol ? "Conține alcool" : "Fără alcool"} · Ocazii: ${basket.occasion.map(escapeHtml).join(", ")}</p>
          <p class="notice">Data estimată de livrare se stabilește la confirmarea comenzii, în funcție de localitate și disponibilitate.</p>
          <h2 style="font-size:1.55rem;margin-top:30px">Ce găsești în coș</h2>
          <ul class="detail-list">${basket.items.map((item) => `<li class="item-row"><span>${escapeHtml(item.name)}<br><small class="form-hint">${escapeHtml(item.producer)}</small></span><strong>${escapeHtml(item.amount)}</strong></li>`).join("")}</ul>
          <h3>Ingrediente</h3><p>${escapeHtml(basket.ingredients)}</p>
          <h3>Alergeni și atenționări</h3><p>${escapeHtml(basket.allergens)}</p>
          <p class="form-hint">${escapeHtml(basket.producerContact)}</p>
          ${basket.gomagWidgetId
            ? `<div class="gomag-widget" data-gomag-widget="${escapeHtml(basket.gomagWidgetId)}" id="__G${escapeHtml(basket.gomagWidgetId)}" role="group" aria-label="Comandă prin Gomag"></div>
              <p class="form-hint gomag-message">Comanda se finalizează în Gomag. Adresa și livrarea se completează acolo; mesajul cadou sau data preferată se pot alege numai dacă sunt configurate în checkout.</p>
              <p class="field-error" data-gomag-error role="status" hidden>Checkout-ul Gomag nu este disponibil momentan. Încearcă din nou mai târziu.</p>`
            : `<form class="form-card" id="basket-options" style="margin-top:24px;padding:20px">
            <h3>Detalii pentru darul tău</h3>
            <div class="form-grid">
              <div class="field field-full"><label for="gift-message">Mesaj pe felicitare (opțional)</label><textarea id="gift-message" name="giftMessage" maxlength="240" placeholder="Scrie câteva cuvinte din inimă"></textarea></div>
              <div class="field field-full"><label for="delivery-method">Metoda de livrare (opțional)</label><select id="delivery-method" name="deliveryMethod" aria-describedby="delivery-date-note"><option value="">Alege metoda</option><option value="courier">Curier</option><option value="locker">Locker (EasyBox / FANBox)</option><option value="pickup">Ridicare</option></select></div>
              <div class="field field-full"><label for="delivery-area">Zona de livrare (opțional)</label><select id="delivery-area" name="deliveryArea" aria-describedby="delivery-date-note"><option value="">Alege zona</option><option value="sibiu">Sibiu și maximum 30 km</option><option value="other">Altă localitate</option></select></div>
              <div class="field field-full"><label for="delivery-date">Data preferată de livrare</label><input id="delivery-date" name="deliveryDate" type="date" min="${localDateString(1)}" aria-describedby="delivery-date-note"><small class="form-hint" id="delivery-date-note" aria-live="polite">Alege metoda și zona de livrare pentru a calcula prima dată disponibilă.</small></div>
            </div>
          </form>`}
        </div>
      </div>
    </section>
    <div class="sticky-order${basket.gomagWidgetId ? " gomag-sticky-order" : ""}"><span><strong>${escapeHtml(basket.name)}</strong><br>${moneyText(currentPrice(basket))}</span>${basket.gomagWidgetId
      ? `<div class="gomag-widget gomag-widget-sticky" data-gomag-widget="${escapeHtml(basket.gomagWidgetId)}" id="__G${escapeHtml(basket.gomagWidgetId)}-sticky" role="group" aria-label="Comandă prin Gomag"></div>`
      : `<a class="button button-primary" data-basket-checkout href="#checkout/${encodeURIComponent(basket.id)}">Continuă <span aria-hidden="true">→</span></a>`}</div>
    ${basket.gomagWidgetId ? "" : `<div class="section" style="padding-top:0"><a class="button button-primary" data-basket-checkout href="#checkout/${encodeURIComponent(basket.id)}">Continuă spre comandă</a> <span class="form-hint">Vei putea completa separat datele destinatarului.</span></div>`}`;
}

function renderCustom() {
  return `${pageIntro("Creat pentru tine", "Tu ne spui gândul. Noi potrivim darul.", "Completezi câteva detalii, iar noi revenim cu o propunere personalizată în maximum o zi lucrătoare. Buget minim: 100 lei.", "custom-page-intro page-hero")}
    <section class="section custom-layout-section">
      <div class="form-layout custom-request-layout">
        <form class="form-card hosted-form" data-form-kind="coș personalizat">
          <h2>Cere o propunere</h2>
          <p class="form-hint">Câmpurile marcate cu * sunt obligatorii. Durează aproximativ un minut.</p>
          <div class="custom-form-sections">
            <fieldset class="custom-form-section">
              <legend>Preferințe pentru cadou</legend>
              <div class="form-grid">
                <div class="field field-full"><span class="field-label budget-label">Buget per coș* (minimum 100 lei)</span>
                  <div class="radio-row">
                    <label><input type="radio" name="budgetPreset" value="200" checked> 100–250 lei</label>
                    <label><input type="radio" name="budgetPreset" value="350"> 250–500 lei</label>
                    <label><input type="radio" name="budgetPreset" value="600"> 600+ lei</label>
                  </div>
                </div>
                <div class="field"><label for="custom-budget">Alt buget per coș (lei)</label><input id="custom-budget" name="budget" type="number" min="100" step="1" inputmode="numeric" placeholder="ex. 320" aria-describedby="custom-budget-error"><small class="field-error" id="custom-budget-error" aria-live="polite" hidden>Valoarea minimă pentru un coș este 100 lei.</small></div>
                <div class="field"><label for="basket-count">Număr de coșuri*</label><input id="basket-count" name="basketCount" type="number" min="1" value="1" required></div>
                <div class="field"><label for="custom-occasion">Ocazie*</label><select id="custom-occasion" name="occasion" required><option value="">Alege ocazia</option>${sortedOccasions(true).map((item) => `<option value="${escapeHtml(item)}">${escapeHtml(item)}</option>`).join("")}</select></div>
                <div class="field field-full"><label for="recipient">Pentru cine este?*</label><input id="recipient" name="recipient" required placeholder="ex. prietena mea, echipa"></div>
                <div class="field field-full"><label for="likes">Ce îi place?</label><textarea id="likes" name="likes" placeholder="Arome, produse, culori sau idei"></textarea></div>
              </div>
            </fieldset>
            <fieldset class="custom-form-section">
              <legend>Restricții și preferințe de conținut</legend>
              <div class="form-grid">
                <div class="field"><label for="dislikes">Ce să evităm?</label><input id="dislikes" name="dislikes" placeholder="Preferințe sau produse nedorite"></div>
                <div class="field"><label for="allergies">Alergii / restricții*</label><input id="allergies" name="allergies" required placeholder="Scrie «nu cunosc» dacă nu sunt"></div>
                <fieldset class="field choice-field">
                  <legend class="field-label">Alcool în coș?*</legend><div class="radio-row">
                    <label><input type="radio" name="alcohol" value="Da" required> Da</label>
                    <label><input type="radio" name="alcohol" value="Nu" required checked> Nu</label>
                    <label><input type="radio" name="alcohol" value="Nu contează" required> Nu contează</label>
                  </div>
                </fieldset>
              </div>
            </fieldset>
            <fieldset class="custom-form-section">
              <legend>Livrare și adresă</legend>
              <div class="form-grid delivery-preferences-grid">
                <div class="field"><label for="delivery-area">Zona de livrare*</label><select id="delivery-area" name="deliveryArea" required aria-describedby="delivery-date-note"><option value="">Alege zona</option><option value="sibiu">Sibiu și maximum 30 km</option><option value="other">Altă localitate</option></select></div>
                <div class="field"><label for="delivery-method">Metoda de livrare*</label><select id="delivery-method" name="deliveryMethod" required disabled aria-controls="delivery-address-fields" aria-describedby="delivery-date-note"><option value="">Alege mai întâi zona</option><option value="courier">Curier</option><option value="locker">Locker (EasyBox / FANBox)</option><option value="pickup">Ridicare</option></select></div>
                <div class="field"><label for="custom-date">Data preferată de livrare*</label><input id="custom-date" name="deliveryDate" type="date" min="${localDateString(1)}" required aria-describedby="delivery-date-note"><small class="form-hint" id="delivery-date-note" aria-live="polite">Alege metoda și zona de livrare pentru a calcula prima dată disponibilă.</small></div>
                <div class="form-grid field-full" id="delivery-address-fields" aria-live="polite" hidden>
                  <div class="field"><label for="delivery-address">Adresă / punct de livrare*</label><input id="delivery-address" name="deliveryAddress"></div>
                  <div class="field" id="delivery-address-extra-field"><label for="delivery-address-extra">Bloc, scară, etaj, apartament</label><input id="delivery-address-extra" name="deliveryAddressExtra" autocomplete="address-line2"></div>
                  <div class="field"><label for="city">Localitate*</label><input id="city" name="city" autocomplete="address-level2"></div>
                  <div class="field"><label for="delivery-county">Județ*</label><input id="delivery-county" name="county" autocomplete="address-level1"></div>
                  <div class="field"><label for="delivery-postal-code">Cod poștal</label><input id="delivery-postal-code" name="postalCode" autocomplete="postal-code" inputmode="numeric"></div>
                </div>
              </div>
            </fieldset>
            <fieldset class="custom-form-section">
              <legend>Date de facturare (opțional)</legend>
              <label class="check-field"><input type="checkbox" name="requestInvoice" value="Da" aria-controls="invoice-fields" aria-expanded="false"> Doresc factură</label>
              <div class="form-grid" id="invoice-fields" hidden>
                <div class="field"><label for="invoice-name">Nume / denumire firmă*</label><input id="invoice-name" name="invoiceName" data-required-for-invoice autocomplete="organization"></div>
                <div class="field"><label for="invoice-tax-code">CUI firmă (opțional)</label><input id="invoice-tax-code" name="invoiceTaxCode"></div>
                <div class="field"><label for="invoice-address">Stradă și număr*</label><input id="invoice-address" name="invoiceAddress" data-required-for-invoice autocomplete="billing address-line1"></div>
                <div class="field"><label for="invoice-address-extra">Bloc, scară, etaj, apartament</label><input id="invoice-address-extra" name="invoiceAddressExtra" autocomplete="billing address-line2"></div>
                <div class="field"><label for="invoice-city">Localitate*</label><input id="invoice-city" name="invoiceCity" data-required-for-invoice autocomplete="billing address-level2"></div>
                <div class="field"><label for="invoice-county">Județ*</label><input id="invoice-county" name="invoiceCounty" data-required-for-invoice autocomplete="billing address-level1"></div>
                <div class="field"><label for="invoice-postal-code">Cod poștal</label><input id="invoice-postal-code" name="invoicePostalCode" autocomplete="billing postal-code" inputmode="numeric"></div>
              </div>
            </fieldset>
            <fieldset class="custom-form-section">
              <legend>Date de contact și preferință de răspuns</legend>
              <div class="form-grid">
                <div class="field"><label for="customer-name">Numele tău*</label><input id="customer-name" name="name" autocomplete="name" required></div>
                <div class="field"><label for="customer-phone">Telefon*</label><input id="customer-phone" name="phone" type="tel" autocomplete="tel" required></div>
                <div class="field"><label for="customer-email">E-mail*</label><input id="customer-email" name="email" type="email" autocomplete="email" required></div>
                <fieldset class="field choice-field">
                  <legend class="field-label">Cum preferi să revenim?*</legend><div class="radio-row">
                    <label><input type="radio" name="replyChannel" value="WhatsApp" required checked> WhatsApp</label>
                    <label><input type="radio" name="replyChannel" value="E-mail" required> E-mail</label>
                    <label><input type="radio" name="replyChannel" value="Telefon" required> Telefon</label>
                  </div>
                </fieldset>
                <label class="check-field field-full"><input type="checkbox" name="privacyConsent" required> Sunt de acord cu prelucrarea datelor pentru a primi răspuns la solicitare.*</label>
              </div>
            </fieldset>
          </div>
          <button class="button button-primary" type="submit">Trimite cererea <span aria-hidden="true">→</span></button>
          <div class="form-status" role="status" hidden></div>
          <p class="form-hint">Confirmarea automată prin e-mail se activează în setările serviciului de formulare conectat.</p>
        </form>
        <aside>
          <h2>Câteva idei de buget</h2>
          <div class="budget-examples">
            <div class="budget-example"><strong>100–250 lei · Mulțumesc din inimă</strong><span>4–5 produse locale pentru un gând bun.</span></div>
            <div class="budget-example"><strong>250–500 lei · Pauză de cafea</strong><span>6–8 produse alese după gusturile destinatarului.</span></div>
            <div class="budget-example"><strong>600+ lei · Crăciun cu rost</strong><span>Selecție generoasă, panglică și felicitare personalizate.</span></div>
          </div>
          <p class="notice" style="margin-top:20px">Îți răspundem în maximum o zi lucrătoare, cu o propunere și un link de plată pentru acceptare.</p>
        </aside>
      </div>
    </section>`;
}

function renderCorporate() {
  const samples = baskets.filter((basket) => basket.tierId === "luxury");
  return `${pageIntro("Pentru echipe și parteneri", "Un gest frumos, la scară mare.", "Coșuri pentru echipe, clienți și parteneri. Cere o ofertă pentru cantitate, buget și termenul tău.", "page-hero")}
    <section class="section" style="padding-top:16px">
      <div class="split">
        <div><p class="eyebrow">Personalizare discretă</p><h2>Cadouri care poartă și povestea brandului tău.</h2>
          <div class="tile-grid" style="grid-template-columns:1fr">
            <div class="tile"><div class="tile-icon" aria-hidden="true">✦</div><h3>Panglică personalizată</h3><p>În culorile brandului, în funcție de cantitate și termen.</p></div>
            <div class="tile"><div class="tile-icon" aria-hidden="true">✉</div><h3>Felicitare cu mesaj</h3><p>Textul tău, cu opțiune de semnătură sau logo furnizat de tine.</p></div>
            <div class="tile"><div class="tile-icon" aria-hidden="true">▤</div><h3>Facturare pentru companii</h3><p>Factură pe datele firmei; detaliile se stabilesc în oferta confirmată.</p></div>
          </div>
        </div>
        <form class="form-card hosted-form" data-form-kind="ofertă corporate">
          <h2 style="font-size:1.65rem">Solicită o ofertă</h2>
          <div class="form-grid">
            <div class="field"><label for="corp-name">Numele tău*</label><input id="corp-name" name="name" required autocomplete="name"></div>
            <div class="field"><label for="corp-company">Companie*</label><input id="corp-company" name="company" required autocomplete="organization"></div>
            <div class="field"><label for="corp-email">E-mail*</label><input id="corp-email" name="email" type="email" required autocomplete="email"></div>
            <div class="field"><label for="corp-phone">Telefon*</label><input id="corp-phone" name="phone" type="tel" required autocomplete="tel"></div>
            <div class="field"><label for="corp-quantity">Număr coșuri*</label><input id="corp-quantity" name="quantity" type="number" min="1" required></div>
            <div class="field"><label for="corp-budget">Buget per coș (lei)</label><input id="corp-budget" name="budgetPerBasket" type="number" min="150"></div>
            <div class="field"><label for="corp-date">Data dorită</label><input id="corp-date" name="deliveryDate" type="date" min="${localDateString(1)}"></div>
            <div class="field"><label for="corp-invoice">CUI (opțional)</label><input id="corp-invoice" name="taxCode"></div>
            <div class="field field-full"><label for="corp-branding">Panglică / felicitare / brand</label><textarea id="corp-branding" name="branding" placeholder="Descrie pe scurt personalizarea dorită"></textarea></div>
            <label class="check-field field-full"><input type="checkbox" name="privacyConsent" required> Sunt de acord să fiu contactat(ă) despre solicitare.*</label>
            <button class="button button-primary field-full" type="submit">Cere oferta corporate</button>
          </div>
          <div class="form-status" role="status" hidden></div>
          <p class="form-hint">Oferta și detaliile de facturare sunt confirmate individual. Nu se efectuează plăți pe acest site.</p>
        </form>
      </div>
      <div class="section-heading" style="margin-top:70px"><p class="eyebrow">Exemple</p><h2>Coșuri care pot deveni ale echipei tale</h2></div>
      ${productGrid(samples)}
    </section>`;
}

function renderAbout() {
  return `${pageIntro("Povestea noastră", "Credem în daruri care spun ceva.", "Maison Dar a pornit din bucuria de a găsi lucruri frumoase, făcute aproape de noi, și de a le pune împreună pentru cineva drag.", "page-hero")}
    <section class="section" style="padding-top:16px">
      <div class="split">
        <div><p class="eyebrow">Cu grijă, de la început</p><h2>Un coș bun începe cu oamenii din el.</h2>
          <p>Alegem producători locali care pun suflet în ceea ce fac: brutari, apicultori, artizani și mici ateliere. Fiecare selecție este gândită să fie plăcută de oferit și ușor de personalizat.</p>
          <p>Suntem o echipă mică. De aceea pregătim fiecare comandă cu atenție și îți răspundem direct, fără pași complicați.</p>
          <a class="button button-primary" href="#shop">Vezi coșurile</a>
        </div>
        <img class="split-image" src="https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1200&q=85" alt="Selecție de cadouri și produse realizate de artizani" loading="lazy">
      </div>
      <div class="section-heading" style="margin-top:80px"><p class="eyebrow">Din mâini pricepute</p><h2>Lucrăm cu producători locali</h2><p>Fiecare produs păstrează eticheta și informațiile producătorului, lotului și alergenilor.</p></div>
      <div class="tile-grid">
        ${["Stupina Dealul Florilor", "Cuptorul Bunicii", "Atelier Cacao", "Cămara cu Rost", "Plante de Acasă", "Atelier Lut"].map((name) => `<div class="tile"><div class="tile-icon" aria-hidden="true">✦</div><h3>${name}</h3><p>Producător partener · datele complete sunt pe eticheta fiecărui produs.</p></div>`).join("")}
      </div>
    </section>`;
}

function renderContact() {
  return `${pageIntro("Suntem aici", "Spune-ne cu ce te putem ajuta.", "Întrebări despre coșuri, livrare sau o idee personalizată? Ne găsești aici.", "page-hero")}
    <section class="section" style="padding-top:16px">
      <div class="form-layout">
        <form class="form-card hosted-form" data-form-kind="mesaj de contact">
          <h2 style="font-size:1.65rem">Scrie-ne un mesaj</h2>
          <div class="form-grid">
            <div class="field"><label for="contact-name">Numele tău*</label><input id="contact-name" name="name" required autocomplete="name"></div>
            <div class="field"><label for="contact-email">E-mail*</label><input id="contact-email" name="email" type="email" required autocomplete="email"></div>
            <div class="field field-full"><label for="contact-subject">Subiect</label><input id="contact-subject" name="subject"></div>
            <div class="field field-full"><label for="contact-message">Mesaj*</label><textarea id="contact-message" name="message" required></textarea></div>
            <label class="check-field field-full"><input type="checkbox" name="privacyConsent" required> Sunt de acord să fiu contactat(ă) pentru acest mesaj.*</label>
            <button class="button button-primary field-full" type="submit">Trimite mesajul</button>
          </div>
          <div class="form-status" role="status" hidden></div>
        </form>
        <aside class="soft-panel">
          <p class="eyebrow">Contact direct</p><h2 style="font-size:1.7rem">Maison Dar</h2>
          <p><strong>Telefon</strong><br><a class="text-link" href="tel:${escapeHtml(config.phone)}">${escapeHtml(config.phoneDisplay)}</a></p>
          <p><strong>WhatsApp</strong><br><a class="text-link" href="https://wa.me/${encodeURIComponent(config.whatsapp)}" target="_blank" rel="noopener noreferrer">Scrie-ne pe WhatsApp ↗</a></p>
          <p><strong>E-mail</strong><br><a class="text-link" href="mailto:${escapeHtml(config.email)}">${escapeHtml(config.email)}</a></p>
          <p><strong>Program</strong><br>${escapeHtml(config.businessHours)}</p>
          <p class="form-hint">Pentru cereri personalizate, revenim în maximum o zi lucrătoare.</p>
        </aside>
      </div>
    </section>`;
}

function renderDelivery() {
  const faqs = [
    ["Cât costă livrarea?", "Costul depinde de localitate, dimensiunea coletului și termenul ales. Îl confirmăm înainte de plată, după configurarea checkout-ului."],
    ["În cât timp ajunge comanda?", "Curierul are termen minim de 1 zi lucrătoare în afara zonei Sibiu + 30 km; EasyBox/FANBox, 2 zile lucrătoare; ridicarea, 1 zi lucrătoare. În zona Sibiu + 30 km, curierul și ridicarea pot fi disponibile în aceeași zi. Confirmăm data în funcție de disponibilitate."],
    ["Ce metode de livrare sunt disponibile?", "Poți alege curier, locker EasyBox/FANBox sau ridicare. Disponibilitatea pentru localitatea și metoda alese se confirmă înainte de acceptarea comenzii."],
    ["Pot fi înlocuite produsele?", "Dacă un produs nu este disponibil, te contactăm și propunem o înlocuire echivalentă. Nu schimbăm conținutul fără acordul tău."],
    ["Ce fac dacă ajunge un colet deteriorat?", "Fotografiază ambalajul și conținutul și contactează-ne cât mai curând la adresa de e-mail din pagina Contact, menționând numărul comenzii."],
    ["Pot trimite coșul direct destinatarului?", "Da. În checkout-ul găzduit vei putea introduce separat datele tale, adresa destinatarului, data preferată și mesajul pentru felicitare."]
  ];
  return `${pageIntro("Informații utile", "Livrare și întrebări frecvente", "Vrem ca darul să ajungă în siguranță și fără surprize neplăcute.")}
    <section class="section" style="padding-top:16px"><div class="split">
      <div><p class="eyebrow">Livrare</p><h2>Livrare în România</h2><p>Ambalăm fiecare coș pentru transport și confirmăm costul, intervalul și disponibilitatea înainte de plată. Pentru o dată anume sau mai multe destinații, cere-ne o ofertă personalizată.</p>
        <p class="notice">Produsele alimentare pot fi înlocuite numai după acordul tău. În cazul unui colet deteriorat, contactează-ne și păstrează ambalajul pentru verificare.</p>
        <a class="button button-primary" href="#contact">Întreabă despre livrare</a></div>
      <div class="faq-list"><h2 style="font-size:1.7rem">Întrebări frecvente</h2>${faqs.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</div>
    </div></section>`;
}

const legalPages = {
  terms: {
    title: "Termeni și condiții",
    intro: "Acest text este un șablon orientativ și nu constituie consultanță juridică. Înlocuiește câmpurile dintre paranteze și cere verificarea unui specialist înainte de publicare.",
    sections: [
      ["Operator", `${escapeHtml(config.companyName)}, cu sediul în ${escapeHtml(config.companyAddress)}, înregistrată la ${escapeHtml(config.registrationNumber)}, CUI ${escapeHtml(config.taxCode)}. Contact: ${escapeHtml(config.email)}.`],
      ["Produse și comenzi", "Fotografiile sunt orientative. Conținutul coșului, prețul total, taxele de livrare și termenul estimat se confirmă înainte de încheierea contractului."],
      ["Prețuri și reduceri", "Prețurile sunt afișate în lei (RON). Dacă se afișează o reducere, va fi indicat și cel mai mic preț practicat în ultimele 30 de zile înainte de reducere, cu aplicarea regulilor speciale pentru produse perisabile."],
      ["Produse alimentare și alcool", "Informațiile despre ingrediente și alergeni sunt prezentate cu titlu informativ; eticheta produsului livrat este cea de referință. Produsele alcoolice se comercializează exclusiv persoanelor majore."],
      ["Date de completat", "[Adaugă procedura de comandă, plată, livrare, reclamații, legea aplicabilă și datele complete ale operatorului.]"]
    ]
  },
  privacy: {
    title: "Informare privind confidențialitatea",
    intro: "Șablon de completat și verificat înainte de lansare. Prelucrează numai datele necesare solicitărilor și comenzilor tale.",
    sections: [
      ["Operator și contact", `Operator: ${escapeHtml(config.companyName)}, ${escapeHtml(config.companyAddress)}. Contact pentru protecția datelor: ${escapeHtml(config.email)}.`],
      ["Date colectate și scop", "Formularele pot colecta nume, date de contact, preferințe despre coș, date de livrare și, dacă soliciți factură, date de facturare. Nu introduce date medicale inutile; menționează alergiile strict necesare pregătirii produselor."],
      ["Temei și păstrare", "[Completează temeiurile juridice, termenele de păstrare, destinatarii (de exemplu, curierul și serviciul de formulare) și mecanismul de ștergere.]"],
      ["Drepturile tale", "Poți solicita accesul, rectificarea sau ștergerea datelor și îți poți exercita celelalte drepturi prevăzute de lege, contactând operatorul."],
      ["Furnizori externi", "Formularele pot fi procesate de serviciul terț configurat de operator. Comenzile, datele de livrare și plățile sunt gestionate prin Gomag după alegerea cumpărării. Consultă politicile furnizorilor și precizează rolurile, transferurile și perioadele de păstrare înainte de lansare."]
    ]
  },
  cookies: {
    title: "Politica de cookie-uri",
    intro: "Site-ul folosește stocarea locală pentru preferința bannerului și limba de afișare. Widgetul de cumpărare folosește cookie-ul esențial _gomag_id, cu valabilitate de până la 30 de zile, pentru păstrarea coșului Gomag. Nu sunt activate instrumente de analiză sau publicitate.",
    sections: [
      ["Preferința cookie", "Alegerea „Acceptă” sau „Refuză” este memorată în browser pentru a nu afișa bannerul la fiecare vizită. Nu schimbă funcțiile de bază ale site-ului."],
      ["Servicii terțe", "Imaginile demonstrative sunt încărcate de la Unsplash, formularele pot trimite date către furnizorul configurat, iar coșul și finalizarea comenzii se desfășoară prin Gomag după folosirea butonului de cumpărare. Consultă politicile furnizorilor și completează detaliile privind prelucrarea datelor înainte de lansare."]
    ]
  },
  returns: {
    title: "Retururi și retragerea din contract",
    intro: "Șablon informativ — verifică textul și procedura cu un specialist înainte de publicare.",
    sections: [
      ["Dreptul de retragere", "Consumatorul poate exercita dreptul de retragere în termen de 14 zile calendaristice, în condițiile legii. Există excepții, inclusiv pentru bunuri care se pot deteriora sau expira rapid și pentru bunuri realizate după specificațiile consumatorului ori personalizate în mod clar."],
      ["Produse deteriorate sau neconforme", `Contactează-ne la ${escapeHtml(config.email)} cu numărul comenzii, descrierea situației și, dacă este posibil, fotografii ale ambalajului și produselor.`],
      ["Depune cererea online", "Poți folosi formularul de mai jos pentru a transmite o notificare de retragere. Formularul trimite solicitarea prin serviciul de formulare conectat; nu se trimite până când serviciul nu este configurat."]
    ]
  }
};

function renderLegal(key) {
  const page = legalPages[key];
  if (!page) return notFound();
  return `${pageIntro("Informații legale", page.title, page.intro)}
    <section class="section" style="padding-top:8px"><div class="legal-copy">
      ${page.sections.map(([title, copy]) => `<h2>${title}</h2><p>${copy}</p>`).join("")}
      ${key === "returns" ? `<form class="form-card hosted-form" data-form-kind="notificare de retragere" style="margin-top:30px">
        <h2 style="font-size:1.55rem">Notificare de retragere din contract</h2>
        <p>Completează datele comenzii și confirmă separat transmiterea notificării.</p>
        <div class="form-grid">
          <div class="field"><label for="withdraw-name">Numele tău*</label><input id="withdraw-name" name="name" required></div>
          <div class="field"><label for="withdraw-email">E-mail*</label><input id="withdraw-email" name="email" type="email" required></div>
          <div class="field"><label for="withdraw-order">Numărul comenzii*</label><input id="withdraw-order" name="orderNumber" required></div>
          <div class="field"><label for="withdraw-date">Data primirii produsului</label><input id="withdraw-date" name="receivedDate" type="date"></div>
          <div class="field field-full"><label for="withdraw-details">Produsele vizate / detalii*</label><textarea id="withdraw-details" name="details" required></textarea></div>
          <label class="check-field field-full"><input type="checkbox" name="withdrawalConfirmation" value="confirmed" required> Confirm că notific retragerea din contract pentru comanda indicată.*</label>
          <button class="button button-primary field-full" type="submit">Confirmă și transmite notificarea</button>
        </div>
        <div class="form-status" role="status" hidden></div>
        <p class="form-hint">Data și ora solicitării sunt înregistrate de serviciul de formulare la transmitere; verifică funcția de confirmare automată în contul furnizorului.</p>
      </form>` : ""}
    </div></section>`;
}

function renderCheckout(id) {
  const basket = baskets.find((item) => item.id === id);
  if (!basket) return notFound();
  const checkoutReady = Boolean(config.checkoutUrl);
  const savedDetails = JSON.parse(sessionStorage.getItem("cuib-checkout-details") || "{}");
  const giftMessage = savedDetails.giftMessage || "";
  const deliveryDate = savedDetails.deliveryDate || "";
  const deliveryArea = savedDetails.deliveryArea === "sibiu"
    ? "Sibiu și maximum 30 km"
    : savedDetails.deliveryArea === "other" ? "Altă localitate" : "";
  const deliveryMethodLabels = { courier: "Curier", locker: "Locker (EasyBox / FANBox)", pickup: "Ridicare" };
  const deliveryMethod = deliveryMethodLabels[savedDetails.deliveryMethod] || "";
  return `${pageIntro("Comanda ta", "Un pas până la darul potrivit.", "Verifică selecția și pregătește detaliile pentru checkout-ul găzduit.")}
    <section class="section" style="padding-top:16px"><div class="form-layout">
      <div class="form-card">
        <p class="eyebrow">Previzualizare coș</p><h2 style="font-size:1.8rem">${escapeHtml(basket.name)}</h2>
        <div class="item-row"><span>${escapeHtml(basket.name)}</span><strong>${moneyText(currentPrice(basket))}</strong></div>
        <div class="item-row"><span>Livrare</span><span>Se calculează la confirmare</span></div>
        <div class="item-row"><strong>Total estimativ</strong><strong>${moneyText(currentPrice(basket))} + livrare</strong></div>
        <p class="form-hint" style="margin-top:18px"><span>Mesaj pentru felicitare:</span> ${escapeHtml(giftMessage || "Se poate adăuga în checkout.")}</p>
        <p class="form-hint"><span>Metoda preferată:</span> ${escapeHtml(deliveryMethod || "Se alege în checkout.")}</p>
        <p class="form-hint"><span>Zona preferată:</span> ${escapeHtml(deliveryArea || "Se alege în checkout.")}</p>
        <p class="form-hint"><span>Data preferată:</span> ${escapeHtml(deliveryDate || "Se alege în checkout.")}</p>
        <p class="notice">Acesta este un placeholder, nu o comandă și nu se efectuează plăți aici. Înlocuiește linkul de checkout cu magazinul tău găzduit înainte de lansare.</p>
        <div class="field" style="margin-top:16px"><label for="discount-code">Cod de reducere (placeholder)</label><div style="display:flex;gap:8px"><input id="discount-code" placeholder="Introdu codul"><button class="button button-outline button-small" type="button" disabled>Aplică</button></div><small class="form-hint">Câmp demonstrativ; codurile se gestionează în platforma de checkout.</small></div>
        <button class="button button-primary" type="button" ${checkoutReady ? "" : "disabled"} data-hosted-checkout style="margin-top:18px">${checkoutReady ? "Continuă spre checkout găzduit" : "Checkout găzduit — configurează linkul"}</button>
      </div>
      <aside><h2 style="font-size:1.6rem">Detalii pe care le vei completa</h2>
        <div class="budget-examples">
          <div class="budget-example"><strong>Datele tale</strong><span>Nume, telefon și e-mail pentru confirmare.</span></div>
          <div class="budget-example"><strong>Destinatarul</strong><span>Adresă separată de livrare și persoană de contact.</span></div>
          <div class="budget-example"><strong>Data livrării</strong><span>Data preferată, confirmată în funcție de disponibilitate.</span></div>
          <div class="budget-example"><strong>Mesajul cadou</strong><span>Poți adăuga un mesaj fără ca prețurile să apară în colet.</span></div>
        </div>
        <p class="form-hint" style="margin-top:16px">Nu trimite date personale până când nu configurezi o platformă de checkout și o informare de confidențialitate completă.</p>
      </aside>
    </div></section>`;
}

function notFound() {
  return `<section class="not-found"><p class="eyebrow">Pagina nu a fost găsită</p><h1 style="font-size:2.5rem">Ne pare rău.</h1><p>Linkul poate fi vechi sau greșit.</p><a class="button button-primary" href="#home">Înapoi la început</a></section>`;
}

function renderFooter() {
  footer.className = "site-footer";
  footer.innerHTML = `<div class="footer-top">
    <div class="footer-column"><a class="brand" href="#home"><svg class="brand-mark" viewBox="0 0 48 48" fill="none" stroke="var(--cp-brand-velvet)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M24 29V10m0 9c-5-6-11-5-12-1 4 4 9 4 12 1Zm0-2c5-7 11-5 12-1-4 4-9 4-12 1ZM8 29c3 8 8 12 16 12s13-4 16-12H8Zm5 6h22m-18 4h14"/>
    </svg><strong>Maison Dar</strong></a>
      <p style="margin-top:18px">Daruri alese cu rost, pregătite cu grijă în România.</p></div>
    <div class="footer-column"><h3>Descoperă</h3><nav class="footer-links" aria-label="Linkuri magazin">
      <a href="#shop">Toate coșurile</a><a href="#custom">Coș personalizat</a><a href="#corporate">Pentru companii</a><a href="#about">Povestea noastră</a></nav></div>
    <div class="footer-column"><h3>Ajutor</h3><nav class="footer-links" aria-label="Linkuri ajutor">
      <a href="#delivery">Livrare și întrebări</a><a href="#contact">Contact</a><a href="#legal/terms">Termeni și condiții</a><a href="#legal/privacy">Confidențialitate</a><a href="#legal/cookies">Cookie-uri</a><a href="#legal/returns">Retur și retragere</a></nav></div>
    <div class="footer-column"><h3>Datele firmei</h3>    <p><strong>${escapeHtml(config.companyName)}</strong><br>${escapeHtml(config.companyAddress)}<br><span>Nr. Reg. Com.:</span> ${escapeHtml(config.registrationNumber)}<br><span>CUI:</span> ${escapeHtml(config.taxCode)}</p>
      <p><a href="tel:${escapeHtml(config.phone)}">${escapeHtml(config.phoneDisplay)}</a><br><a href="mailto:${escapeHtml(config.email)}">${escapeHtml(config.email)}</a></p>
      <a class="text-link" href="#legal/returns">Retrage-te din contract online</a></div>
  </div>
  <div class="footer-bottom"><span>© ${new Date().getFullYear()} ${escapeHtml(config.brandName)}. <span>Toate drepturile rezervate.</span></span><span>Prețuri în RON · Informațiile legale sunt șabloane de completat înainte de lansare.</span></div>`;
}

function applyFilters() {
  const form = document.querySelector("#shop-filters");
  const results = document.querySelector("#shop-results");
  if (!form || !results) return;
  const data = new FormData(form);
  const tier = data.get("tier");
  const occasion = data.get("occasion");
  const alcohol = data.getAll("alcohol");
  const filtered = baskets.filter((item) =>
    (!tier || item.tierId === tier) &&
    (!occasion || item.occasion.includes(occasion)) &&
    (!alcohol.length || (alcohol.length === 2) || (alcohol.includes("with") && item.alcohol) || (alcohol.includes("without") && !item.alcohol))
  );
  results.innerHTML = productGrid(filtered);
  applyLocalization(results);
}

function showFormMessage(form, message) {
  const status = form.querySelector(".form-status");
  if (!status) return;
  originalFormMessages.set(status, message);
  status.textContent = localizedFormMessage(message);
  status.hidden = false;
  applyLocalization(status);
}

async function submitHostedForm(form) {
  const status = form.querySelector(".form-status");
  const endpoint = config.formEndpoint.trim();
  if (!endpoint) {
    showFormMessage(form, "Formularul nu este conectat încă. Completează config.js cu endpoint-ul furnizorului (de exemplu Formspree) înainte de lansare. Datele nu au fost trimise.");
    return;
  }
  const formData = new FormData(form);
  const values = Object.fromEntries(formData.entries());
  values.formType = form.dataset.formKind || "formular";
  values.submittedAt = new Date().toISOString();
  const submitButton = form.querySelector('[type="submit"]');
  if (submitButton) submitButton.disabled = true;
  showFormMessage(form, "Se trimite solicitarea…");
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Accept": "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(values)
    });
    if (!response.ok) throw new Error(`Serviciul de formulare a răspuns cu statusul ${response.status}.`);
    form.reset();
    syncDeliveryMethodOptions(form);
    syncDeliveryDateMinimum(form);
    syncDeliveryAddressFields(form);
    syncInvoiceFields(form);
    const budgetInput = form.querySelector("#custom-budget");
    if (budgetInput) syncCustomBudgetValidation(budgetInput);
    applyLocalization();
    showFormMessage(form, "Solicitarea a fost trimisă. Îți vom răspunde în maximum o zi lucrătoare.");
  } catch (error) {
    showFormMessage(form, `Nu am putut trimite formularul. ${error instanceof Error ? error.message : "Verifică legătura și încearcă din nou."}`);
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
}

function render() {
  const rawHash = window.location.hash.slice(1) || "home";
  const routeHash = rawHash.split("?")[0];
  const [route, ...rest] = routeHash.split("/");
  const id = decodeURIComponent(rest.join("/").split("?")[0] || "");
  const query = rawHash.includes("?") ? new URLSearchParams(rawHash.slice(rawHash.indexOf("?") + 1)) : new URLSearchParams();
  switch (route) {
    case "home": main.innerHTML = renderHome(); break;
    case "shop": main.innerHTML = renderShop(query.get("occasion") || ""); break;
    case "basket": main.innerHTML = renderBasket(id); break;
    case "custom": main.innerHTML = renderCustom(); break;
    case "corporate": main.innerHTML = renderCorporate(); break;
    case "about": main.innerHTML = renderAbout(); break;
    case "contact": main.innerHTML = renderContact(); break;
    case "delivery": main.innerHTML = renderDelivery(); break;
    case "legal": main.innerHTML = renderLegal(id); break;
    case "checkout": main.innerHTML = renderCheckout(id); break;
    default: main.innerHTML = notFound();
  }
  initializeGomagWidgets();
  const nav = document.querySelector("#primary-nav");
  const toggle = document.querySelector(".menu-toggle");
  nav?.classList.remove("is-open");
  toggle?.setAttribute("aria-expanded", "false");
  toggle?.setAttribute("aria-label", "Deschide meniul");
  currentPageTitle = route === "home"
    ? "Coșuri cadou cu rost"
    : main.querySelector("h1")?.textContent.trim() || "Maison Dar";
  document.querySelectorAll(".hosted-form, #basket-options").forEach((form) => {
    const deliveryArea = form.querySelector('[name="deliveryArea"]');
    const deliveryMethod = form.querySelector('[name="deliveryMethod"]');
    const requestInvoice = form.querySelector('[name="requestInvoice"]');
    deliveryArea?.addEventListener("change", () => {
      syncDeliveryMethodOptions(form);
      syncDeliveryAddressFields(form);
      syncDeliveryDateMinimum(form);
      applyLocalization();
    });
    deliveryMethod?.addEventListener("change", () => {
      syncDeliveryMethodOptions(form);
      syncDeliveryAddressFields(form);
      syncDeliveryDateMinimum(form);
      applyLocalization();
    });
    requestInvoice?.addEventListener("change", () => syncInvoiceFields(form));
    const budgetInput = form.querySelector("#custom-budget");
    budgetInput?.addEventListener("input", () => syncCustomBudgetValidation(budgetInput));
    syncDeliveryMethodOptions(form);
    syncDeliveryAddressFields(form);
    syncInvoiceFields(form);
    syncDeliveryDateMinimum(form);
  });
  if (route === "shop") {
    const form = document.querySelector("#shop-filters");
    form?.addEventListener("change", applyFilters);
    form?.addEventListener("reset", () => requestAnimationFrame(applyFilters));
    applyFilters();
  }
  document.querySelectorAll("[data-gallery-index]").forEach((button) => {
    button.addEventListener("click", () => {
      const photo = document.querySelector("#gallery-main");
      const selected = baskets.find((item) => item.id === id)?.photos[Number(button.dataset.galleryIndex)];
      if (!photo || !selected) return;
      photo.src = selected.url;
      photo.alt = selected.alt;
      document.querySelectorAll("[data-gallery-index]").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
    });
  });
  document.querySelectorAll("[data-basket-checkout]").forEach((anchor) => {
    anchor.addEventListener("click", () => {
      const details = {
        giftMessage: document.querySelector("#gift-message")?.value || "",
        deliveryDate: document.querySelector("#delivery-date")?.value || "",
        deliveryArea: document.querySelector('#basket-options [name="deliveryArea"]')?.value || "",
        deliveryMethod: document.querySelector('#basket-options [name="deliveryMethod"]')?.value || ""
      };
      sessionStorage.setItem("cuib-checkout-details", JSON.stringify(details));
    });
  });
  document.querySelectorAll(".hosted-form").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (form.dataset.formKind === "coș personalizat") {
        const budgetInput = form.querySelector('[name="budget"]');
        const selectedPreset = form.querySelector('[name="budgetPreset"]:checked');
        if (budgetInput && !syncCustomBudgetValidation(budgetInput)) {
          budgetInput.reportValidity();
          return;
        }
        const budget = Number(budgetInput?.value || selectedPreset?.value || 0);
        if (budget < 100) {
          budgetInput?.reportValidity();
          return;
        }
        if (budgetInput && !budgetInput.value) budgetInput.value = String(budget);
      }
      if (!form.reportValidity()) return;
      void submitHostedForm(form);
    });
  });
  const hostedCheckout = document.querySelector("[data-hosted-checkout]");
  hostedCheckout?.addEventListener("click", () => {
    if (config.checkoutUrl) window.location.assign(config.checkoutUrl.replace("{productId}", encodeURIComponent(id)));
  });
  applyLocalization();
  document.title = `${localizedText(currentPageTitle)} — Maison Dar`;
  sortOccasionDropdowns();
}

function init() {
  renderFooter();
  document.documentElement.lang = activeLanguage;
  document.querySelector(".language-switch").addEventListener("click", (event) => {
    const button = event.target.closest("[data-language]");
    if (button) selectLanguage(button.dataset.language);
  });
  const savedChoice = localStorage.getItem("cuib-cookie-choice");
  const cookieNotice = document.querySelector("#cookie-notice");
  if (!savedChoice) cookieNotice.hidden = false;
  cookieNotice.addEventListener("click", (event) => {
    const button = event.target.closest("[data-cookie-choice]");
    if (!button) return;
    localStorage.setItem("cuib-cookie-choice", button.dataset.cookieChoice);
    cookieNotice.hidden = true;
  });
  document.querySelector(".menu-toggle").addEventListener("click", (event) => {
    const button = event.currentTarget;
    const expanded = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!expanded));
    button.setAttribute("aria-label", expanded ? "Deschide meniul" : "Închide meniul");
    document.querySelector("#primary-nav").classList.toggle("is-open", !expanded);
    originalAttributes.get(button)?.delete("aria-label");
    applyLocalization();
  });
  window.addEventListener("hashchange", render);
  const loadJson = async (path, label) => {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Nu am putut încărca ${label} (${response.status}).`);
    return response.json();
  };
  Promise.all([
    loadJson("./data/baskets.json", "produsele"),
    loadJson("./i18n/en.json", "traducerea în engleză"),
    loadJson("./i18n/de.json", "traducerea în germană")
  ])
    .then(([data, english, german]) => {
      if (!Array.isArray(data)) throw new Error("Fișierul cu produse trebuie să conțină o listă JSON.");
      if (!english || typeof english !== "object" || !german || typeof german !== "object") {
        throw new Error("Fișierele de traducere trebuie să conțină obiecte JSON.");
      }
      localeDictionaries = { en: english, de: german };
      baskets = data.filter((item) => item.active !== false && item.stock !== "out-of-stock");
      renderFooter();
      render();
    })
    .catch((error) => {
      main.innerHTML = `<section class="not-found"><h1 style="font-size:2.5rem">Nu am putut încărca catalogul.</h1><p>${escapeHtml(error.message)} Deschide site-ul printr-un server static, nu direct din fișierul HTML.</p></section>`;
    });
}

init();
