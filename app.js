// ===== Данные =====
let users = JSON.parse(localStorage.getItem('5b_users') || '{}');
let currentUser = null;
let nextPhone = 689367;

// Находим следующий свободный номер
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

  // Админ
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
  ['home', 'transfer', 'history', 'profile'].forEach(s => {
    document.getElementById(s + '-screen').classList.add('hidden');
  });
  document.getElementById(name + '-screen').classList.remove('hidden');

  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const idx = { home: 0, transfer: 1, history: 2, profile: 3 }[name];
  if (idx !== undefined) document.querySelectorAll('.nav-btn')[idx].classList.add('active');

  if (name === 'home') renderHome();
  if (name === 'transfer') renderTransferSelect();
  if (name === 'history') renderHistory();
  if (name === 'profile') renderProfile();
}

function renderHome() {
  document.getElementById('home-name').textContent = currentUser.firstName + ' ' + currentUser.lastName;
  document.getElementById('home-balance').textContent = (currentUser.balance || 0).toLocaleString('ru') + ' ₽';
  document.getElementById('home-phone').textContent = currentUser.phone || '';

  const hist = (currentUser.history || []).slice().reverse().slice(0, 5);
  const box = document.getElementById('home-history');
  if (!hist.length) {
    box.innerHTML = '<p style="text-align:center;color:#64748b;padding:16px">Нет операций</p>';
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

  if (!toId || !amount || amount <= 0) {
    alert('Выберите получателя и введите сумму');
    return;
  }
  if ((currentUser.balance || 0) < amount) {
    alert('Недостаточно средств');
    return;
  }

  // Списание
  users[currentUser.id].balance -= amount;
  users[currentUser.id].history = users[currentUser.id].history || [];
  users[currentUser.id].history.push({
    amount: -amount,
    comment: 'Перевод → ' + users[toId].firstName,
    date: new Date().toLocaleString('ru-RU')
  });

  // Зачисление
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

function renderProfile() {
  document.getElementById('profile-name').textContent = currentUser.firstName + ' ' + currentUser.lastName;
  document.getElementById('profile-phone').textContent = currentUser.phone || '';
}

// ===== Админ =====
function addUser() {
  const last = document.getElementById('new-last').value.trim();
  const first = document.getElementById('new-first').value.trim();
  const code = document.getElementById('new-code').value.trim();

  if (!last || !first || !code) {
    alert('Заполните все поля');
    return;
  }

  const id = 'u' + Date.now();
  const phone = '+' + nextPhone;
  nextPhone++;

  users[id] = {
    firstName: first,
    lastName: last,
    code: code,
    phone: phone,
    balance: 0,
    history: []
  };

  save();
  
  document.getElementById('new-last').value = '';
  document.getElementById('new-first').value = '';
  document.getElementById('new-code').value = '';
  
  alert('Счёт успешно создан!\nНомер: ' + phone);
  renderAdmin();
}

function renderAdmin() {
  const box = document.getElementById('admin-users');
  const list = Object.entries(users);
  
  if (!list.length) {
    box.innerHTML = '<p style="color:#64748b">Пока нет пользователей</p>';
    return;
  }
  
  box.innerHTML = list.map(([id, u]) => `
    <div class="list-item">
      <div>
        <div class="name">${u.firstName} ${u.lastName}</div>
        <div class="sub">${u.phone} • код: ${u.code}</div>
      </div>
      <div style="font-weight:600">${u.balance || 0} ₽</div>
    </div>
  `).join('');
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

// Enter для входа
document.addEventListener('DOMContentLoaded', () => {
  const codeInput = document.getElementById('login-code');
  if (codeInput) {
    codeInput.addEventListener('keypress', e => {
      if (e.key === 'Enter') doLogin();
    });
  }
});
