/* ==========================================================================
   Kuswāt — shared site logic
   Loaded on every page. Reads editable content from /content/*.json
   (these files are what the admin panel edits) and wires up the
   category drawer, cart drawer, quick-view modal and WhatsApp checkout.
   ========================================================================== */
window.Kuswat = (function () {
  "use strict";

  const CART_KEY = "kuswat_cart_v1";
  let DATA = { settings: null, categories: [], products: [] };

  /* ---------- helpers ---------- */
  function formatPrice(n) {
    return "৳" + Number(n).toLocaleString("en-US");
  }

  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function getParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  /* ---------- data loading ---------- */
  async function loadData() {
    const [settings, categories, products] = await Promise.all([
      fetch("content/settings.json").then((r) => r.json()),
      fetch("content/categories.json").then((r) => r.json()),
      fetch("content/products.json").then((r) => r.json())
    ]);
    DATA.settings = settings;
    DATA.categories = categories.categories || [];
    DATA.products = products.products || [];
    return DATA;
  }

  /* ---------- overlay (drawer / modal) management ---------- */
  function openEl(el) { if (el) el.classList.add("is-open"); }
  function closeEl(el) { if (el) el.classList.remove("is-open"); }

  function closeAllOverlays() {
    qsa(".drawer, .scrim, .modal-scrim").forEach((el) => el.classList.remove("is-open"));
    document.body.style.overflow = "";
  }

  function setupOverlayDismiss() {
    qsa(".scrim, .modal-scrim").forEach((el) => {
      el.addEventListener("click", (e) => {
        if (e.target === el) closeAllOverlays();
      });
    });
    qsa("[data-close]").forEach((btn) => btn.addEventListener("click", closeAllOverlays));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllOverlays();
    });
  }

  /* ---------- header / brand / drawer ---------- */
  function renderHeader() {
    const s = DATA.settings;
    qsa("[data-brand-name]").forEach((el) => (el.textContent = s.business_name || "Kuswāt"));
    document.title = document.title.replace("Kuswāt", s.business_name || "Kuswāt");

    if (s.logo) {
      qsa("[data-brand-logo]").forEach((img) => {
        img.src = s.logo;
        img.style.display = "block";
        img.alt = s.business_name || "";
      });
      qsa("[data-brand-name]").forEach((el) => (el.style.display = "none"));
    }

    // category drawer list
    const listEls = qsa("[data-category-list]");
    listEls.forEach((list) => {
      list.innerHTML = "";
      const allLink = document.createElement("a");
      allLink.href = "shop.html";
      allLink.className = "drawer-link";
      allLink.dataset.cat = "";
      allLink.innerHTML = "<span>All Jewelry</span>";
      list.appendChild(allLink);

      DATA.categories.forEach((cat) => {
        const count = DATA.products.filter((p) => p.category === cat.slug).length;
        const a = document.createElement("a");
        a.href = "shop.html?cat=" + encodeURIComponent(cat.slug);
        a.className = "drawer-link";
        a.dataset.cat = cat.slug;
        a.innerHTML = `<span>${cat.name}</span><span class="count">${count}</span>`;
        list.appendChild(a);
      });
    });

    // drawer toggles
    qsa("[data-cat-toggle]").forEach((btn) =>
      btn.addEventListener("click", () => {
        closeAllOverlays();
        openEl(qs("#catDrawer"));
        openEl(qs("#scrim"));
        document.body.style.overflow = "hidden";
      })
    );

    // intercept drawer link clicks when already on shop page (filter without reload)
    qsa("[data-category-list] a").forEach((a) => {
      a.addEventListener("click", (e) => {
        if (window.KuswatPage === "shop") {
          e.preventDefault();
          const cat = a.dataset.cat || "";
          const url = cat ? "shop.html?cat=" + cat : "shop.html";
          window.history.pushState({}, "", url);
          closeAllOverlays();
          if (window.KuswatShop && window.KuswatShop.applyFilterFromURL) {
            window.KuswatShop.applyFilterFromURL();
          }
        } else {
          closeAllOverlays();
        }
      });
    });

    renderFooter();
    renderCartBadge();
  }

  function renderFooterCategories() {
    qsa("[data-footer-categories]").forEach((box) => {
      box.innerHTML = DATA.categories
        .map((c) => `<a href="shop.html?cat=${encodeURIComponent(c.slug)}">${c.name}</a>`)
        .join("");
    });
  }

  function renderFooter() {
    const s = DATA.settings;
    renderFooterCategories();

    // WhatsApp — always shown (number is required), both as icon link and visible text
    qsa("[data-wa-link]").forEach((el) => {
      el.href = waLink("Hi " + (s.business_name || "") + ", I have a question about your products.");
    });
    qsa("[data-wa-number]").forEach((el) => (el.textContent = formatPhoneDisplay(s.whatsapp_number)));

    // Messenger, Facebook, Instagram — only shown once the admin fills the link in
    toggleSocial("[data-fb-link]", s.facebook);
    toggleSocial("[data-mg-link]", s.messenger);
    toggleSocial("[data-ig-link]", s.instagram);

    // Email — shown once the admin fills it in
    qsa("[data-email-link]").forEach((el) => {
      if (s.email) { el.href = "mailto:" + s.email; el.style.display = ""; }
      else { el.style.display = "none"; }
    });
  }

  function toggleSocial(selector, url) {
    qsa(selector).forEach((el) => {
      if (url) { el.href = url; el.style.display = ""; }
      else { el.style.display = "none"; }
    });
  }

  function formatPhoneDisplay(raw) {
    if (!raw) return "";
    // show as +880 1XXX-XXXXXX style if it looks like a BD number, else as-is
    const digits = raw.replace(/[^0-9]/g, "");
    if (digits.startsWith("880") && digits.length === 13) {
      return "+880 " + digits.slice(3, 7) + "-" + digits.slice(7);
    }
    return raw;
  }

  function waLink(message) {
    const num = (DATA.settings.whatsapp_number || "").replace(/[^0-9]/g, "");
    return "https://wa.me/" + num + "?text=" + encodeURIComponent(message);
  }

  /* ---------- cart (stored per-device in this browser) ---------- */
  function getCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
    catch (e) { return []; }
  }
  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    renderCartBadge();
  }
  function addToCart(id, qty) {
    qty = qty || 1;
    const cart = getCart();
    const existing = cart.find((i) => i.id === id);
    if (existing) existing.qty += qty;
    else cart.push({ id, qty });
    saveCart(cart);
    showToast("Added to cart");
  }
  function updateQty(id, qty) {
    let cart = getCart();
    if (qty <= 0) cart = cart.filter((i) => i.id !== id);
    else { const it = cart.find((i) => i.id === id); if (it) it.qty = qty; }
    saveCart(cart);
    renderCartDrawer();
  }
  function removeFromCart(id) {
    const cart = getCart().filter((i) => i.id !== id);
    saveCart(cart);
    renderCartDrawer();
  }
  function cartCount() {
    return getCart().reduce((sum, i) => sum + i.qty, 0);
  }
  function cartLines() {
    return getCart()
      .map((i) => {
        const product = DATA.products.find((p) => p.id === i.id);
        return product ? { ...i, product } : null;
      })
      .filter(Boolean);
  }
  function cartTotal() {
    return cartLines().reduce((sum, l) => sum + l.product.price * l.qty, 0);
  }

  function renderCartBadge() {
    qsa("[data-cart-count]").forEach((el) => {
      const n = cartCount();
      el.textContent = n;
      el.style.display = n > 0 ? "flex" : "none";
    });
  }

  function showToast(msg) {
    const t = qs("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("is-open");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove("is-open"), 2200);
  }

  /* ---------- cart drawer UI ---------- */
  function openCart() {
    closeAllOverlays();
    renderCartDrawer();
    openEl(qs("#cartDrawer"));
    openEl(qs("#scrim"));
    document.body.style.overflow = "hidden";
  }

  function renderCartDrawer(showCheckout) {
    const body = qs("#cartDrawerBody");
    const foot = qs("#cartDrawerFoot");
    if (!body) return;
    const lines = cartLines();

    if (showCheckout) {
      foot.innerHTML = "";
      body.innerHTML = checkoutFormHTML();
      wireCheckoutForm();
      return;
    }

    if (lines.length === 0) {
      body.innerHTML = `<div class="cart-empty"><p>Your cart is empty.</p><a href="shop.html" class="btn btn-outline" data-close>Browse the shop</a></div>`;
      foot.innerHTML = "";
      return;
    }

    body.innerHTML = lines
      .map(
        (l) => `
      <div class="cart-item" data-line="${l.id}">
        <img src="${l.product.image}" alt="${l.product.name}">
        <div class="cart-item-info">
          <p class="cat">${categoryName(l.product.category)}</p>
          <p class="name">${l.product.name}</p>
          <div class="cart-item-row">
            <div class="qty-control small">
              <button data-qty-down>&minus;</button>
              <span>${l.qty}</span>
              <button data-qty-up>+</button>
            </div>
            <span class="price">${formatPrice(l.product.price * l.qty)}</span>
          </div>
          <button class="remove-link" data-remove style="margin-top:8px;background:none;border:none;padding:0;">Remove</button>
        </div>
      </div>`
      )
      .join("");

    qsa("[data-line]", body).forEach((row) => {
      const id = row.dataset.line;
      const line = lines.find((l) => l.id === id);
      qs("[data-qty-up]", row).addEventListener("click", () => updateQty(id, line.qty + 1));
      qs("[data-qty-down]", row).addEventListener("click", () => updateQty(id, line.qty - 1));
      qs("[data-remove]", row).addEventListener("click", () => removeFromCart(id));
    });

    foot.innerHTML = `
      <div class="cart-total-row"><span>Subtotal</span><strong>${formatPrice(cartTotal())}</strong></div>
      <button class="btn btn-gold btn-block" id="goCheckout">Checkout</button>
    `;
    qs("#goCheckout").addEventListener("click", () => renderCartDrawer(true));
  }

  function categoryName(slug) {
    const c = DATA.categories.find((c) => c.slug === slug);
    return c ? c.name : slug;
  }

  function checkoutFormHTML() {
    return `
      <div style="padding: 18px 22px 0;">
        <button class="back-link" id="backToCart" style="background:none;border:none;">&larr; Back to cart</button>
        <h3 style="font-family:var(--font-display);font-style:italic;font-size:20px;margin:0 0 18px;">Your details</h3>
        <form id="checkoutForm">
          <div class="field">
            <label for="custName">Full name</label>
            <input id="custName" required>
          </div>
          <div class="field">
            <label for="custPhone">Phone number</label>
            <input id="custPhone" required inputmode="tel">
          </div>
          <div class="field">
            <label for="custAddress">Delivery address</label>
            <textarea id="custAddress" required></textarea>
          </div>
          <div class="field">
            <label>Payment method</label>
            <div class="pay-options">
              <label class="pay-option is-active">
                <input type="radio" name="pay" value="COD" checked> Cash on Delivery
              </label>
              <label class="pay-option">
                <input type="radio" name="pay" value="bKash"> bKash
              </label>
              <label class="pay-option">
                <input type="radio" name="pay" value="Nagad"> Nagad
              </label>
            </div>
          </div>
          <div id="payNote"></div>
          <button type="submit" class="btn btn-gold btn-block">Confirm via WhatsApp</button>
        </form>
      </div>
    `;
  }

  function wireCheckoutForm() {
    qs("#backToCart").addEventListener("click", () => renderCartDrawer(false));
    const radios = qsa('input[name="pay"]');
    const note = qs("#payNote");
    function updateNote() {
      qsa(".pay-option").forEach((el) => el.classList.toggle("is-active", el.querySelector("input").checked));
      const val = radios.find((r) => r.checked).value;
      const s = DATA.settings;
      if (val === "bKash") {
        note.innerHTML = `<div class="pay-note">Send the total amount to bKash number <strong>${s.bkash_number}</strong> (Send Money), then share the Transaction ID on WhatsApp.</div>`;
      } else if (val === "Nagad") {
        note.innerHTML = `<div class="pay-note">Send the total amount to Nagad number <strong>${s.nagad_number}</strong> (Send Money), then share the Transaction ID on WhatsApp.</div>`;
      } else {
        note.innerHTML = `<div class="pay-note">Pay in cash when your order arrives.</div>`;
      }
    }
    radios.forEach((r) => r.addEventListener("change", updateNote));
    updateNote();

    qs("#checkoutForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = qs("#custName").value.trim();
      const phone = qs("#custPhone").value.trim();
      const address = qs("#custAddress").value.trim();
      const pay = radios.find((r) => r.checked).value;
      const lines = cartLines();

      let msg = `New order — ${DATA.settings.business_name}\n\n`;
      lines.forEach((l) => {
        msg += `• ${l.product.name} x${l.qty} — ${formatPrice(l.product.price * l.qty)}\n`;
      });
      msg += `\nTotal: ${formatPrice(cartTotal())}`;
      msg += `\nPayment: ${pay}`;
      msg += `\n\nName: ${name}\nPhone: ${phone}\nAddress: ${address}`;

      window.open(waLink(msg), "_blank");
      saveCart([]);
      renderCartDrawer(false);
      closeAllOverlays();
    });
  }

  /* ---------- quick view modal ---------- */
  function openQuickView(productId) {
    const p = DATA.products.find((x) => x.id === productId);
    if (!p) return;
    qs("#qvImage").src = p.image;
    qs("#qvImage").alt = p.name;
    qs("#qvCat").textContent = categoryName(p.category);
    qs("#qvName").textContent = p.name;
    qs("#qvPrice").textContent = formatPrice(p.price);
    qs("#qvDesc").textContent = p.description || "";
    let qty = 1;
    const qtyLabel = qs("#qvQty");
    qtyLabel.textContent = qty;
    qs("#qvQtyUp").onclick = () => { qty++; qtyLabel.textContent = qty; };
    qs("#qvQtyDown").onclick = () => { qty = Math.max(1, qty - 1); qtyLabel.textContent = qty; };
    qs("#qvAddBtn").onclick = () => { addToCart(p.id, qty); closeAllOverlays(); };

    closeAllOverlays();
    openEl(qs("#quickViewScrim"));
    document.body.style.overflow = "hidden";
  }

  /* ---------- product card template ---------- */
  function productCardHTML(p) {
    const badge = p.badge ? `<span class="badge ${p.badge === "Sale" ? "sale" : ""}">${p.badge}</span>` : "";
    return `
      <article class="card" data-id="${p.id}">
        <div class="card-media">
          ${badge}
          <a href="#" data-quick-view="${p.id}"><img src="${p.image}" alt="${p.name}" loading="lazy"></a>
          <button class="card-quick" data-quick-view="${p.id}" aria-label="Quick view" type="button">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.5"/></svg>
          </button>
        </div>
        <div class="card-body">
          <p class="card-cat">${categoryName(p.category)}</p>
          <h3 class="card-name">${p.name}</h3>
          <p class="price">Price: ${formatPrice(p.price)}</p>
          <button class="add-to-cart-box" data-add="${p.id}" type="button">Add to Cart</button>
        </div>
      </article>`;
  }

  function wireProductGrid(container) {
    qsa("[data-quick-view]", container).forEach((el) =>
      el.addEventListener("click", (e) => {
        e.preventDefault();
        openQuickView(el.dataset.quickView);
      })
    );
    qsa("[data-add]", container).forEach((el) =>
      el.addEventListener("click", (e) => {
        e.preventDefault();
        addToCart(el.dataset.add, 1);
      })
    );
  }

  /* ---------- boot ---------- */
  async function init() {
    try {
      await loadData();
    } catch (err) {
      console.error("Could not load shop content", err);
      const main = qs("main");
      if (main) {
        main.innerHTML =
          '<div class="empty-state"><p>This preview can\'t load the shop content here. Once deployed on Netlify, the site will load it normally.</p></div>';
      }
      return;
    }
    renderHeader();
    setupOverlayDismiss();
    qsa("[data-cart-toggle]").forEach((btn) => btn.addEventListener("click", openCart));
    if (window.KuswatPage === "home") window.KuswatHome && window.KuswatHome.render();
    if (window.KuswatPage === "shop") window.KuswatShop && window.KuswatShop.init();
  }

  document.addEventListener("DOMContentLoaded", init);

  return {
    get data() { return DATA; },
    formatPrice,
    categoryName,
    productCardHTML,
    wireProductGrid,
    qs, qsa, getParam
  };
})();
