import type { SocialPaymentPageContent } from "./en";

export const socialPaymentPageId: SocialPaymentPageContent = {
  metaDescription:
    "Di Hey, interaksi nyata membayar kreator. Komentar, repost, dan kutipan mengirim nilai secara otomatis ke penulis postingan asli.",
  pageTitle: "Hey Social Payment",
  sections: {
    earn: {
      bullets: [
        "Anda menulis postingan. Orang lain membayar biaya kecil untuk berkomentar, merepost, atau mengutip.",
        "Bagian Anda masuk ke dompet saat transaksi mereka selesai. Tanpa tombol klaim, tanpa ruang tunggu.",
        "Balasan lebih dalam di thread tetap membayar Anda sebagai penulis postingan asli.",
        "Like tetap gratis. Aksi berbayar inilah yang mendanai kreator.",
        "Aturan sama untuk semua. Tanpa syarat jumlah pengikut, tanpa tingkatan khusus."
      ],
      heading: "Mengapa kreator menyukainya",
      paragraph:
        "Postingan bagus pantas lebih dari sekadar like. Di Hey, ketika seseorang melakukan aksi nyata di postingan Anda, sebagian dari yang mereka bayar datang ke Anda. Sudah terintegrasi di aplikasi, diselesaikan on-chain, dan cukup sederhana sehingga Anda bisa melupakan teknisnya dan terus berkarya."
    },
    fees: {
      example:
        "Bayangkan: Anda menerbitkan postingan, seseorang membayar untuk meninggalkan komentar. Inilah ke mana {symbol} mereka pergi (sebelum gas jaringan).",
      heading: "Berapa biayanya",
      note: "Semuanya selesai dalam satu konfirmasi. Anda tidak perlu mengejar pembayaran setelahnya.",
      tableIntro: "Jumlah saat ini di Hey (dalam {symbol}, sebelum gas):"
    },
    intro: {
      heading: "Posting. Dibayar saat orang datang.",
      paragraph:
        "Hey Social Payment mengubah komentar, repost, dan kutipan menjadi dukungan nyata bagi kreator. Biaya kecil {symbol} dibayar oleh orang yang melakukan aksi. Sebagian ke penulis postingan asli. Sebagian mendukung jaringan. Jumlahnya ditetapkan on-chain, dan dompet Anda selalu menampilkan total sebelum Anda mengonfirmasi."
    },
    more: {
      heading: "Langkah berikutnya",
      items: {
        changes: {
          afterLink:
            " untuk melihat bagaimana Hey saling terhubung. Jika biaya pernah berbeda, percayai jumlah di dompet Anda.",
          beforeLink: "Biaya dapat berubah seiring pembaruan. Baca ",
          linkLabel: "Cara kerja Hey"
        },
        leaderboard: {
          afterLink:
            " untuk melihat siapa yang paling banyak mendapatkan pada periode ini.",
          beforeLink: "Jelajahi ",
          linkLabel: "papan peringkat penghargaan kreator"
        },
        ownPosts: {
          afterLink: ".",
          beforeLink: "Baru di sini? Mulai dengan ",
          linkLabel: "Cara kerja Hey"
        },
        wallet: {
          afterTerms: ".",
          beforeWalletLink: "Cek saldo Anda di ",
          betweenLinks: ". Detail hukum ada di ",
          termsLabel: "Syarat & Ketentuan",
          walletLabel: "Dompet akun"
        }
      }
    },
    pay: {
      heading: "Saat Anda berinteraksi dengan orang lain",
      paragraph:
        "Berkomentar, merepost, atau mengutip membuka konfirmasi dompet singkat setelah Anda menerbitkan. Biaya itu adalah cara Anda mendukung kreator yang postingannya Anda bangun. Gas jaringan terpisah. Jika Anda berinteraksi dengan postingan asli Anda sendiri, Anda tetap membayar biayanya, tetapi bagian penulis masuk ke treasury agar Anda tidak bisa menggelembungkan penghasilan sendiri."
    },
    scenarios: {
      heading: "Rasanya seperti apa sehari-hari",
      intro:
        "Beberapa momen sehari-hari. Tanpa jargon, hanya apa yang terjadi.",
      items: [
        {
          answer:
            "Mereka mengonfirmasi biaya kecil. Bagian Anda datang otomatis. Anda terus berkarya; pembayaran mengurus dirinya sendiri.",
          question: "Seseorang berkomentar di postingan Anda."
        },
        {
          answer:
            "Anda tetap dibayar. Balasan bersarang mendukung penulis postingan asli (Anda), bukan hanya orang terakhir yang berbicara.",
          question: "Percakapan terus berlanjut di bawah postingan Anda."
        },
        {
          answer:
            "Kutipan dan repost mengikuti ide yang sama: mereka membayar untuk memperkuat postingan Anda, dan bagian penulis Anda ikut.",
          question: "Seseorang mengutip atau merepost Anda."
        },
        {
          answer:
            "Anda membayar biaya kecil untuk mendukung postingan asli mereka. Jika Anda membalas di bawah komentar, bagian itu tetap ke orang yang memulai thread, bukan ke pemberi komentar di tengah.",
          question: "Anda bergabung di postingan orang lain."
        },
        {
          answer:
            "Bisa. Biayanya tetap berlaku, tetapi bagian penulis masuk ke treasury. Interaksi jujur, tanpa tipu daya self-boost.",
          question: "Anda berkomentar di postingan sendiri."
        },
        {
          answer:
            "Menerbitkan postingan baru juga memakai Social Payment agar pengaturan biaya tetap terpasang. Pada postingan baru, skema hari ini mengirim jumlah penuh ke treasury protokol. Lihat tabel di bawah.",
          question: "Anda menerbitkan sesuatu yang baru."
        }
      ]
    }
  },
  title: "Hey Social Payment",
  updatedAt: "30 Agustus 2026",
  updatedLabel: "Diperbarui"
};
