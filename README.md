# AlzSkinz

Katalog skin Minecraft berbasis React dan Vite. Jelajahi skin pilihan komunitas, cari pemain melalui username atau UUID, lihat preview 2D/3D, unduh tekstur PNG, dan simpan koleksi secara lokal di browser.

## Menjalankan aplikasi

```sh
npm install
npm run dev
```

## Perintah pemeriksaan

```sh
npm run build
npm run lint
```

Lookup pemain menggunakan Mojang Profile API, Mojang Session Server untuk tekstur resmi, dan PlayerDB sebagai fallback. Gambar serta viewer 3D memakai fallback CDN berantai agar preview tetap tersedia saat salah satu sumber bermasalah.

## Mengatur skin katalog

Edit `CUSTOM_SKIN_LIST` di `src/service/service.js`. Nama kategori menjadi filter homepage secara otomatis; isi setiap kategori dengan username Minecraft.

```js
export const CUSTOM_SKIN_LIST = {
  Anime: [
    { username: "NamaPlayerMinecraft" },
  ],
  Teman: [
    { username: "UsernameTeman" },
  ],
  "YouTuber Indonesia": [
    {
      username: "NamaHandle",
      verifiedHandle: "NamaHandle",
      verifiedIgn: false,
      group: "YouTuber Indonesia",
      subCategory: "Lapergang",
    },
  ],
};
```

`username` harus berupa username Minecraft yang valid. `rating` dan `downloads` bersifat opsional. `verifiedIgn` akan berubah setelah pengecekan API; status awal kandidat sebaiknya tetap `false`.

Kandidat dalam grup `"YouTuber Indonesia"` diverifikasi otomatis saat kategori grup dibuka, maksimal dua lookup bersamaan. Hasil verifikasi disimpan di `localStorage` dengan masa cache agar API tidak terus-menerus dipanggil.
