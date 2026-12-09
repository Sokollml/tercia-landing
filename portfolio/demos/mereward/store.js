(() => {
  'use strict';
  const site = document.body;
  const en = site.lang === 'en';
  const t = (ru, english) => en ? english : ru;
  const config = JSON.parse(document.querySelector('#shop-data').textContent);
  const links = site.dataset.root;
  const storageKey = 'mereward-bag-v1';
  const allows = (id,size) => products.get(id)?.sizes?.includes(size) ?? ['XS','S','M','L'].includes(size);
  const products = new Map(config.map(item => [item.id,item]));
  const price = sum => new Intl.NumberFormat(en?'en-GB':'ru',{style:'currency',currency:'RUB',maximumFractionDigits:0}).format(sum);
  let entries = [];
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) entries = saved.filter(item => item && products.has(item.id) && allows(item.id,item.size) && Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 5);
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
    if (!allows(id,size) || !products.has(id)) return;
    const current = entries.find(item => item.id===id && item.size===size);
    if (current?.quantity === 5) { feedback.textContent = t('Для одного размера можно добавить до пяти вещей.','Up to five pieces per size.'); return; }
    if (current) current.quantity++;
    else entries.push({id,size,quantity:1});
    save();
    feedback.replaceChildren(document.createTextNode(t('Добавлено. ','Added. ')),element('a',t('Открыть сумку →','View bag →'),{href:links+'cart/'}));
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
  document.querySelectorAll('form[data-kit]').forEach(form=>{
    const checks=Array.from(form.querySelectorAll('[name=include]')), sum=form.querySelector('[data-kit-total]'),note=form.querySelector('[data-kit-status]');
    const chosen=()=>checks.filter(c=>c.checked);
    function refresh(){for(const c of checks){const s=form.elements['size-'+c.value];s.disabled=!c.checked;s.required=c.checked}
      sum.textContent=price(chosen().reduce((n,c)=>n+products.get(c.value).price,0));form.querySelector('[type=submit]').disabled=!chosen().length;note.replaceChildren()}
    form.addEventListener('change',refresh);refresh();
    form.addEventListener('submit',e=>{e.preventDefault();if(!form.reportValidity()||!chosen().length)return;
      const add=chosen().map(c=>({id:c.value,size:form.elements['size-'+c.value].value}));
      if(add.some(v=>!products.has(v.id)||!allows(v.id,v.size)))return;
      if(add.some(v=>entries.some(x=>x.id===v.id&&x.size===v.size&&x.quantity>=5))){note.textContent=t('В сумке уже пять вещей одного размера. Комплект не добавлен.','One size already has five pieces in your bag. Nothing was added.');return}
      for(const v of add){const existing=entries.find(x=>x.id===v.id&&x.size===v.size);if(existing)existing.quantity++;else entries.push({...v,quantity:1})}save();note.replaceChildren(document.createTextNode(t('Добавлено вещей: ','Pieces added: ')+add.length+'. '),element('a',t('Открыть сумку →','View bag →'),{href:links+'cart/'}))})
  });
  const finder = document.querySelector('#fit-finder');
  if (finder) {
    const groups = {top:['bust'],bottom:['waist','hips']};
    const limits = {bust:[82,86,90,94],waist:[64,68,72,76],hips:[90,94,98,102]};
    const ans = document.querySelector('#fit-answer');
    function fields() {
      const shown=groups[finder.elements.type.value];
      finder.querySelectorAll('[data-measure]').forEach(label=>{
        const active=shown.includes(label.dataset.measure);
        label.hidden=!active; label.querySelector('input').required=active; label.querySelector('input').disabled=!active;
      });
      ans.textContent='';
    }
    finder.addEventListener('input',()=>{ans.textContent=''});
    finder.elements.type.addEventListener('change',fields); fields();
    finder.addEventListener('submit',event=>{
      event.preventDefault();
      if(!finder.reportValidity()) return;
      const sizes=['XS','S','M','L'], active=groups[finder.elements.type.value];
      const indices=active.map(k=>limits[k].findIndex(x=>Number(finder.elements[k].value)<=x));
      const small=active.every(k=>Number(finder.elements[k].value)<limits[k][0]-2);
      ans.textContent=indices.includes(-1)||small ? t('Мерки выходят за пределы ориентиров этой сетки. Сравните их с таблицей и мерками изделия перед выбором.','Your measurements fall outside this chart. Compare them with the table and garment measurements before choosing.') : t('Начните примерку с размера ','Start with size ')+sizes[Math.max(...indices)]+t('. Сравните длину изделия с вещью, которая хорошо сидит.','. Compare the garment length with a piece that fits you well.');
    });
  }
  const catalog = document.querySelector('[data-catalog]');
  if (catalog) {
    const cards = [...catalog.children];
    const filters = [...document.querySelectorAll('[data-category]')];
    const sort = document.querySelector('#catalog-sort');
    const search=document.querySelector('#piece-query');
    const empty=document.querySelector('#no-pieces');
    let category = 'all';
    function update() {
      const norm = val=>(val||'').trim().toLowerCase().replace(/ё/g,'е');
      const query=norm(search?.value);
      const visible = cards.filter(card => (category==='all' || card.dataset.group===category) && norm(card.dataset.search).includes(query));
      if(empty)empty.hidden=visible.length>0;
      for (const card of cards) card.hidden = !visible.includes(card);
      const order = sort.value;
      if (order !== 'default') visible.sort((a,b) => (Number(a.dataset.price)-Number(b.dataset.price))*(order==='asc'?1:-1));
      catalog.append(...visible);
      for(const filter of filters) filter.setAttribute('aria-pressed',String(filter.dataset.category===category));
      document.querySelector('#result-count').textContent=String(visible.length);
    }
    for (const filter of filters) filter.addEventListener('click',()=>{category=filter.dataset.category;update();});
    sort.addEventListener('change',update);
    search?.addEventListener('input',update);
    document.querySelector('#reset-search')?.addEventListener('click',()=>{category='all';search.value='';sort.value='default';update();search.focus()});
    update();
  }
  updateCount();
  renderCart();
})();
