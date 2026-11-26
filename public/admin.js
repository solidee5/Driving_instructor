const loginSection = document.getElementById('login-section');
const adminSection = document.getElementById('admin-section');
const messageEl = document.getElementById('message');

function showMessage(text, type = 'success') {
  messageEl.textContent = text;
  messageEl.className = 'message ' + type;
  setTimeout(() => { messageEl.className = 'message'; }, 4000);
}

function formatDate(d) {
  const [y, m, day] = d.split('-');
  return `${day}.${m}.${y}`;
}

async function checkAuth() {
  const res = await fetch('/api/admin/check');
  const data = await res.json();
  if (data.isAdmin) {
    loginSection.style.display = 'none';
    adminSection.style.display = 'block';
    loadSlots();
  }
}

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const password = document.getElementById('password').value;
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password })
  });
  if (res.ok) {
    loginSection.style.display = 'none';
    adminSection.style.display = 'block';
    loadSlots();
  } else {
    showMessage('❌ Неверный пароль', 'error');
  }
});

document.getElementById('logoutBtn').addEventListener('click', async () => {
  await fetch('/api/admin/logout', { method: 'POST' });
  location.reload();
});

document.getElementById('addSlotForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const date = document.getElementById('newDate').value;
  const time = document.getElementById('newTime').value;
  const res = await fetch('/api/admin/slots', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ date, time })
  });
  if (res.ok) {
    showMessage('✅ Слот добавлен', 'success');
    document.getElementById('addSlotForm').reset();
    loadSlots();
  } else {
    showMessage('❌ Ошибка', 'error');
  }
});

async function loadSlots() {
  const container = document.getElementById('admin-slots');
  const res = await fetch('/api/admin/slots');
  const slots = await res.json();
  if (slots.length === 0) {
    container.innerHTML = '<p>Слотов пока нет</p>';
    return;
  }
  container.innerHTML = slots.map(s => `
    <div class="slot-row">
      <div class="slot-info">
        <strong>${formatDate(s.date)} ${s.time}</strong>
        <span class="badge ${s.is_free ? 'free' : 'booked'}">
          ${s.is_free ? 'Свободно' : 'Занято'}
        </span>
        ${!s.is_free ? `<div class="student">👤 ${escapeHtml(s.student_name)} · 📞 ${escapeHtml(s.student_phone)}</div>` : ''}
      </div>
      <div style="display:flex; gap:8px;">
        ${!s.is_free ? `<button class="btn-secondary btn-small" onclick="cancelSlot(${s.id})">Отменить запись</button>` : ''}
        <button class="btn-danger" onclick="deleteSlot(${s.id})">Удалить</button>
      </div>
    </div>
  `).join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

async function cancelSlot(id) {
  if (!confirm('Отменить запись ученика? Слот станет свободным.')) return;
  const res = await fetch(`/api/admin/cancel/${id}`, { method: 'POST' });
  if (res.ok) {
    showMessage('✅ Запись отменена', 'success');
    loadSlots();
  }
}

async function deleteSlot(id) {
  if (!confirm('Удалить слот полностью?')) return;
  const res = await fetch(`/api/admin/slots/${id}`, { method: 'DELETE' });
  if (res.ok) {
    showMessage('✅ Слот удалён', 'success');
    loadSlots();
  }
}

checkAuth();