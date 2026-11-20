# Catatan migrasi Gemini

## Yang diubah
- Semua tugas AI di satu pintu `runAiTask()` diarahkan ke Gemini Developer API.
- Model default `gemini-3.1-flash-lite`; dapat diubah dengan server variable `GEMINI_MODEL`.
- Secret `GEMINI_API_KEY` diteruskan oleh Cloudflare Worker fetch handler ke modul server saja. Key tidak masuk ke browser.
- Permintaan JSON terstruktur menggunakan `generationConfig.responseMimeType` dan `generationConfig.responseJsonSchema`.
- Hasil JSON diperiksa ulang terhadap skema tugas sebelum dikembalikan ke tool.
- Pesan error 401/403, 429, dan 5xx dibuat lebih jelas.
- Tes mencakup secret hilang, request sukses, validasi skema, dan kuota 429.
- `.env*` dan `.dev.vars*` ditambahkan ke `.gitignore`.

## Batas verifikasi
- Tidak ada panggilan Gemini sungguhan yang dilakukan karena API key pengguna tidak diminta atau digunakan.
- Full test, lint, dan build harus dijalankan di lingkungan project dengan dependensi Bun tersedia.
- Setelah secret dipasang dan deployment selesai, tes satu generasi terlebih dahulu. Jangan anggap migrasi sudah live hanya karena file sudah berada di GitHub.

## Dependency lama
`@lovable.dev/ai-gateway` masih tercantum dalam `package.json` dan `bun.lock` sebagai dependency lama untuk menghindari perubahan lockfile tanpa menjalankan Bun. Source app tidak lagi memanggil package tersebut; pembersihan dependency dapat dilakukan kemudian setelah validasi build.
