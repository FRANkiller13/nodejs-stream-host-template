// =====================================================================
// StreamHost — Client-side
// =====================================================================
(function () {
  const products = JSON.parse(localStorage.getItem('products') || '[]');
  const container = document.getElementById('products-grid');
  if (!container) return;

  async function init() {
    let items = products;
    if (items.length === 0) {
      try {
        const r = await fetch('/products');
        items = await r.json();
        localStorage.setItem('products', JSON.stringify(items));
      } catch (e) {
        console.warn('Could not load products', e);
      }
    }

    items.forEach((p) => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="icon">${p.icon}</div>
        <h3>${p.name}</h3>
        <div class="price">$${p.price.toFixed(2)}<small>/mo</small></div>
        <p class="desc">${p.description}</p>
        <ul>
          ${p.features.map((f) => `<li>${f}</li>`).join('')}
        </ul>
        <form id="add-form-${p.id}" method="POST" action="/cart/add">
          <input type="hidden" name="id" value="${p.id}" />
          <button class="btn btn-primary">Add to Cart</button>
        </form>
      `;
      container.appendChild(card);
    });

    // Make add buttons work
    document.querySelectorAll('#add-form-*').forEach((f) => {
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = f.querySelector('input[name=id]').value;
        fetch('/cart/add', {
          method: 'POST',
          body: JSON.stringify({ id }),
          headers: { 'Content-Type': 'application/json' },
        }).then(() => {
          window.location.href = '/cart';
        });
      });
    });
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
