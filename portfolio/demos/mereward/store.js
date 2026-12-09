(() => {
  'use strict';
  const site = document.body;
  const en = site.lang === 'en';
  const t = (ru, english) => en ? english : ru;
  const config = JSON.parse(document.querySelector('#shop-data').textContent);
  const links = site.dataset.root;
  const storageKey = 'mereward-bag-v1';
  const sizes = ['XS','S','M','L'];
  const products = new Map(config.map(item => [item.id,item]));
  const price = sum => new Intl.NumberFormat(en?'en-GB':'ru',{style:'currency',currency:'RUB',maximumFractionDigits:0}).format(sum);
  let entries = [];
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) entries = saved.filter(item => item && products.has(item.id) && sizes.includes(item.size) && Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 5);
  } catch {}
  const count = document.querySelector('#bag-count');
  const cart = document.querySelector('#cart-list');
  const checkout = document.querySelector('#checkout');
  const total = document.querySelector('#cart-total');
  const feedback = document.querySelector('#shop-status');
  const shipping = document.querySelector('#shipping-method');
  const delivery = document.querySelector('#shipping-price');

  function updateCount() {
    count.textContent = entries.reduce((sum,item) => sum + item.quantity,0);
  }
  function save() {
    try { localStorage.setItem(storageKey,JSON.stringify(entries)); } catch {}
    updateCount();
  }
  function element(tag,text,attrs={}) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
    return el;
  }
  function change(index, delta) {
    entries[index].quantity += delta;
    entries = entries.filter(item => item.quantity > 0);
    save();
    renderCart();
    cart.querySelector('[data-index="'+index+'"] button')?.focus();
  }
  function renderCart() {
    if (!cart) return;
    checkout.hidden = !entries.length;
    updateTotal();
    if (!entries.length) {
      cart.replaceChildren(element('p',t('В сумке пока ничего нет.','Your bag is empty.')),
        element('a',t('Перейти в каталог','Browse the collection'),{href:links+'catalog/'}));
      return;
    }
    cart.replaceChildren(...entries.map((item,index) => {
      const product = products.get(item.id);
      const row = element('article','',{class:'cart-row','data-index':index});
      const info = element('div');
      const heading = element('h2');
      heading.append(element('a',product.name,{href:links+product.id+'/'}));
      info.append(heading,element('p',item.size+' · '+price(product.price)));
      const controls = element('div','',{class:'qty'});
      const less = element('button','−',{type:'button',class:'quiet','aria-label':t('Уменьшить количество','Decrease quantity')});
      const more = element('button','+',{type:'button',class:'quiet','aria-label':t('Увеличить количество','Increase quantity')});
      less.addEventListener('click',()=>change(index,-1));
      more.disabled = item.quantity >= 5;
      more.addEventListener('click',()=>change(index,1));
      controls.append(less,element('span',item.quantity),more);
      row.append(element('img','',{src:links+product.image,alt:''}),info,controls);
      return row;
    }));
  }
  function updateTotal() {
    const fee = entries.length && shipping.value === 'courier' ? 490 : 0;
    delivery.textContent = price(fee);
    total.textContent = price(entries.reduce((sum,item) => sum+products.get(item.id).price*item.quantity,fee));
  }
  shipping?.addEventListener('change',updateTotal);
  document.querySelector('[data-buy]')?.addEventListener('submit', event => {
    event.preventDefault();
    const id = event.currentTarget.dataset.buy;
    const size = new FormData(event.currentTarget).get('size');
    if (!sizes.includes(size) || !products.has(id)) return;
    const current = entries.find(item => item.id===id && item.size===size);
    if (current?.quantity === 5) { feedback.textContent = t('Для одного размера можно добавить до пяти вещей.','Up to five pieces per size.'); return; }
    if (current) current.quantity++;
    else entries.push({id,size,quantity:1});
    save();
    feedback.textContent = t('Добавлено в сумку.','Added to your bag.');
  });
  document.querySelector('#test-order')?.addEventListener('submit', event => {
    event.preventDefault();
    if (!entries.length) return;
    const method = shipping.options[shipping.selectedIndex].textContent;
    entries=[];
    save();
    renderCart();
    feedback.textContent=t('Пробный заказ оформлен. Получение: ','Demo order complete. Delivery: ')+method+'.';
    feedback.focus();
  });
  const catalog = document.querySelector('[data-catalog]');
  if (catalog) {
    const cards = [...catalog.children];
    const filters = [...document.querySelectorAll('[data-category]')];
    const sort = document.querySelector('#catalog-sort');
    let category = 'all';
    function update() {
      const visible = cards.filter(card => category==='all' || card.dataset.group===category);
      for (const card of cards) card.hidden = !visible.includes(card);
      const order = sort.value;
      if (order !== 'default') visible.sort((a,b) => (Number(a.dataset.price)-Number(b.dataset.price))*(order==='asc'?1:-1));
      catalog.append(...visible);
      for(const filter of filters) filter.setAttribute('aria-pressed',String(filter.dataset.category===category));
      document.querySelector('#result-count').textContent=String(visible.length);
    }
    for (const filter of filters) filter.addEventListener('click',()=>{category=filter.dataset.category;update();});
    sort.addEventListener('change',update);
  }
  updateCount();
  renderCart();
})();
