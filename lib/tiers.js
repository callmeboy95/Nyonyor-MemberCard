// Syarat tier loyalitas. Angka target ini HARUS sama dengan yang dicek fungsi
// database `klaim_tier` (lihat supabase/migrations) supaya tombol "Klaim Sekarang"
// di app selalu konsisten dengan yang divalidasi server.
export const TIERS = [
  {
    key: 'silver',
    label: 'Silver',
    target: 50,
    hadiah: '1pcs Seblak Paket 10k + 1pcs Boba Drink Strawberry',
  },
  {
    key: 'platinum',
    label: 'Platinum',
    target: 150,
    hadiah: '2pcs Seblak Paket 10k + 1pcs Boba Drink Strawberry',
  },
  {
    key: 'gold',
    label: 'Gold',
    target: 275,
    hadiah: 'Tunjangan hari raya Idul Fitri ✉️🕌',
  },
];
