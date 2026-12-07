// Helper format poin desimal.
//
// Kolom poin sekarang bertipe numeric(10,2), dan Supabase/PostgREST
// mengembalikan kolom numeric sebagai STRING (mis. "5.50") demi menjaga
// presisi. Karena itu nilai poin harus selalu di-Number-kan sebelum
// dibandingkan / dihitung, dan diformat saat ditampilkan.

// Ubah nilai dari Supabase (bisa string "5.50", number, null) jadi number aman.
export function toPoin(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

// Format poin untuk ditampilkan:
// - dibulatkan ke 2 desimal
// - bilangan bulat tampil tanpa desimal (5.00 -> "5")
// - desimal tampil tanpa trailing zero (5.50 -> "5.5", 5.25 -> "5.25")
export function formatPoin(value) {
  const n = Math.round(toPoin(value) * 100) / 100;
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}
