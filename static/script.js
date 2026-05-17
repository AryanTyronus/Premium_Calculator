const state = {
  expression: '',
  displayValue: '0',
  hasResult: false,
  lastResult: null,
  scientificMode: false,
  historyVisible: false,
  currentTheme: localStorage.getItem('calc-theme') || 'dark',
  angleMode: localStorage.getItem('calc-angle') || 'deg',
  history: JSON.parse(localStorage.getItem('calc-history') || '[]'),
  memory: null,
  justEvaluated: false,
};

const themes = ['dark', 'midnight', 'emerald', 'ruby', 'amethyst', 'light'];
const themeLabels = {
  dark: 'Dark Void', midnight: 'Midnight Blue', emerald: 'Emerald',
  ruby: 'Ruby', amethyst: 'Amethyst', light: 'Light',
};
const themeEmoji = { dark: '🌑', midnight: '🌙', emerald: '🌿', ruby: '❤️', amethyst: '💜', light: '☀️' };

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const el = {};
const SCI_NICE = { sin: 'sin', cos: 'cos', tan: 'tan', log: 'log', ln: 'ln',
  'x²': 'x²', 'x³': 'x³', 'xⁿ': 'xⁿ', '√': '√', '∛': '∛',
  'π': 'π', 'e': 'e', 'x!': 'x!', '1/x': '1/x', '10ˣ': '10ˣ' };
const SCI_RAW = { sin: 'Math.sin(', cos: 'Math.cos(', tan: 'Math.tan(', log: 'Math.log10(', ln: 'Math.log(',
  'x²': '**2', 'x³': '**3', 'xⁿ': '**', '√': 'Math.sqrt(', '∛': 'Math.cbrt(',
  'π': 'Math.PI', 'e': 'Math.E', 'x!': '!', '1/x': '**(-1)', '10ˣ': '10**' };

cacheDOM();
init();

function cacheDOM() {
  el.expression = $('#expression');
  el.result = $('#result');
  el.buttons = $('#buttons');
  el.sciButtons = $('#sciButtons');
  el.history = $('#history');
  el.historyList = $('#historyList');
  el.themeBtn = $('#themeBtn');
  el.sciBtn = $('#sciBtn');
  el.historyBtn = $('#historyBtn');
  el.clearHistoryBtn = $('#clearHistoryBtn');
  el.modeIndicator = $('#modeIndicator');
  el.angleIndicator = $('#angleIndicator');
  el.toast = $('#toast');
}

function init() {
  applyTheme(state.currentTheme);
  renderButtons();
  renderSciButtons();
  renderHistory();
  updateDisplay();
  updateIndicators();
  bindEvents();
  bindKeyboard();
}

function renderButtons() {
  const layout = [
    { label: 'AC', action: 'clear', cls: 'btn-clear' },
    { label: '(', action: 'parenOpen', cls: 'btn-function' },
    { label: ')', action: 'parenClose', cls: 'btn-function' },
    { label: '÷', action: 'op_div', cls: 'btn-operator' },
    { label: '7', action: 'num_7', cls: 'btn-number' },
    { label: '8', action: 'num_8', cls: 'btn-number' },
    { label: '9', action: 'num_9', cls: 'btn-number' },
    { label: '×', action: 'op_mul', cls: 'btn-operator' },
    { label: '4', action: 'num_4', cls: 'btn-number' },
    { label: '5', action: 'num_5', cls: 'btn-number' },
    { label: '6', action: 'num_6', cls: 'btn-number' },
    { label: '−', action: 'op_sub', cls: 'btn-operator' },
    { label: '1', action: 'num_1', cls: 'btn-number' },
    { label: '2', action: 'num_2', cls: 'btn-number' },
    { label: '3', action: 'num_3', cls: 'btn-number' },
    { label: '+', action: 'op_add', cls: 'btn-operator' },
    { label: '±', action: 'negate', cls: 'btn-function' },
    { label: '0', action: 'num_0', cls: 'btn-number' },
    { label: '.', action: 'decimal', cls: 'btn-number' },
    { label: '=', action: 'equals', cls: 'btn-equals' },
  ];

  el.buttons.innerHTML = layout.map(b =>
    `<button class="btn ${b.cls}" data-action="${b.action}">${b.label}</button>`
  ).join('');

  el.buttons.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn');
    if (!btn) return;
    handleAction(btn.dataset.action, btn.textContent);
  });
}

function renderSciButtons() {
  const labels = ['sin', 'cos', 'tan', 'log', 'ln', 'x²', 'x³', 'xⁿ', '√', '∛', 'π', 'e', 'x!', '1/x', '10ˣ'];
  el.sciButtons.innerHTML = labels.map(l =>
    `<button class="sci-btn" data-sci="${l}">${l}</button>`
  ).join('');

  el.sciButtons.addEventListener('click', (e) => {
    const btn = e.target.closest('.sci-btn');
    if (!btn) return;
    handleSci(btn.dataset.sci);
  });
}

function handleAction(action, label) {
  switch (action) {
    case 'clear': clearAll(); break;
    case 'parenOpen': insertText('('); break;
    case 'parenClose': insertText(')'); break;
    case 'equals': evaluate(); break;
    case 'negate': negate(); break;
    case 'decimal': insertDecimal(); break;
    default:
      if (action.startsWith('num_')) insertNumber(action.split('_')[1]);
      else if (action.startsWith('op_')) insertOperator(label);
      break;
  }
}

function handleSci(sci) {
  if (sci === 'π' || sci === 'e') {
    insertConstant(sci);
  } else if (sci === 'x!' ) {
    insertFactorial();
  } else if (sci === '1/x') {
    insertReciprocal();
  } else if (sci === '10ˣ') {
    insertText('10**');
  } else if (sci === 'x²') {
    insertText('²');
  } else if (sci === 'x³') {
    insertText('³');
  } else if (sci === 'xⁿ') {
    insertText('**');
  } else if (sci === '√') {
    insertFunction('√(', 'Math.sqrt(');
  } else if (sci === '∛') {
    insertFunction('∛(', 'Math.cbrt(');
  } else if (['sin', 'cos', 'tan', 'log', 'ln'].includes(sci)) {
    insertFunction(`${sci}(`, `${sci}(`);
  }
}

function insertNumber(num) {
  if (state.hasResult && !state.justEvaluated) {
    state.expression = '';
    state.hasResult = false;
  }
  state.justEvaluated = false;
  state.expression += num;
  updateDisplay();
}

function insertOperator(op) {
  state.justEvaluated = false;
  if (state.hasResult) {
    state.expression = state.lastResult.toString();
    state.hasResult = false;
  }
  const last = state.expression.slice(-1);
  const opMap = { '+': '+', '−': '-', '×': '*', '÷': '/' };
  const raw = opMap[op] || op;
  if ('+-*/'.includes(last) || ['+', '-', '*', '/'].includes(last)) {
    state.expression = state.expression.slice(0, -1);
  }
  state.expression += raw;
  updateDisplay();
}

function insertText(text) {
  if (state.hasResult && !state.justEvaluated) {
    state.expression = '';
    state.hasResult = false;
  }
  state.justEvaluated = false;
  state.expression += text;
  updateDisplay();
}

function insertDecimal() {
  if (state.hasResult && !state.justEvaluated) {
    state.expression = '';
    state.hasResult = false;
  }
  state.justEvaluated = false;
  const parts = state.expression.split(/[+\-*/()]/);
  const current = parts[parts.length - 1];
  if (current.includes('.')) return;
  if (current === '') state.expression += '0.';
  else state.expression += '.';
  updateDisplay();
}

function insertConstant(name) {
  if (state.hasResult && !state.justEvaluated) {
    state.expression = '';
    state.hasResult = false;
  }
  state.justEvaluated = false;
  state.expression += name;
  updateDisplay();
}

function insertFunction(display, raw) {
  if (state.hasResult && !state.justEvaluated) {
    state.expression = '';
    state.hasResult = false;
  }
  state.justEvaluated = false;
  state.expression += display;
  updateDisplay();
}

function insertFactorial() {
  const match = state.expression.match(/(\d+)$/);
  if (match) {
    state.expression += '!';
  }
  updateDisplay();
}

function insertReciprocal() {
  state.expression += '⁻¹';
  updateDisplay();
}

function negate() {
  if (state.expression === '' || state.expression === '0') {
    state.expression = '-';
    updateDisplay();
    return;
  }
  const parts = state.expression.split(/([+\-*/])/);
  const last = parts[parts.length - 1];
  if (last.startsWith('-')) {
    parts[parts.length - 1] = last.slice(1);
  } else if (last !== '' && !isNaN(parseFloat(last))) {
    parts[parts.length - 1] = '-' + last;
  } else {
    state.expression += '(-';
  }
  state.expression = parts.join('');
  updateDisplay();
}

function clearAll() {
  state.expression = '';
  state.displayValue = '0';
  state.hasResult = false;
  state.lastResult = null;
  state.justEvaluated = false;
  updateDisplay();
}

function toDisplay(expr) {
  return expr
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .replace(/\⁻¹/g, '⁻¹')
    .replace(/Math\.sin/g, 'sin')
    .replace(/Math\.cos/g, 'cos')
    .replace(/Math\.tan/g, 'tan')
    .replace(/Math\.log10/g, 'log')
    .replace(/Math\.log/g, 'ln')
    .replace(/Math\.sqrt/g, '√')
    .replace(/Math\.cbrt/g, '∛')
    .replace(/Math\.PI/g, 'π')
    .replace(/Math\.E/g, 'e')
    .replace(/\*\*/g, '**');
}

function toJS(expr) {
  let js = expr;
  js = js.replace(/×/g, '*');
  js = js.replace(/÷/g, '/');
  js = js.replace(/π/g, `(${Math.PI})`);
  js = js.replace(/(?<![a-zA-Z])e(?![a-zA-Z(])/g, `(${Math.E})`);
  js = js.replace(/²/g, '**2');
  js = js.replace(/³/g, '**3');
  js = js.replace(/⁻¹/g, '**(-1)');

  const funcs = { sin: 'Math.sin', cos: 'Math.cos', tan: 'Math.tan', log: 'Math.log10', ln: 'Math.log', '√': 'Math.sqrt', '∛': 'Math.cbrt' };
  for (const [k, v] of Object.entries(funcs)) {
    const re = new RegExp(k + '\\(', 'g');
    js = js.replace(re, v + '(');
  }

  js = js.replace(/(\d+)!/g, (_, n) => `factorial(${n})`);

  js = js.replace(/\*\*/g, '**');

  const deg = state.angleMode === 'deg';
  if (deg) {
    js = js.replace(/Math\.sin\(/g, 'Math.sin(deg2rad(');
    js = js.replace(/Math\.cos\(/g, 'Math.cos(deg2rad(');
    js = js.replace(/Math\.tan\(/g, 'Math.tan(deg2rad(');
  }

  return js;
}

function evaluate() {
  if (!state.expression || state.expression.trim() === '') return;

  const raw = toJS(state.expression);

  try {
    const fn = new Function(
      'deg2rad', 'factorial',
      '"use strict"; return (' + raw + ')'
    );
    const deg2rad = (x) => x * Math.PI / 180;
    const factorial = (n) => {
      if (n < 0) throw new Error('Negative factorial');
      if (n === 0 || n === 1) return 1;
      let r = 1;
      for (let i = 2; i <= n; i++) r *= i;
      return r;
    };

    let result = fn(deg2rad, factorial);

    if (typeof result !== 'number' || !isFinite(result)) {
      throw new Error('Invalid result');
    }

    const displayResult = formatNumber(result);

    addHistory(state.expression, displayResult);
    state.expression = formatNumber(result);
    state.lastResult = result;
    state.hasResult = true;
    state.justEvaluated = true;
    updateDisplay(true);
    renderHistory();
  } catch (e) {
    el.result.textContent = 'Error';
    el.result.classList.add('result-error');
    el.expression.textContent = state.expression;
    setTimeout(() => {
      el.result.classList.remove('result-error');
      updateDisplay();
    }, 1200);
  }
}

function formatNumber(num) {
  if (Number.isInteger(num) && Math.abs(num) < 1e15) return num.toString();
  const s = num.toPrecision(12);
  const parsed = parseFloat(s);
  if (isNaN(parsed)) return num.toString();
  if (Math.abs(parsed) > 1e15 || (Math.abs(parsed) < 1e-10 && parsed !== 0)) {
    return num.toExponential(6);
  }
  return parsed.toString();
}

function updateDisplay(evaluated) {
  const expr = state.expression || '';
  const displayExpr = toDisplay(expr);
  el.expression.textContent = displayExpr;

  if (evaluated) {
    el.result.textContent = state.lastResult !== null ? formatNumber(state.lastResult) : '0';
    el.result.classList.remove('small');
  } else if (expr === '') {
    el.result.textContent = '0';
    el.result.classList.remove('small');
  } else {
    try {
      const js = toJS(expr);
      if (js && !js.endsWith('+') && !js.endsWith('-') && !js.endsWith('*') && !js.endsWith('/') &&
          !js.endsWith('(') && !js.endsWith('Math.') && expr.slice(-1) !== '(' &&
          !js.endsWith('**') && !js.endsWith('.')) {
        const fn = new Function(
          'deg2rad', 'factorial',
          '"use strict"; return (' + js + ')'
        );
        const deg2rad = (x) => x * Math.PI / 180;
        const factorial = (n) => { if (n < 0) return NaN; if (n <= 1) return 1; let r=1; for(let i=2;i<=n;i++)r*=i; return r; };
        const preview = fn(deg2rad, factorial);
        if (typeof preview === 'number' && isFinite(preview)) {
          el.result.textContent = formatNumber(preview);
          el.result.classList.remove('small');
          if (el.result.textContent.length > 12) el.result.classList.add('small');
          el.result.classList.remove('result-error');
          return;
        }
      }
    } catch (e) {}
    el.result.textContent = displayExpr || '0';
    el.result.classList.remove('small');
    if ((displayExpr || '').length > 12) el.result.classList.add('small');
  }
}

function addHistory(expr, result) {
  state.history.unshift({ expr, result, timestamp: Date.now() });
  if (state.history.length > 100) state.history = state.history.slice(0, 100);
  localStorage.setItem('calc-history', JSON.stringify(state.history));
}

function renderHistory() {
  if (!el.historyList) return;
  if (state.history.length === 0) {
    el.historyList.innerHTML = '<div class="history-empty">No calculations yet</div>';
    return;
  }
  el.historyList.innerHTML = state.history.map((item, i) =>
    `<div class="history-item" data-idx="${i}">
      <span class="h-expr">${toDisplay(item.expr)}</span>
      <span class="h-result">= ${item.result}</span>
    </div>`
  ).join('');

  el.historyList.addEventListener('click', (e) => {
    const item = e.target.closest('.history-item');
    if (!item) return;
    const idx = parseInt(item.dataset.idx);
    const h = state.history[idx];
    if (!h) return;
    state.expression = h.expr;
    state.displayValue = h.result;
    state.hasResult = true;
    state.lastResult = parseFloat(h.result);
    state.justEvaluated = false;
    updateDisplay();
    if (window.innerWidth < 900) {
      toggleHistory();
    }
  });
}

function clearHistory() {
  state.history = [];
  localStorage.setItem('calc-history', JSON.stringify(state.history));
  renderHistory();
  showToast('History cleared');
}

function applyTheme(theme) {
  document.body.className = '';
  document.body.classList.add(`theme-${theme}`);
  if (el.themeBtn) el.themeBtn.textContent = themeEmoji[theme] || '🎨';
}

function cycleTheme() {
  const idx = themes.indexOf(state.currentTheme);
  state.currentTheme = themes[(idx + 1) % themes.length];
  applyTheme(state.currentTheme);
  localStorage.setItem('calc-theme', state.currentTheme);
  showToast(themeLabels[state.currentTheme]);
}

function toggleScientific() {
  state.scientificMode = !state.scientificMode;
  el.sciButtons.classList.toggle('show', state.scientificMode);
  el.sciBtn.classList.toggle('active', state.scientificMode);
  el.modeIndicator.textContent = state.scientificMode ? 'Scientific' : 'Basic';
  updateDisplay();
}

function toggleHistory() {
  state.historyVisible = !state.historyVisible;
  el.history.classList.toggle('hidden', !state.historyVisible);
  el.historyBtn.classList.toggle('active', state.historyVisible);
}

function toggleAngleMode() {
  state.angleMode = state.angleMode === 'deg' ? 'rad' : 'deg';
  localStorage.setItem('calc-angle', state.angleMode);
  el.angleIndicator.textContent = state.angleMode.toUpperCase();
  showToast(`Angle mode: ${state.angleMode.toUpperCase()}`);
}

function updateIndicators() {
  el.modeIndicator.textContent = state.scientificMode ? 'Scientific' : 'Basic';
  el.angleIndicator.textContent = state.angleMode.toUpperCase();
}

function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.add('show');
  clearTimeout(el.toast._timer);
  el.toast._timer = setTimeout(() => el.toast.classList.remove('show'), 1600);
}

function bindEvents() {
  el.themeBtn.addEventListener('click', cycleTheme);
  el.sciBtn.addEventListener('click', toggleScientific);
  el.historyBtn.addEventListener('click', toggleHistory);
  el.clearHistoryBtn.addEventListener('click', clearHistory);
  el.angleIndicator.addEventListener('click', toggleAngleMode);
}

function bindKeyboard() {
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    const key = e.key;

    if (key >= '0' && key <= '9') {
      e.preventDefault();
      insertNumber(key);
      return;
    }

    switch (key) {
      case '+': e.preventDefault(); insertOperator('+'); break;
      case '-': e.preventDefault(); insertOperator('−'); break;
      case '*': e.preventDefault(); insertOperator('×'); break;
      case '/': e.preventDefault(); insertOperator('÷'); break;
      case '.': e.preventDefault(); insertDecimal(); break;
      case '(': e.preventDefault(); insertText('('); break;
      case ')': e.preventDefault(); insertText(')'); break;
      case 'Enter':
      case '=': e.preventDefault(); evaluate(); break;
      case 'Backspace': e.preventDefault(); backspace(); break;
      case 'Escape':
      case 'Delete': e.preventDefault(); clearAll(); break;
      case 's':
      case 'S': if (!e.shiftKey) { e.preventDefault(); toggleScientific(); } break;
      case 'h':
      case 'H': e.preventDefault(); toggleHistory(); break;
      case 't':
      case 'T': e.preventDefault(); cycleTheme(); break;
      case 'a':
      case 'A': e.preventDefault(); toggleAngleMode(); break;
    }
  });
}

function backspace() {
  if (state.justEvaluated) {
    clearAll();
    return;
  }
  state.expression = state.expression.slice(0, -1);
  updateDisplay();
}
