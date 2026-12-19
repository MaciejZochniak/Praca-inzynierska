const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const PHONE_CHARS_REGEX = /^\+?[0-9()\s-]+$/
const POSTAL_CODE_REGEX = /^\d{2}-\d{3}$/
const PERSON_NAME_REGEX = /^\p{L}+(?:[\s-]\p{L}+)*$/u
const STREET_REGEX = /^(?=.*\p{L})(?=.*\d)[\p{L}\d\s.,/-]+$/u
const CITY_REGEX = /^\p{L}+(?:[\s-]\p{L}+)*$/u

export function validatePersonName(value, label, { required = true, maxLength = 50 } = {}) {
  const v = (value || '').trim()
  if (!v) return required ? `${label} jest wymagane` : null
  if (v.length < 2) return `${label} jest za krótkie`
  if (v.length > maxLength) return `${label} jest za długie`
  if (!PERSON_NAME_REGEX.test(v)) return `Nieprawidłowe ${label.toLowerCase()}`
  return null
}

export function validateEmail(value, { required = true, maxLength = 150 } = {}) {
  const v = (value || '').trim()
  if (!v) return required ? 'Wpisz adres e-mail' : null
  if (v.length > maxLength) return 'Adres e-mail jest za długi'
  if (!EMAIL_REGEX.test(v)) return 'Nieprawidłowy adres e-mail'
  return null
}

export function validatePhone(value, { required = true } = {}) {
  const v = (value || '').trim()
  if (!v) return required ? 'Wpisz numer telefonu' : null
  if (v.length > 20 || !PHONE_CHARS_REGEX.test(v)) return 'Nieprawidłowy numer telefonu'
  const compact = v.replace(/[()\s-]/g, '')
  if (compact.startsWith('+48')) {
    return compact.slice(3).length === 9 ? null : 'Nieprawidłowy numer telefonu'
  }
  if (compact.startsWith('0048')) {
    return compact.slice(4).length === 9 ? null : 'Nieprawidłowy numer telefonu'
  }
  if (compact.startsWith('+')) {
    const digits = compact.length - 1
    return digits >= 10 && digits <= 15 ? null : 'Nieprawidłowy numer telefonu'
  }
  if (compact.length !== 9) return 'Nieprawidłowy numer telefonu'
  return null
}

export function validateAddress({ street, city, postalCode }, { required = true } = {}) {
  const errors = {}
  const s = (street || '').trim()
  const c = (city || '').trim()
  const p = (postalCode || '').trim()

  if (!s) {
    if (required) errors.street = 'Wpisz ulicę i numer'
  } else if (s.length > 200) {
    errors.street = 'Adres jest za długi'
  } else if (s.length < 3 || !STREET_REGEX.test(s)) {
    errors.street = 'Nieprawidłowy adres'
  }

  if (!c) {
    if (required) errors.city = 'Wpisz miejscowość'
  } else if (c.length > 200) {
    errors.city = 'Nazwa miejscowości jest za długa'
  } else if (c.length < 2 || !CITY_REGEX.test(c)) {
    errors.city = 'Nieprawidłowa miejscowość'
  }

  if (!p) {
    if (required) errors.postalCode = 'Wpisz kod pocztowy'
  } else if (!POSTAL_CODE_REGEX.test(p)) {
    errors.postalCode = 'Nieprawidłowy kod pocztowy (00-000)'
  }

  return errors
}

export function validatePassword(value, { required = true, minLength = 6, maxLength = 100 } = {}) {
  const v = value || ''
  if (!v) return required ? 'Wpisz hasło' : null
  if (v.length < minLength) return `Hasło musi mieć min. ${minLength} znaków`
  if (v.length > maxLength) return 'Hasło jest za długie'
  return null
}

export function validateImageUrl(value) {
  const v = (value || '').trim()
  if (!v) return null
  if (v.startsWith('/') || v.startsWith('http://') || v.startsWith('https://') || v.startsWith('data:image/')) {
    return null
  }
  return 'Nieprawidłowy adres zdjęcia'
}

export function summarizeErrors(errors) {
  const messages = Object.values(errors || {}).filter(Boolean)
  return messages.length > 0 ? messages.join(', ') : null
}

export function mapServerErrors(data) {
  if (data && typeof data === 'object' && data.errors && typeof data.errors === 'object') {
    return data.errors
  }
  return {}
}

export function fieldInputClass(base, error) {
  return error ? `${base} input-error` : base
}
