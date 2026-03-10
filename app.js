const form = document.getElementById('signupForm');
const summary = document.getElementById('error-summary');
const companySection = document.getElementById('companyFields');

const fields = {
  name:          document.getElementById('name'),
  email:         document.getElementById('email'),
  password:      document.getElementById('password'),
  phone:         document.getElementById('phone'),
  companyToggle: document.getElementById('companyToggle'),
  company:       document.getElementById('company'),
  hp:            document.getElementById('hp')
};

const errorEls = {
  name:     document.getElementById('nameError'),
  email:    document.getElementById('emailError'),
  password: document.getElementById('passwordError'),
  phone:    document.getElementById('phoneError'),
  company:  document.getElementById('companyError')
};

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

function setInvalid(el, msgEl) {
  const invalid = !el.checkValidity();
  el.setAttribute('aria-invalid', String(invalid));
  msgEl.textContent = invalid ? el.validationMessage : '';
  return !invalid;
}

function validateName() {
  const el = fields.name;
  el.setCustomValidity('');
  if (el.validity.valueMissing)          el.setCustomValidity('Name is required.');
  else if (el.value.trim().length < 2)   el.setCustomValidity('Name must be at least 2 characters.');
  return setInvalid(el, errorEls.name);
}

function validateEmail() {
  const el = fields.email;
  el.setCustomValidity('');
  if (el.validity.valueMissing)   el.setCustomValidity('Email is required.');
  else if (el.validity.typeMismatch) el.setCustomValidity('Please enter a valid email address.');
  return setInvalid(el, errorEls.email);
}

function validatePassword() {
  const el = fields.password;
  el.setCustomValidity('');
  if (el.validity.valueMissing)      el.setCustomValidity('Password is required.');
  else if (el.validity.tooShort)     el.setCustomValidity('Password must be at least 8 characters.');
  return setInvalid(el, errorEls.password);
}

function validatePhone() {
  const el = fields.phone;
  el.setCustomValidity('');
  if (el.value && el.validity.patternMismatch)
    el.setCustomValidity('Enter a valid phone number (7–15 digits).');
  return setInvalid(el, errorEls.phone);
}

function validateCompany() {
  if (companySection.hidden) return true;
  const el = fields.company;
  el.setCustomValidity('');
  if (el.validity.valueMissing) el.setCustomValidity('Company name is required.');
  return setInvalid(el, errorEls.company);
}

function buildSummary() {
  const problems = [];
  if (!validateName())     problems.push('Name: '     + fields.name.validationMessage);
  if (!validateEmail())    problems.push('Email: '    + fields.email.validationMessage);
  if (!validatePassword()) problems.push('Password: ' + fields.password.validationMessage);
  if (!validatePhone())    problems.push('Phone: '    + fields.phone.validationMessage);
  if (!validateCompany())  problems.push('Company: '  + fields.company.validationMessage);

  if (problems.length) {
    summary.classList.remove('visually-hidden');
    summary.innerHTML = 'Please fix the following:<br>' + problems.join('<br>');
  } else {
    summary.classList.add('visually-hidden');
    summary.innerHTML = '';
  }

  return problems.length === 0;
}

// ---------------------------------------------------------------------------
// Company toggle
// ---------------------------------------------------------------------------

fields.companyToggle.addEventListener('change', () => {
  companySection.hidden = !fields.companyToggle.checked;
  if (!companySection.hidden) {
    fields.company.setAttribute('required', '');
  } else {
    fields.company.removeAttribute('required');
    errorEls.company.textContent = '';
    fields.company.setAttribute('aria-invalid', 'false');
  }
  buildSummary();
});

// ---------------------------------------------------------------------------
// Phone normalisation (Finnish +358 default)
// ---------------------------------------------------------------------------

fields.phone.addEventListener('blur', () => {
  const digits = fields.phone.value.replace(/[^0-9+]/g, '');
  if (!digits) return;
  if (digits.startsWith('0'))       fields.phone.value = '+358' + digits.slice(1);
  else if (digits.startsWith('+'))  fields.phone.value = digits;
  else                              fields.phone.value = '+358' + digits;
});

// ---------------------------------------------------------------------------
// Draft save / restore (password intentionally excluded)
// ---------------------------------------------------------------------------

const DRAFT_KEY = 'ws5-draft';

function saveDraft() {
  const data = {
    name:          fields.name.value,
    email:         fields.email.value,
    phone:         fields.phone.value,
    companyToggle: fields.companyToggle.checked,
    company:       fields.company.value
  };
  localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
}

function restoreDraft() {
  const raw = localStorage.getItem(DRAFT_KEY);
  if (!raw) return;
  const d = JSON.parse(raw);
  fields.name.value             = d.name          || '';
  fields.email.value            = d.email         || '';
  fields.phone.value            = d.phone         || '';
  fields.companyToggle.checked  = Boolean(d.companyToggle);
  companySection.hidden         = !fields.companyToggle.checked;
  fields.company.value          = d.company       || '';
}

restoreDraft();

['name', 'email', 'phone', 'company'].forEach(key => {
  fields[key].addEventListener('input', saveDraft);
});
fields.companyToggle.addEventListener('change', saveDraft);

// ---------------------------------------------------------------------------
// Popup helper
// ---------------------------------------------------------------------------

function showPopup(message, type = 'success') {
  const popup = document.getElementById('popup');
  document.getElementById('popupMessage').textContent = message;
  popup.className = type;
  popup.hidden = false;
  clearTimeout(popup._timer);
  popup._timer = setTimeout(() => { popup.hidden = true; }, 4000);
}

document.getElementById('popupClose').addEventListener('click', () => {
  document.getElementById('popup').hidden = true;
});

// ---------------------------------------------------------------------------
// Form submission
// ---------------------------------------------------------------------------

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  if (!buildSummary()) return;   // stop if validation failed

  // Honeypot check — block bots that filled the hidden field
  if (fields.hp.value) {
    showPopup('Submission blocked due to bot detection.', 'error');
    return;
  }

  const btn = document.getElementById('submitBtn');
  btn.disabled = true;
  btn.textContent = 'Submitting…';

  const payload = {
    name:    fields.name.value,
    email:   fields.email.value,
    phone:   fields.phone.value,
    company: fields.companyToggle.checked ? fields.company.value : '',
    time:    new Date().toISOString()
  };

  try {
    const res  = await fetch('https://jsonplaceholder.typicode.com/posts', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(payload)
    });
    const data = await res.json();
    localStorage.removeItem(DRAFT_KEY);
    showPopup('Account created! Demo ID: ' + data.id, 'success');
    form.reset();
    companySection.hidden = true;
  } catch (err) {
    showPopup('Something went wrong. Please try again.', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Create account';
  }
});