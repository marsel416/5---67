// ===== Данные =====
let users = JSON.parse(localStorage.getItem('5b_users') || '{}');
let currentUser = null;
let nextPhone = 689367;
let activeCardIndex = 0;

Object.values(users).forEach(u => {
  if (u.phone) {
    const n = parseInt(u.phone.replace('+', ''));
    if (n >= nextPhone) nextPhone = n + 1;
  }
});

function save() {
  localStorage.setItem('5b_users', JSON.stringify(users));
}

// ===== Вход =====
function doLogin() {
  const last = document.getElementById('login-last').value.trim().toLowerCase();
  const first = document.getElementById('login-first').value.trim();
  const code = document.getElementById('login-code').value.trim();
  const err = document.getElementById('login-error');
  err.classList.add('hidden');

  if (last === 'admin' && code === '9876543210') {
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('admin-panel').classList.remove('hidden');
    renderAdmin();
    return;
  }

  if (!last || !first || !code) {
    err.textContent = 'Заполните все поля';
    err.classList.remove('hidden');
    return;
  }

  let found = null;
  for (let id in users) {
    const u = users[id];
    if (u.lastName.toLowerCase() === last &&
        u.firstName.toLowerCase() === first.toLowerCase() &&
        u.code === code) {
      found = { id, ...u };
      break;
    }
  }

  if (found) {
    currentUser = found;
    // Гарантируем наличие массива карт
    if (!currentUser.cards) {
      currentUser.cards = [{
        id: 'main',
        type: 'debit',
        name: (currentUser.firstName + ' ' + currentUser.lastName).toUpperCase(),
        number: currentUser.phone,
        balance: currentUser.balance || 0
      }];
      users[currentUser.id].cards = currentUser.cards;
      save();
    }
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    showScreen('home');
  } else {
    err.textContent = 'Неверные данные';
    err.classList.remove('hidden');
  }
}

// ===== Экраны =====
function showScreen(name) {
  ['home', 'transfer', 'history', 'credit', 'profile'].forEach(s => {
    const el = document.getElementById(s + '-screen');
    if (el) el.classList.add('hidden');
  });
  document.getElementById(name + '-screen').classList.remove('hidden');

  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const map = { home: 0, transfer: 1, history: 2, credit: 3 };
  if (map[name] !== undefined) {
    document.querySelectorAll('.nav-btn')[map[name]].classList.add('active');
  }

  if (name === 'home') renderHome();
  if (name === 'transfer') renderTransferSelect();
  if (name === 'history') renderHistory();
  if (name === 'credit') renderCredit();
  if (name === 'profile') renderProfile();
}

function renderHome() {
  document.getElementById('home-name').textContent = currentUser.firstName + ' ' + currentUser.lastName;

  // Рисуем карты
  const wrapper = document.getElementById('cards-wrapper');
  let html = '';

  (currentUser.cards || []).forEach((card, i) => {
    html += `
      <div class="bank-card" onclick="setActiveCard(${i})">
        <div class="card-top">
          <span>5Б-Банк</span>
          <span>${card.type === 'credit' ? 'CREDIT' : 'DEBIT'}</span>
        </div>
        <div class="card-number">${formatCardNumber(card.number)}</div>
        <div class="card-bottom">
          <div class="card-name">${card.name}</div>
          <div class="card-balance">${(card.balance || 0).toLocaleString('ru')} ₽</div>
        </div>
      </div>
    `;
  });

  // Карта "Добавить"
  html += `
    <div class="add-card" onclick="openNewAccountModal()">
      <div class="plus">+</div>
      <div>Новый счёт</div>
    </div>
  `;

  wrapper.innerHTML = html;

  // Баланс под картами
  const active = (currentUser.cards || [])[activeCardIndex] || currentUser.cards[0];
  document.getElementById('home-balance').textContent = (active?.balance || 0).toLocaleString('ru') + ' ₽';

  // История
  const hist = (currentUser.history || []).slice().reverse().slice(0, 5);
  const box = document.getElementById('home-history');
  if (!hist.length) {
    box.innerHTML = '<p style="text-align:center;color:#64748b;padding:16px">Нет операций</p>';
  } else {
    box.innerHTML = hist.map(h => `
      <div class="list-item">
        <div>
          <div class="name">${h.comment}</div>
          <div class="sub">${h.date}</div>
        </div>
        <div class="\( {h.amount > 0 ? 'plus' : 'minus'}"> \){h.amount > 0 ? '+' : ''}${h.amount} ₽</div>
      </div>
    `).join('');
  }
}

function formatCardNumber(phone) {
  if (!phone) return '•••• ••••';
  return phone.replace('+', '') .replace(/(\d{3})(\d{3})(\d+)/, '$1 $2 $3');
}

function setActiveCard(i) {
  activeCardIndex = i;
  renderHome();
}

function openNewAccountModal() {
  document.getElementById('new-account-modal').classList.remove('hidden');
  document.getElementById('new-card-name').value = (currentUser.firstName + ' ' + currentUser.lastName).toUpperCase();
}

function closeNewAccountModal() {
  document.getElementById('new-account-modal').classList.add('hidden');
}

function createNewAccount() {
  const type = document.getElementById('new-card-type').value;
  const name = document.getElementById('new-card-name').value.trim() || (currentUser.firstName + ' ' + currentUser.lastName).toUpperCase();
  const comment = document.getElementById('new-card-comment').value.trim();

  const newCard = {
    id: 'c' + Date.now(),
    type: type,
    name: name,
    number: currentUser.phone,
    balance: 0,
    comment: comment
  };

  currentUser.cards = currentUser.cards || [];
  currentUser.cards.push(newCard);
  users[currentUser.id].cards = currentUser.cards;
  save();

  closeNewAccountModal();
  activeCardIndex = currentUser.cards.length - 1;
  renderHome();
  alert('Новый счёт и карта оформлены!');
}

// ===== Переводы =====
function renderTransferSelect() {
  const sel = document.getElementById('transfer-to');
  sel.innerHTML = '<option value="">Выберите получателя</option>';
  for (let id in users) {
    if (id === currentUser.id) continue;
    const u = users[id];
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = `${u.firstName} \( {u.lastName} ( \){u.phone})`;
    sel.appendChild(opt);
  }
}

function doTransfer() {
  const toId = document.getElementById('transfer-to').value;
  const amount = parseInt(document.getElementById('transfer-amount').value);
  const comment = document.getElementById('transfer-comment').value.trim() || 'Перевод';

  if (!toId || !amount || amount <= 0) return alert('Выберите получателя и сумму');
  if ((currentUser.balance || 0) < amount) return alert('Недостаточно средств');

  users[currentUser.id].balance -= amount;
  users[currentUser.id].history = users[currentUser.id].history || [];
  users[currentUser.id].history.push({
    amount: -amount,
    comment: 'Перевод → ' + users[toId].firstName,
    date: new Date().toLocaleString('ru-RU')
  });

  // Обновляем баланс на активной карте
  if (currentUser.cards && currentUser.cards[activeCardIndex]) {
    currentUser.cards[activeCardIndex].balance = users[currentUser.id].balance;
  }

  users[toId].balance = (users[toId].balance || 0) + amount;
  users[toId].history = users[toId].history || [];
  users[toId].history.push({
    amount: amount,
    comment: 'Перевод от ' + currentUser.firstName,
    date: new Date().toLocaleString('ru-RU')
  });

  currentUser = { id: currentUser.id, ...users[currentUser.id] };
  save();
  alert('Перевод выполнен');
  document.getElementById('transfer-amount').value = '';
  document.getElementById('transfer-comment').value = '';
  showScreen('home');
}

function renderHistory() {
  const hist = (currentUser.history || []).slice().reverse();
  const box = document.getElementById('full-history');
  if (!hist.length) {
    box.innerHTML = '<p style="text-align:center;color:#64748b;padding:30px">История пуста</p>';
    return;
  }
  box.innerHTML = hist.map(h => `
    <div class="list-item">
      <div>
        <div class="name">${h.comment}</div>
        <div class="sub">${h.date}</div>
      </div>
      <div class="\( {h.amount > 0 ? 'plus' : 'minus'}"> \){h.amount > 0 ? '+' : ''}${h.amount} ₽</div>
    </div>
  `).join('');
}

// ===== Кредиты =====
function renderCredit() {
  const status = document.getElementById('credit-status');
  const form = document.getElementById('credit-form');
  const credits = JSON.parse(localStorage.getItem('5b_credits') || '[]');
  const my = credits.filter(c => c.userId === currentUser.id);
  const pending = my.find(c => c.status === 'pending');
  const active = my.find(c => c.status === 'approved');

  if (pending) {
    form.classList.add('hidden');
    status.innerHTML = `<div class="list-item"><div><div class="name">Заявка на рассмотрении</div><div class="sub">${pending.amount} ₽ • ${pending.days} дн.</div></div></div>`;
  } else if (active) {
    form.classList.add('hidden');
    status.innerHTML = `<div class="list-item"><div><div class="name">Активный кредит: ${active.amount} ₽</div><div class="sub">Срок: ${active.days} дней</div></div></div>`;
  } else {
    form.classList.remove('hidden');
    status.innerHTML = '';
  }
}

function submitCredit() {
  const amount = parseInt(document.getElementById('credit-amount').value);
  const days = parseInt(document.getElementById('credit-days').value) || 14;
  const purpose = document.getElementById('credit-purpose').value.trim();
  if (!amount || !purpose) return alert('Заполните поля');

  const credits = JSON.parse(localStorage.getItem('5b_credits') || '[]');
  credits.push({
    id: 'cr' + Date.now(),
    userId: currentUser.id,
    userName: currentUser.firstName + ' ' + currentUser.lastName,
    amount, days, purpose,
    status: 'pending',
    created: Date.now()
  });
  localStorage.setItem('5b_credits', JSON.stringify(credits));
  alert('Заявка отправлена');
  document.getElementById('credit-amount').value = '';
  document.getElementById('credit-purpose').value = '';
  renderCredit();
}

// ===== Профиль =====
function renderProfile() {
  document.getElementById('profile-name').textContent = currentUser.firstName + ' ' + currentUser.lastName;
  document.getElementById('profile-phone').textContent = currentUser.phone || '';
  document.getElementById('edit-last').value = currentUser.lastName;
  document.getElementById('edit-first').value = currentUser.firstName;
  document.getElementById('edit-code').value = '';
}

function saveProfile() {
  const last = document.getElementById('edit-last').value.trim();
  const first = document.getElementById('edit-first').value.trim();
  const code = document.getElementById('edit-code').value.trim();

  if (!last || !first) return alert('Имя и фамилия обязательны');

  users[currentUser.id].lastName = last;
  users[currentUser.id].firstName = first;
  if (code) users[currentUser.id].code = code;

  currentUser = { id: currentUser.id, ...users[currentUser.id] };
  save();
  alert('Данные сохранены');
  renderProfile();
}

// ===== Админ =====
function addUser() {
  const last = document.getElementById('new-last').value.trim();
  const first = document.getElementById('new-first').value.trim();
  const code = document.getElementById('new-code').value.trim();
  if (!last || !first || !code) return alert('Заполните все поля');

  const id = 'u' + Date.now();
  const phone = '+' + nextPhone;
  nextPhone++;

  users[id] = {
    firstName: first,
    lastName: last,
    code: code,
    phone: phone,
    balance: 0,
    history: [],
    cards: [{
      id: 'main',
      type: 'debit',
      name: (first + ' ' + last).toUpperCase(),
      number: phone,
      balance: 0
    }]
  };

  save();
  document.getElementById('new-last').value = '';
  document.getElementById('new-first').value = '';
  document.getElementById('new-code').value = '';
  alert('Счёт создан!\nНомер: ' + phone);
  renderAdmin();
}

function renderAdmin() {
  // Пользователи
  const box = document.getElementById('admin-users');
  const list = Object.entries(users);
  box.innerHTML = list.length ? list.map(([id, u]) => `
    <div class="list-item">
      <div>
        <div class="name">${u.firstName} ${u.lastName}</div>
        <div class="sub">${u.phone} • код: ${u.code}</div>
      </div>
      <div style="font-weight:600">${u.balance || 0} ₽</div>
    </div>
  `).join('') : '<p style="color:#64748b">Нет пользователей</p>';

  // Кредиты
  const credits = JSON.parse(localStorage.getItem('5b_credits') || '[]');
  const pending = credits.filter(c => c.status === 'pending');
  const cbox = document.getElementById('admin-credits');
  if (!pending.length) {
    cbox.innerHTML = '<p style="color:#64748b">Нет заявок</p>';
  } else {
    cbox.innerHTML = pending.map(c => `
      <div class="list-item" style="flex-direction:column; align-items:flex-start">
        <div class="name">${c.userName}</div>
        <div class="sub">${c.amount} ₽ • ${c.days} дн. • ${c.purpose}</div>
        <div style="display:flex; gap:8px; width:100%; margin-top:10px">
          <button class="btn btn-success" style="flex:1" onclick="approveCredit('${c.id}')">Одобрить</button>
          <button class="btn btn-outline" style="flex:1" onclick="rejectCredit('${c.id}')">Отклонить</button>
        </div>
      </div>
    `).join('');
  }
}

function approveCredit(id) {
  let credits = JSON.parse(localStorage.getItem('5b_credits') || '[]');
  const credit = credits.find(c => c.id === id);
  if (!credit) return;

  credit.status = 'approved';
  localStorage.setItem('5b_credits', JSON.stringify(credits));

  // Начисляем деньги
  if (users[credit.userId]) {
    users[credit.userId].balance = (users[credit.userId].balance || 0) + credit.amount;
    users[credit.userId].history = users[credit.userId].history || [];
    users[credit.userId].history.push({
      amount: credit.amount,
      comment: 'Кредит одобрен',
      date: new Date().toLocaleString('ru-RU')
    });
    if (users[credit.userId].cards && users[credit.userId].cards[0]) {
      users[credit.userId].cards[0].balance = users[credit.userId].balance;
    }
    save();
  }
  alert('Кредит одобрен');
  renderAdmin();
}

function rejectCredit(id) {
  let credits = JSON.parse(localStorage.getItem('5b_credits') || '[]');
  credits = credits.map(c => c.id === id ? { ...c, status: 'rejected' } : c);
  localStorage.setItem('5b_credits', JSON.stringify(credits));
  alert('Отклонено');
  renderAdmin();
}

function logout() {
  currentUser = null;
  document.getElementById('app').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
}

function logoutAdmin() {
  document.getElementById('admin-panel').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
}

// Enter
document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('login-code');
  if (input) input.addEventListener('keypress', e => { if (e.key === 'Enter') doLogin(); });
});
