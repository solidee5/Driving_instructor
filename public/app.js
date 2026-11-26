const slotsEl = document.getElementById('slots');
const bookingForm = document.getElementById('booking-form');
const messageEl = document.getElementById('message');
let selectedSlot = null;

function showMessage(text, type = 'success') {
  messageEl.textContent = text;
  messageEl.className = 'message ' + type;
  setTimeout(() => { messageEl.className = 'message'; }, 4000);
}

async function loadSlots() {
  try {
    const res = await fetch('/api/slots');
    const slots = await res.json();
    if (slots.length === 0) {
      slotsEl.innerHTML = '<p>Свободных слотов пока нет. Загляните позже.</p>';
      return;
    }
    slotsEl.innerHTML = slots.map(s => `
      <div class="slot" data-id="${s.id}" data-date="${s.date}" data-time="${s.time}">
        📅 ${formatDate(s.date)}<br>🕐 ${s.time}
      </div>
    `).join('');
    document.querySelectorAll('.slot').forEach(el => {
      el.addEventListener('click', () => selectSlot(el));
    });
  } catch (e) {
    slotsEl.innerHTML = '<p>Ошибка загрузки</p>';
  }
}

function formatDate(d) {
  const [y, m, day] = d.split('-');
  return `${day}.${m}.${y}`;
}

function selectSlot(el) {
  selectedSlot = { id: el.dataset.id, date: el.dataset.date, time: el.dataset.time };
  document.getElementById('slotId').value = el.dataset.id;
  document.getElementById('selected-slot').textContent =
    `${formatDate(el.dataset.date)} в ${el.dataset.time}`;
  bookingForm.style.display = 'block';
  bookingForm.scrollIntoView({ behavior: 'smooth' });
}

function cancelBooking() {
  bookingForm.style.display = 'none';
  document.getElementById('bookForm').reset();
  selectedSlot = null;
}

document.getElementById('bookForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('name').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const slotId = document.getElementById('slotId').value;

  try {
    const res = await fetch('/api/book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slotId, name, phone })
    });
    const data = await res.json();
    if (res.ok) {
      showMessage('✅ Вы успешно записаны!', 'success');
      cancelBooking();
      loadSlots();
    } else {
      showMessage('❌ ' + (data.error || 'Ошибка'), 'error');
    }
  } catch (err) {
    showMessage('❌ Ошибка соединения', 'error');
  }
});

loadSlots();