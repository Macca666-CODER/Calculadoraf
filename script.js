const state = { mode: 'compound' };

const titles = {
    compound: 'Interés compuesto',
    loan: 'Calculadora de préstamo',
    simple: 'Interés simple',
    budget: 'Presupuesto mensual'
};

const $ = (id) => document.getElementById(id);
const numberValue = (id) => Math.max(0, Number($(id).value) || 0);

function money(value) {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency', currency: 'COP', maximumFractionDigits: 0
    }).format(value);
}

function setText(id, value) { $(id).textContent = value; }

function calculateCompound() {
    const principal = numberValue('initial');
    const monthly = numberValue('monthly');
    const annualRate = numberValue('rate') / 100;
    const years = numberValue('years');
    const monthlyRate = annualRate / 12;
    const months = years * 12;
    let balance = principal;
    const values = [balance];

    for (let month = 1; month <= months; month++) {
        balance = balance * (1 + monthlyRate) + monthly;
        if (month % 12 === 0) values.push(balance);
    }

    setText('resultLabel', 'Capital proyectado');
    setText('mainResult', money(balance));
    setText('resultBadge', 'Proyección estimada');
    setText('metricOneLabel', 'Capital aportado');
    setText('metricOne', money(principal + monthly * months));
    setText('metricTwoLabel', 'Intereses generados');
    setText('metricTwo', money(balance - principal - monthly * months));
    setText('chartPeriod', `${years} AÑOS`);
    drawChart(values, 'compound');
}

function calculateLoan() {
    const principal = numberValue('loanAmount');
    const annualRate = numberValue('loanRate') / 100;
    const years = numberValue('loanYears');
    const months = years * 12;
    const monthlyRate = annualRate / 12;
    const payment = monthlyRate === 0
        ? principal / months
        : principal * monthlyRate * Math.pow(1 + monthlyRate, months) / (Math.pow(1 + monthlyRate, months) - 1);
    const total = payment * months;

    let balance = principal;
    const values = [balance];
    for (let month = 1; month <= months; month++) {
        const interest = balance * monthlyRate;
        balance = Math.max(0, balance - (payment - interest));
        if (month % 12 === 0) values.push(balance);
    }

    setText('resultLabel', 'Cuota mensual');
    setText('mainResult', money(payment));
    setText('resultBadge', 'Sistema fijo');
    setText('metricOneLabel', 'Monto financiado');
    setText('metricOne', money(principal));
    setText('metricTwoLabel', 'Intereses totales');
    setText('metricTwo', money(total - principal));
    setText('chartPeriod', `${years} AÑOS`);
    drawChart(values, 'loan');
}

function calculateSimple() {
    const principal = numberValue('simplePrincipal');
    const rate = numberValue('simpleRate') / 100;
    const years = numberValue('simpleYears');
    const interest = principal * rate * years;
    const total = principal + interest;
    const values = [principal];
    for (let year = 1; year <= years; year++) values.push(principal * (1 + rate * year));

    setText('resultLabel', 'Monto final');
    setText('mainResult', money(total));
    setText('resultBadge', 'Interés simple');
    setText('metricOneLabel', 'Capital inicial');
    setText('metricOne', money(principal));
    setText('metricTwoLabel', 'Intereses');
    setText('metricTwo', money(interest));
    setText('chartPeriod', `${years} AÑOS`);
    drawChart(values, 'compound');
}

function calculateBudget() {
    const income = numberValue('income');
    const fixed = numberValue('fixedExpenses');
    const variable = numberValue('variableExpenses');
    const remaining = income - fixed - variable;
    const annual = remaining * 12;
    const percentages = [fixed, variable, Math.max(0, remaining)];

    setText('resultLabel', 'Saldo disponible');
    setText('mainResult', money(remaining));
    setText('resultBadge', remaining >= 0 ? 'Superávit' : 'Déficit');
    setText('metricOneLabel', 'Ahorro anual');
    setText('metricOne', money(annual));
    setText('metricTwoLabel', 'Gastos totales');
    setText('metricTwo', money(fixed + variable));
    setText('chartPeriod', 'MENSUAL');
    drawBudgetChart(percentages);
}

function calculate() {
    if (state.mode === 'compound') calculateCompound();
    if (state.mode === 'loan') calculateLoan();
    if (state.mode === 'simple') calculateSimple();
    if (state.mode === 'budget') calculateBudget();
}

function drawChart(values, type) {
    const canvas = $('growthChart');
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const pad = { left: 8, right: 8, top: 16, bottom: 20 };
    const width = rect.width - pad.left - pad.right;
    const height = rect.height - pad.top - pad.bottom;
    const max = Math.max(...values, 1);
    const min = type === 'loan' ? 0 : Math.min(...values);

    ctx.strokeStyle = 'rgba(153,171,194,.10)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
        const y = pad.top + (height / 4) * i;
        ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + width, y); ctx.stroke();
    }

    const points = values.map((value, i) => ({
        x: pad.left + (i / Math.max(values.length - 1, 1)) * width,
        y: pad.top + height - ((value - min) / Math.max(max - min, 1)) * height
    }));

    const gradient = ctx.createLinearGradient(0, pad.top, 0, pad.top + height);
    gradient.addColorStop(0, 'rgba(93,224,163,.28)');
    gradient.addColorStop(1, 'rgba(93,224,163,0)');
    ctx.beginPath(); ctx.moveTo(points[0].x, pad.top + height);
    points.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(points[points.length - 1].x, pad.top + height); ctx.closePath();
    ctx.fillStyle = gradient; ctx.fill();

    ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.strokeStyle = '#5de0a3'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();

    const last = points[points.length - 1];
    ctx.beginPath(); ctx.arc(last.x, last.y, 4, 0, Math.PI * 2); ctx.fillStyle = '#eafef4'; ctx.fill();
}

function drawBudgetChart(values) {
    const canvas = $('growthChart');
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const total = values.reduce((sum, value) => sum + value, 0);
    if (!total) return;
    const cx = rect.width / 2, cy = rect.height / 2, outer = Math.min(cx, cy) - 18;
    const colors = ['#f6ad55', '#5f82ad', '#5de0a3'];
    let angle = -Math.PI / 2;
    values.forEach((value, i) => {
        const next = angle + (value / total) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, outer, angle, next); ctx.closePath();
        ctx.fillStyle = colors[i]; ctx.fill(); angle = next;
    });
    ctx.beginPath(); ctx.arc(cx, cy, outer * .58, 0, Math.PI * 2); ctx.fillStyle = '#101a2b'; ctx.fill();
}

const defaults = {
    compound: () => { $('initial').value = 10000000; $('monthly').value = 500000; $('rate').value = 12; $('years').value = 10; },
    loan: () => { $('loanAmount').value = 50000000; $('loanRate').value = 18; $('loanYears').value = 5; },
    simple: () => { $('simplePrincipal').value = 5000000; $('simpleRate').value = 8; $('simpleYears').value = 3; },
    budget: () => { $('income').value = 5000000; $('fixedExpenses').value = 2200000; $('variableExpenses').value = 900000; }
};

document.querySelectorAll('.nav-item').forEach((button) => {
    button.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach((item) => item.classList.remove('active'));
        document.querySelectorAll('.fields').forEach((field) => field.classList.remove('active'));
        button.classList.add('active');
        state.mode = button.dataset.mode;
        setText('calculatorTitle', titles[state.mode]);
        $(`${state.mode}Fields`).classList.add('active');
        calculate();
    });
});

$('calculatorForm').addEventListener('submit', (event) => { event.preventDefault(); calculate(); });
$('resetButton').addEventListener('click', () => { defaults[state.mode](); calculate(); });
window.addEventListener('resize', () => calculate());

calculate();
