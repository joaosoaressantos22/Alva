const screen = document.querySelector('#screen');
const nav = document.querySelector('nav');
const plans = [
  { name: 'Semanal', interval: 'A cada 7 dias', price: 79 },
  { name: 'Quinzenal', interval: 'A cada 14 dias', price: 89 },
  { name: 'Mensal', interval: 'A cada 30 dias', price: 99 }
];
const deliveryHistory = [
  { name: 'Rosas e dálias em tons de vinho', date: '12 de dezembro de 2026', flowers: 'Rosas, dálias e cosmos' },
  { name: 'Flores do campo', date: '28 de novembro de 2026', flowers: 'Margaridas, ásteres e lavanda' },
  { name: 'Arranjo em tons de pêssego', date: '14 de novembro de 2026', flowers: 'Rosas, lisianthus e folhagens' }
];
let showExampleHistory = false;
const preferences = { flowers: [], palette: '', style: '' };
const delivery = { cep: '', street: '', number: '', extra: '' };
let selectedPlan = 1;
let page = 'home';
let subscription = null;
let editing = false;
let reminder = 'Sem lembrete';
try {
  const saved = JSON.parse(sessionStorage.getItem('casa-em-flor') || 'null');
  if (saved) ({ subscription, reminder } = saved);
} catch { /* A demonstração também funciona com armazenamento indisponível. */ }

function saveSubscription() {
  try {
    sessionStorage.setItem('casa-em-flor', JSON.stringify({ subscription, reminder }));
  } catch { /* As escolhas seguem disponíveis enquanto a página estiver aberta. */ }
}
const steps = ['plans', 'delivery', 'review'];

const escapeHtml = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const price = plan => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(plan.price);
const action = (label, target, secondary = false) => `<button type="button" class="button ${secondary ? 'secondary' : ''}" data-go="${target}">${label}</button>`;
const submit = label => `<button class="button" type="submit">${label}</button>`;

function heading(title, subtitle) {
  const step = editing ? 0 : steps.indexOf(page) + 1;
  const progress = step ? `<div class="progress" aria-hidden="true">${steps.map((_, index) => `<span class="${index < step ? 'done' : ''}"></span>`).join('')}</div><p class="step">Etapa ${step} de ${steps.length}</p>` : '';
  return `${progress}<h1 class="title">${title}</h1><p class="lead">${subtitle}</p>`;
}

function chips(name, values, selected, multiple = false) {
  return values.map(item => {
    const [label, color] = Array.isArray(item) ? item : [item];
    const checked = multiple ? selected.includes(label) : selected === label;
    return `<label class="chip"><input type="${multiple ? 'checkbox' : 'radio'}" name="${name}" value="${label}" ${checked ? 'checked' : ''}>${color ? `<span class="swatch" style="background:${color}" aria-hidden="true"></span>` : ''}${label}</label>`;
  }).join('');
}

function summary(plan, taste, address) {
  const preferencesText = [taste.flowers.join(', '), taste.palette, taste.style].filter(Boolean).join(' · ');
  const entries = [
    ['Plano', `${plan.name} · ${plan.interval.toLowerCase()}`],
    ['Preferências', preferencesText || 'À escolha da floricultura'],
    ['Entrega', [address.street, address.number, address.extra, `CEP ${address.cep}`].filter(Boolean).join(', ')],
    ['Valor ilustrativo', `${price(plan)} por entrega`]
  ];
  return `<dl class="summary">${entries.map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>`;
}

const seasonalFlowers = [
  { name: 'Rosas', tip: 'Retire as folhas que ficariam submersas e corte a ponta das hastes antes de colocá-las no vaso.' },
  { name: 'Dálias', tip: 'Mantenha o vaso longe do sol direto e troque a água diariamente.' },
  { name: 'Cosmos', tip: 'Use um vaso limpo e retire as flores murchas conforme aparecerem.' }
];

const partners = [
  { name: 'Ateliê Jardim de Dentro', studio: 'Vitória, ES', flowers: 'Rosas e dálias', origin: 'Holambra, SP' },
  { name: 'Floricultura Ramo Solto', studio: 'Vila Velha, ES', flowers: 'Cosmos, margaridas e ásteres', origin: 'Atibaia, SP' }
];

function partnerList(showOrigin = false) {
  return `<ul class="partners ${showOrigin ? 'origin-list' : ''}">${partners.map(partner => `<li>
    <h3>${partner.name}</h3>
    <span>Floricultura em ${partner.studio}</span>
    ${showOrigin ? `<dl><div><dt>Flores do exemplo</dt><dd>${partner.flowers}</dd></div><div><dt>Local de cultivo (exemplo)</dt><dd>${partner.origin}</dd></div></dl>` : ''}
  </li>`).join('')}</ul>`;
}

function preferenceFields() {
  return `<fieldset><legend>Flores favoritas</legend><div class="chips">${chips('flowers', ['Rosas','Lírios','Gérberas','Flores do campo'], preferences.flowers, true)}</div></fieldset>
    <fieldset><legend>Paleta de cores</legend><div class="chips">${chips('palette', [['Suave','#df9fae'],['Vibrante','#bc534b'],['Neutra','#efe3cb'],'Surpresa'], preferences.palette)}</div></fieldset>
    <fieldset><legend>Estilo do arranjo</legend><div class="chips">${chips('style', ['Romântico','Natural','Minimalista','Surpresa'], preferences.style)}</div></fieldset>`;
}

function careContent() {
  return seasonalFlowers.map(flower => `<details class="care"><summary>${flower.name}</summary><p>${flower.tip}</p></details>`).join('');
}

function subscriberHome() {
  const nextDate = new Date(subscription.nextDelivery);
  const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(nextDate);
  const { street, number, extra } = subscription.delivery;
  return `<section class="dashboard">
    <div class="dashboard-main">
      <h1 class="title">Minha assinatura</h1>
      <article class="next-delivery">
        <h2>${subscription.paused ? 'Assinatura pausada' : 'Próxima entrega'}</h2>
        <p class="delivery-date">${subscription.paused ? 'Entregas suspensas' : date}</p>
        <p>${subscription.plan.name} · ${subscription.plan.interval}</p>
        <p>${escapeHtml([street, number, extra].filter(Boolean).join(', '))}</p>
        <small>Entrega simulada</small>
      </article>
      <h3>Gerenciar assinatura</h3>
      <div class="manage-actions">
        <button type="button" class="button secondary" data-edit="taste">Editar preferências</button>
        <button type="button" class="button secondary" data-edit="delivery">Alterar endereço</button>
        <button type="button" class="button secondary" data-toggle-pause>${subscription.paused ? 'Retomar assinatura' : 'Pausar assinatura'}</button>
      </div>
    </div>
    <aside class="dashboard-side">
      <h3>Lembrete da próxima entrega</h3>
      <form data-reminder>
        <label class="field">Canal de preferência
          <select name="channel">${['Sem lembrete','WhatsApp','E-mail'].map(channel => `<option ${reminder === channel ? 'selected' : ''}>${channel}</option>`).join('')}</select>
        </label>
        <button type="submit" class="button secondary">Salvar preferência</button>
        <p class="fine" role="status">Preferência simulada. Nenhum aviso será enviado.</p>
      </form>
      <h3>Cuidado com as flores</h3>
      <p>Dicas para o seu arranjo durar mais.</p>
      <a class="text-link" href="#cuidados">Abrir guia de cuidados →</a>
    </aside>
  </section>`;
}

const views = {
  home: () => subscription ? subscriberHome() : `<section class="hero"><img src="arranjo.png" alt="Arranjo de rosas, dálias e flores claras em um vaso vinho"><div class="hero-copy"><h1>Flores em casa,<br><em>do seu jeito.</em></h1><p>Uma assinatura de arranjos personalizados, preparados por floriculturas parceiras e entregues na frequência que você escolher.</p>${action('Ver planos <span aria-hidden="true">→</span>', 'plans')}<p class="hero-price">A partir de R$ 79 por entrega · Valores ilustrativos</p></div></section>
    <section class="public-info content"><div>
    <h3>Como funciona</h3><ol class="how"><li><span aria-hidden="true">◷</span> Escolha a frequência das entregas</li><li><span aria-hidden="true">♡</span> Conte quais flores e cores você gosta</li><li><span aria-hidden="true">✿</span> Receba o arranjo da floricultura parceira</li></ol></div><div><h3>Floriculturas parceiras</h3><p class="lead">Exemplos de parceiras para a demonstração.</p>${partnerList() }<a class="text-link" href="#floriculturas">Ver procedência das flores →</a></div></section>`,
  plans: () => `<section class="content">${heading('Monte sua assinatura', 'Escolha a frequência e conte como você gosta dos seus arranjos.')}
    <form data-next="delivery"><fieldset><legend>Frequência de entrega</legend><div class="options">${plans.map((plan, index) => `<label class="option"><input type="radio" name="plan" value="${index}" ${index === selectedPlan ? 'checked' : ''}><span><strong>${plan.name}</strong><small>${plan.interval}</small></span><span class="price">${price(plan)}<small>por entrega</small></span></label>`).join('')}</div></fieldset>
    <section class="signup-preferences"><h2>Suas preferências</h2><p class="lead">A floricultura usa suas escolhas e as flores disponíveis na estação. Todas as preferências são opcionais.</p>${preferenceFields()}</section>
    ${submit('Continuar para entrega →')}<p class="fine">Valores ilustrativos para esta demonstração.</p></form></section>`,
  taste: () => `<section class="content">${heading('Qual é o seu estilo?', 'A floricultura parceira usa suas preferências e a disponibilidade da estação para montar cada arranjo.')}
    <form data-next="save-taste">${preferenceFields()}
    ${submit(editing ? 'Salvar preferências' : 'Continuar para entrega →')}<p class="fine">Todas as preferências são opcionais.</p></form></section>`,
  delivery: () => `<section class="content">${heading('Onde vão florescer?', 'Use um endereço fictício nesta demonstração.')}
    <form data-next="${editing ? 'save-address' : 'review'}">
    <label class="field">CEP<input name="cep" placeholder="00000-000" inputmode="numeric" pattern="[0-9]{5}-?[0-9]{3}" title="Digite oito números, com ou sem hífen" maxlength="9" value="${escapeHtml(delivery.cep)}" required></label>
    <label class="field">Rua<input name="street" placeholder="Rua das Flores" maxlength="100" value="${escapeHtml(delivery.street)}" required></label>
    <label class="field">Número<input name="number" placeholder="123" maxlength="15" value="${escapeHtml(delivery.number)}" required></label>
    <label class="field">Complemento (opcional)<input name="extra" placeholder="Apartamento ou bloco" maxlength="70" value="${escapeHtml(delivery.extra)}"></label>
    ${submit(editing ? 'Salvar endereço' : 'Revisar assinatura →')}</form></section>`,
  review: () => `<section class="content">${heading('Sua assinatura', 'Confira as escolhas para as suas próximas entregas.')}
    ${summary(plans[selectedPlan], preferences, delivery)}
    <p class="notice">Demonstração sem cobrança ou agendamento de entrega.</p>
    <form data-next="success">${submit('Confirmar assinatura simulada')}</form>
    ${action('Editar plano e preferências', 'plans', true)}</section>`,
  success: () => `<section class="content"><div class="success" aria-hidden="true">✿</div>${heading('Sua casa vai florescer!', 'Assinatura simulada com sucesso. Veja o plano e as preferências que você escolheu.')}
    ${action('Ir para o início', 'home')}${action('Ver minha assinatura', 'account', true)}</section>`,
  care: () => `<section class="care-guide"><div class="care-image"><img src="arranjo.png" alt="Vaso com rosas, dálias e cosmos"></div><div class="content">${heading('Cuide do seu arranjo', 'Dicas para as flores do arranjo de exemplo.')}${careContent()}</div></section>`,
  partners: () => `<section class="content">${heading('Floriculturas parceiras', 'Conheça quem prepara os arranjos e veja onde as flores são cultivadas.')}
    ${submit('Continuar para entrega →')}<p class="notice">Floriculturas e origens ilustrativas para este protótipo.</p>${partnerList(true)}</section>`,
  history: () => `<section class="content">${heading('Flores recebidas', 'Reveja os arranjos que já chegaram à sua casa.')}
    ${showExampleHistory
    ? `<p class="notice">Histórico de exemplo</p><ol class="delivery-history">${deliveryHistory.map((item, index) => `<li>
        ${index === 0 ? '<img src="arranjo.png" alt="Rosas e dálias em um arranjo vinho">' : ''}
        <div><p class="history-date">${item.date}</p><h3>${item.name}</h3><p>${item.flowers}</p></div>
      </li>`).join('')}</ol><button class="button secondary" type="button" data-history-example aria-pressed="true">Voltar ao meu histórico</button>`
    : `<div class="history-empty"><span aria-hidden="true">✿</span><h3>Nenhuma entrega ainda</h3><p>Seus arranjos aparecem aqui após a entrega.</p></div>
      <button class="button secondary" type="button" data-history-example aria-pressed="false">Ver histórico de exemplo</button>`}</section>`,
  account: () => `<section class="content">${subscription
    ? `${heading('Minha assinatura', 'Seu plano de demonstração.')}${summary(subscription.plan, subscription.preferences, subscription.delivery)}`
    : `${heading('Minha assinatura', 'Depois de simular uma assinatura, você poderá consultar seu plano e suas escolhas aqui.')}${action('Conhecer os planos', 'plans')}`}</section>`
};

function render(target, focus = true) {
  page = target;
  screen.innerHTML = views[page]();
  screen.scrollTop = 0;
  screen.dataset.page = page;
  if (steps.includes(page) || editing) {
    const previous = editing ? 'home' : steps[steps.indexOf(page) - 1] || 'home';
    screen.insertAdjacentHTML('afterbegin', `<div class="form-nav"><button type="button" class="text-link" data-go="${previous}">← Voltar</button></div>`);
  }
  const active = steps.includes(page) ? 'plans' : page === 'success' ? 'account' : page;
  const tabs = [['home', '⌂', 'Início']];
  if (!subscription) tabs.push(['plans', '✿', 'Planos']);
  if (subscription) tabs.push(['history', '◷', 'Histórico']);
  tabs.push(['partners', '', 'Floriculturas parceiras'], ['care', '✿', 'Cuidados'], ['account', '♡', subscription ? 'Meu plano' : 'Área da assinante']);
  nav.innerHTML = tabs.map(([key, icon, label]) =>
    `<button type="button" data-go="${key}" ${active === key ? 'aria-current="page"' : ''}>${label}</button>`).join('');
  if (focus) screen.focus({ preventScroll: true });
}

document.addEventListener('click', event => {
  const button = event.target.closest('[data-go]');
  if (button) {
    event.preventDefault();
    editing = false;
    navigate(button.dataset.go);
  }
  const edit = event.target.closest('[data-edit]');
  if (edit && subscription) {
    editing = true;
    Object.assign(preferences, subscription.preferences);
    preferences.flowers = [...subscription.preferences.flowers];
    Object.assign(delivery, subscription.delivery);
    navigate(edit.dataset.edit);
  }
  if (event.target.closest('[data-toggle-pause]') && subscription) {
    subscription.paused = !subscription.paused;
    if (!subscription.paused && new Date(subscription.nextDelivery) < new Date()) {
      subscription.nextDelivery = nextDeliveryDate();
    }
    saveSubscription();
    render('home');
    screen.querySelector('[data-toggle-pause]')?.focus();
  }
  if (event.target.closest('[data-history-example]')) {
    showExampleHistory = !showExampleHistory;
    render('history');
  }
});
function navigate(target) {
  const hash = target === 'care' ? '#cuidados' : target === 'partners' ? '#floriculturas' : '';
  if (location.hash !== hash) history.replaceState(null, '', hash || location.pathname + location.search);
  render(target);
}

function nextDeliveryDate() {
  const next = new Date();
  const interval = Number(subscription.plan.interval.match(/\d+/)[0]);
  next.setDate(next.getDate() + interval);
  next.setHours(12, 0, 0, 0);
  return next.toISOString();
}

window.addEventListener('hashchange', () => render(location.hash === '#cuidados' ? 'care' : location.hash === '#floriculturas' ? 'partners' : 'home'));

screen.addEventListener('input', event => {
  if (page === 'delivery') {
    const input = event.target;
    delivery[input.name] = input.value.trim();
    input.setCustomValidity(input.required && !delivery[input.name] ? 'Preencha este campo.' : '');
  }
});

screen.addEventListener('change', event => {
  const { name, value } = event.target;
  if (name === 'plan') selectedPlan = Number(value);
  if (name === 'palette' || name === 'style') preferences[name] = value;
  if (name === 'flowers') {
    preferences.flowers = Array.from(screen.querySelectorAll('[name="flowers"]:checked'), input => input.value);
  }
});

screen.addEventListener('submit', event => {
  event.preventDefault();
  if (event.target.hasAttribute('data-reminder')) {
    reminder = new FormData(event.target).get('channel');
    saveSubscription();
    event.target.querySelector('[role="status"]').textContent = 'Preferência salva nesta simulação.';
    return;
  }
  const next = event.target.dataset.next;
  if (next === 'save-taste' || next === 'save-address') {
    if (next === 'save-taste') subscription.preferences = { ...preferences, flowers: [...preferences.flowers] };
    else subscription.delivery = { ...delivery };
    saveSubscription();
    editing = false;
    render('home');
    return;
  }
  if (next === 'success') {
    subscription = {
      plan: plans[selectedPlan],
      preferences: { ...preferences, flowers: [...preferences.flowers] },
      delivery: { ...delivery },
      paused: false
    };
    subscription.nextDelivery = nextDeliveryDate();
    saveSubscription();
  }
  render(next);
});

render(location.hash === '#cuidados' ? 'care' : location.hash === '#floriculturas' ? 'partners' : 'home', false);

