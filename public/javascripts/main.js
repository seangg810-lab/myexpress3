const recordForm = document.getElementById('recordForm');
const searchForm = document.getElementById('searchForm');
const resetBtn = document.getElementById('resetBtn');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const recordsBody = document.getElementById('recordsBody');
const emptyState = document.getElementById('emptyState');
const formMessage = document.getElementById('formMessage');

function formatCurrency(value) {
	return new Intl.NumberFormat('zh-TW', {
		style: 'currency',
		currency: 'TWD',
		maximumFractionDigits: 2
	}).format(value);
}

function renderRecords(records) {
	recordsBody.innerHTML = '';

	if (!records.length) {
		emptyState.style.display = 'block';
		return;
	}

	emptyState.style.display = 'none';

	for (const record of records) {
		const row = document.createElement('tr');
		row.innerHTML = `
			<td>${record.record_date}</td>
			<td>${record.product_name}</td>
			<td class="price-cell">${formatCurrency(record.product_price)}</td>
		`;
		recordsBody.appendChild(row);
	}
}

async function loadRecords(query = {}) {
	const params = new URLSearchParams();

	for (const [key, value] of Object.entries(query)) {
		if (value) {
			params.set(key, value);
		}
	}

	const response = await fetch(`/api/records${params.toString() ? `?${params.toString()}` : ''}`);
	const payload = await response.json();
	renderRecords(payload.data || []);
}

recordForm.addEventListener('submit', async (event) => {
	event.preventDefault();
	formMessage.textContent = '資料新增中...';

	const formData = new FormData(recordForm);
	const body = Object.fromEntries(formData.entries());

	const response = await fetch('/api/records', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json'
		},
		body: JSON.stringify(body)
	});

	const payload = await response.json();

	if (!response.ok) {
		formMessage.textContent = payload.message || '新增失敗';
		return;
	}

	formMessage.textContent = payload.message || '新增成功';
	recordForm.reset();
	await loadRecords();
});

searchForm.addEventListener('submit', async (event) => {
	event.preventDefault();
	const formData = new FormData(searchForm);
	await loadRecords(Object.fromEntries(formData.entries()));
});

resetBtn.addEventListener('click', () => {
	recordForm.reset();
	formMessage.textContent = '';
});

clearSearchBtn.addEventListener('click', async () => {
	searchForm.reset();
	await loadRecords();
});

loadRecords().catch((error) => {
	formMessage.textContent = `載入資料失敗：${error.message}`;
});