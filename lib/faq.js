// Sumber tunggal daftar FAQ, dipakai bersama oleh Pusat Bantuan (list per tab)
// dan Hubungi Kami / Nyo-Bot (jawaban otomatis) supaya isi jawabannya selalu sinkron.
export const CATEGORIES = [
  { key: 'akun', label: 'Akun & Keamanan' },
  { key: 'poin', label: 'Poin & Hadiah' },
  { key: 'tier', label: 'Tier & Klaim' },
  { key: 'teknis', label: 'Teknis' },
];

export const FAQS = [
  {
    category: 'akun',
    q: 'Bagaimana cara mendaftar akun?',
    a: 'Buka aplikasi dan pilih menu "Daftar" pada halaman login. Isi nama lengkap, nomor HP/WhatsApp aktif, dan buat password sesuai ketentuan. Setelah data tersimpan, kamu bisa langsung login menggunakan nomor HP dan password yang didaftarkan tadi. Pastikan nomor HP yang digunakan benar karena akan menjadi identitas utama akunmu.',
  },
  {
    category: 'poin',
    q: 'Bagaimana cara mendapatkan poin?',
    a: 'Poin didapatkan setiap kali kamu melakukan transaksi pembelian di kasir dengan menunjukkan QR Code pribadimu untuk di-scan oleh kasir. Setiap kelipatan Rp10.000 dari total transaksi akan menghasilkan 1 poin secara otomatis. Poin akan langsung masuk ke akunmu setelah kasir memproses transaksi tersebut.',
  },
  {
    category: 'poin',
    q: 'Berapa nilai 1 poin?',
    a: 'Nilai konversi poin mengikuti kebijakan hadiah yang berlaku dan dapat berubah sewaktu-waktu, jadi tidak ada nilai rupiah tetap untuk 1 poin. Untuk melihat berapa poin yang dibutuhkan menukar hadiah tertentu, cek daftar lengkapnya di menu "Rewards". Semakin besar hadiah yang diinginkan, semakin banyak pula poin yang dibutuhkan.',
  },
  {
    category: 'poin',
    q: 'Apa perbedaan Poin dan Total Poin?',
    a: '"Poin" adalah saldo yang bisa kamu belanjakan atau tukarkan dengan hadiah kapan saja dan akan berkurang setiap kali ditukarkan. Sementara "Total Poin" adalah akumulasi seluruh poin yang pernah kamu kumpulkan sejak awal, dan digunakan khusus untuk menentukan kenaikan tier keanggotaan (Silver, Platinum, Gold). Total Poin tidak berkurang saat kamu menukar hadiah biasa.',
  },
  {
    category: 'poin',
    q: 'Bagaimana cara menukar poin dengan hadiah?',
    a: 'Buka menu "Rewards" untuk melihat daftar hadiah beserta syarat poinnya. Pilih hadiah yang saldo poinmu sudah cukup, lalu tunjukkan QR Code di aplikasi kepada kasir untuk diproses langsung di tempat. Setelah dikonfirmasi kasir, poin akan otomatis terpotong dan hadiah bisa langsung kamu ambil.',
  },
  {
    category: 'tier',
    q: 'Apa itu tier Silver, Platinum, dan Gold?',
    a: 'Tier adalah tingkatan keanggotaan yang menunjukkan seberapa loyal kamu berbelanja di Seblak Nyo-Nyor, ditentukan dari akumulasi Total Poin. Semakin tinggi tiermu, semakin besar pula hadiah eksklusif yang bisa diklaim. Detail syarat dan hadiah setiap tier bisa dilihat lengkap di halaman "Syarat & Ketentuan".',
  },
  {
    category: 'teknis',
    q: 'Kenapa poin saya tidak bertambah setelah transaksi?',
    a: 'Poin hanya bertambah jika kasir sempat men-scan QR Code kamu saat transaksi berlangsung, jadi pastikan kamu selalu menunjukkannya sebelum pembayaran selesai. Jika kamu yakin sudah di-scan namun poin belum juga masuk dalam waktu wajar, kemungkinan ada kendala teknis atau human error dari sisi kasir. Silakan hubungi kami melalui menu "Hubungi Kami" dengan menyertakan tanggal dan perkiraan waktu transaksi agar bisa segera dibantu ditelusuri.',
  },
  {
    category: 'tier',
    q: 'Bagaimana cara klaim hadiah tier?',
    a: 'Klaim hadiah tier dilakukan langsung di kasir melalui menu "Rewards", bukan otomatis di aplikasi. Saat Total Poin kamu sudah mencapai syarat suatu tier, tunjukkan QR Code kepada kasir untuk memproses klaim tier tersebut. Perlu diingat, tier Gold hanya bisa diklaim pada periode Ramadhan yang aktif.',
  },
  {
    category: 'tier',
    q: 'Kapan poin/tier saya hangus?',
    a: 'Poin dapat hangus apabila akun tidak memiliki aktivitas transaksi dalam jangka waktu tertentu sesuai kebijakan yang berlaku. Untuk tier, status Silver dan Platinum yang sudah diklaim tidak hangus namun tidak bisa diklaim ulang, sedangkan setelah tier Gold berhasil diklaim, Total Poin akan direset ke 0 dan perjalanan tier dimulai kembali dari awal. Detail lengkapnya tersedia di halaman "Syarat & Ketentuan".',
  },
  {
    category: 'akun',
    q: 'Bagaimana cara reset/lupa password?',
    a: 'Pada halaman login, pilih opsi "Lupa Password" lalu ikuti instruksi yang muncul untuk mengatur ulang password akunmu. Kamu akan diminta memverifikasi identitas terlebih dahulu sebelum bisa membuat password baru. Setelah berhasil, gunakan password baru tersebut untuk login seperti biasa.',
  },
  {
    category: 'akun',
    q: 'Bagaimana cara menghapus akun?',
    a: 'Buka menu utama aplikasi lalu pilih "Hapus Akun". Baca dengan saksama konsekuensi yang dijelaskan karena proses ini akan menghapus seluruh data secara permanen, termasuk poin, total poin, dan riwayat transaksi. Ketik kata konfirmasi yang diminta lalu tekan tombol hapus untuk menyelesaikan proses, dan perlu diingat tindakan ini tidak bisa dibatalkan setelah berhasil.',
  },
  {
    category: 'teknis',
    q: 'Siapa yang bisa saya hubungi jika ada masalah?',
    a: 'Untuk kendala seputar akun, transaksi, poin, atau hal lainnya, kamu bisa menghubungi tim kami melalui menu "Hubungi Kami" di aplikasi ini. Di sana tersedia kontak WhatsApp resmi serta informasi alamat dan jam operasional warung. Tim kami akan berusaha membantu menyelesaikan kendalamu secepat mungkin.',
  },
];
