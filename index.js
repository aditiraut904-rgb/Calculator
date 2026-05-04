// ===== STATE =====
const state = {
  current:     '0',      // what's shown on display
  previous:    '',       // left operand
  operator:    null,     // pending operator
  freshInput:  false,    // true = next digit replaces current
  justEqualed: false,    // true = just pressed equals
};

// ===== DOM REFS =====
const displayEl    = document.getElementById('display');
const expressionEl = document.getElementById('expression');

// ===== RENDER =====
function render(pop = false) {
  // Clamp very long numbers
  let val = state.current;
  if (val.length > 12) {
    const num = parseFloat(val);
    val = num.toPrecision(8).replace(/\.?0+$/, '');
  }
  displayEl.textContent = val;

  // Pop animation
  if (pop) {
    displayEl.classList.remove('pop');
    void displayEl.offsetWidth; // reflow
    displayEl.classList.add('pop');
    setTimeout(() => displayEl.classList.remove('pop'), 150);
  }
}

function setExpression(text) {
  expressionEl.textContent = text;
}

// ===== OPERATOR HIGHLIGHT =====
function highlightOperator(op) {
  document.querySelectorAll('.btn-op').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.value === op);
  });
}

function clearOperatorHighlight() {
  document.querySelectorAll('.btn-op').forEach(btn => btn.classList.remove('active'));
}

// ===== ACTIONS =====

function inputDigit(digit) {
  clearOperatorHighlight();

  if (state.freshInput || state.current === '0') {
    // Replace display
    state.current    = digit;
    state.freshInput = false;
  } else {
    if (state.current.length >= 12) return; // max digits
    state.current += digit;
  }
  state.justEqualed = false;
  render();
}

function inputDot() {
  if (state.freshInput) {
    state.current    = '0.';
    state.freshInput = false;
    render();
    return;
  }
  if (state.current.includes('.')) return;
  state.current += '.';
  render();
}

function inputOperator(op) {
  const current = parseFloat(state.current);

  // Chain operations: evaluate pending first
  if (state.operator && !state.freshInput && !state.justEqualed) {
    const prev   = parseFloat(state.previous);
    const result = calculate(prev, current, state.operator);
    state.current = formatResult(result);
    render(true);
  }

  state.previous    = state.current;
  state.operator    = op;
  state.freshInput  = true;
  state.justEqualed = false;

  const opSymbol = { '+': '+', '-': '−', '*': '×', '/': '÷' }[op] || op;
  setExpression(`${state.previous} ${opSymbol}`);
  highlightOperator(op);
}

function equals() {
  if (!state.operator || state.freshInput) return;

  const a = parseFloat(state.previous);
  const b = parseFloat(state.current);
  const opSymbol = { '+': '+', '-': '−', '*': '×', '/': '÷' }[state.operator] || state.operator;

  setExpression(`${state.previous} ${opSymbol} ${state.current} =`);

  const result  = calculate(a, b, state.operator);
  state.current = formatResult(result);
  state.operator    = null;
  state.previous    = '';
  state.freshInput  = true;
  state.justEqualed = true;

  clearOperatorHighlight();
  render(true);
}

function clear() {
  state.current     = '0';
  state.previous    = '';
  state.operator    = null;
  state.freshInput  = false;
  state.justEqualed = false;
  setExpression('');
  clearOperatorHighlight();
  render();
}

function toggleSign() {
  if (state.current === '0') return;
  state.current = state.current.startsWith('-')
    ? state.current.slice(1)
    : '-' + state.current;
  render();
}

function percent() {
  const num = parseFloat(state.current);
  if (isNaN(num)) return;

  // If chaining with operator, express as fraction of the left operand
  if (state.operator && state.previous !== '') {
    const prev = parseFloat(state.previous);
    state.current = formatResult((prev * num) / 100);
  } else {
    state.current = formatResult(num / 100);
  }
  render();
}

// ===== MATH HELPER =====
function calculate(a, b, op) {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': return b === 0 ? 'Error' : a / b;
    default:  return b;
  }
}

function formatResult(val) {
  if (val === 'Error') return 'Error';
  // Avoid floating point weirdness
  const str = parseFloat(val.toPrecision(12)).toString();
  return str;
}

// ===== EVENT DELEGATION =====
document.querySelector('.buttons').addEventListener('click', e => {
  const btn = e.target.closest('.btn');
  if (!btn) return;

  const { action, value } = btn.dataset;

  switch (action) {
    case 'digit':    inputDigit(value);    break;
    case 'dot':      inputDot();           break;
    case 'operator': inputOperator(value); break;
    case 'equals':   equals();             break;
    case 'clear':    clear();              break;
    case 'sign':     toggleSign();         break;
    case 'percent':  percent();            break;
  }
});

// ===== KEYBOARD SUPPORT =====
document.addEventListener('keydown', e => {
  if (e.key >= '0' && e.key <= '9')        inputDigit(e.key);
  else if (e.key === '.')                   inputDot();
  else if (e.key === '+')                   inputOperator('+');
  else if (e.key === '-')                   inputOperator('-');
  else if (e.key === '*')                   inputOperator('*');
  else if (e.key === '/')                 { e.preventDefault(); inputOperator('/'); }
  else if (e.key === 'Enter' || e.key === '=') equals();
  else if (e.key === 'Backspace')           handleBackspace();
  else if (e.key === 'Escape')              clear();
  else if (e.key === '%')                   percent();
});

function handleBackspace() {
  if (state.freshInput || state.current === '0') return;
  state.current = state.current.length > 1
    ? state.current.slice(0, -1)
    : '0';
  render();
}

// ===== INIT =====
render();
