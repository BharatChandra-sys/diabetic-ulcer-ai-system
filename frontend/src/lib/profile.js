// Health details used to pre-fill scans. Stored on this device in `patient_profile`
// (same key/shape the sign-up form writes; cleared on logout by AuthContext).

const KEY = 'patient_profile'

export function loadProfile() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || '{}')
    return {
      age: p.age ?? '',
      bmi: p.bmi ?? '',
      bloodSugar: p.blood_sugar ?? '',
      diabetesDuration: p.diabetes_duration ?? '',
    }
  } catch {
    return { age: '', bmi: '', bloodSugar: '', diabetesDuration: '' }
  }
}

export function saveProfile(profile) {
  try {
    const prev = JSON.parse(localStorage.getItem(KEY) || '{}')
    const num = (v, parse) => (v === '' || v == null ? '' : parse(v))
    localStorage.setItem(KEY, JSON.stringify({
      ...prev,
      age: num(profile.age, parseInt),
      bmi: num(profile.bmi, parseFloat),
      blood_sugar: num(profile.bloodSugar, parseInt),
      diabetes_duration: num(profile.diabetesDuration, parseInt),
    }))
  } catch {
    // storage blocked — the profile is only a convenience
  }
}

export function bmiFrom(heightCm, weightKg) {
  const h = Number(heightCm) / 100
  const w = Number(weightKg)
  if (!h || !w) return ''
  return (w / (h * h)).toFixed(1)
}
