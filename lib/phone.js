// Satu-satunya tempat normalisasi nomor HP, dipakai di register.js & login.js
// supaya keduanya selalu menyimpan/mencari no_hp dalam format yang identik.
export function normalizePhone(rawPhone) {
  return (rawPhone ?? '').trim().replace(/\s+/g, '');
}
