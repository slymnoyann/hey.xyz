import type { SocialPaymentPageContent } from "./en";

export const socialPaymentPageMs: SocialPaymentPageContent = {
  metaDescription:
    "Di Hey, penglibatan sebenar membayar pencipta. Komen, repost dan petikan menghantar nilai secara automatik kepada pengarang siaran asal.",
  pageTitle: "Hey Social Payment",
  sections: {
    earn: {
      bullets: [
        "Anda menulis siaran. Orang lain membayar yuran kecil untuk mengomen, merepost atau memetik.",
        "Bahagian anda masuk ke dompet apabila transaksi mereka selesai. Tiada butang tuntutan, tiada bilik menunggu.",
        "Balasan lebih dalam dalam thread tetap membayar anda sebagai pengarang siaran asal.",
        "Suka kekal percuma. Tindakan berbayar itulah yang membiayai pencipta.",
        "Peraturan sama untuk semua. Tiada syarat bilangan pengikut, tiada peringkat khas."
      ],
      heading: "Mengapa pencipta menyukainya",
      paragraph:
        "Siaran yang baik layak lebih daripada suka. Di Hey, apabila seseorang mengambil tindakan sebenar pada siaran anda, sebahagian daripada yang mereka bayar datang kepada anda. Ia terbina dalam aplikasi, diselesaikan on-chain, dan cukup mudah supaya anda boleh melupakan teknikalnya dan terus mencipta."
    },
    fees: {
      example:
        "Bayangkan ini: anda menerbitkan siaran, seseorang membayar untuk meninggalkan komen. Di sini ke mana {symbol} mereka pergi (sebelum gas rangkaian).",
      heading: "Berapa kosnya",
      note: "Semuanya selesai dalam satu pengesahan. Anda tidak perlu mengejar bayaran selepas itu.",
      tableIntro: "Jumlah semasa di Hey (dalam {symbol}, sebelum gas):"
    },
    intro: {
      heading: "Siar. Dapat bayaran bila orang datang.",
      paragraph:
        "Hey Social Payment menukar komen, repost dan petikan menjadi sokongan sebenar untuk pencipta. Yuran kecil {symbol} dibayar oleh orang yang mengambil tindakan. Sebahagian pergi kepada pengarang siaran asal. Sebahagian menyokong rangkaian. Jumlah ditetapkan on-chain, dan dompet anda sentiasa menunjukkan jumlah keseluruhan sebelum anda mengesahkan."
    },
    more: {
      heading: "Langkah seterusnya",
      items: {
        changes: {
          afterLink:
            " untuk melihat bagaimana Hey saling berkaitan. Jika yuran pernah berbeza, percayai jumlah dalam dompet anda.",
          beforeLink: "Yuran boleh berubah dengan kemas kini. Baca ",
          linkLabel: "Cara Hey berfungsi"
        },
        leaderboard: {
          afterLink:
            " untuk melihat siapa yang paling banyak memperoleh dalam tempoh ini.",
          beforeLink: "Layari ",
          linkLabel: "carta kedudukan anugerah pencipta"
        },
        ownPosts: {
          afterLink: ".",
          beforeLink: "Baru di sini? Mulakan dengan ",
          linkLabel: "Cara Hey berfungsi"
        },
        wallet: {
          afterTerms: ".",
          beforeWalletLink: "Semak baki anda di ",
          betweenLinks: ". Butiran undang-undang ada dalam ",
          termsLabel: "Terma & Syarat",
          walletLabel: "Dompet akaun"
        }
      }
    },
    pay: {
      heading: "Apabila anda berinteraksi dengan orang lain",
      paragraph:
        "Mengomen, merepost atau memetik membuka pengesahan dompet ringkas selepas anda menerbitkan. Yuran itu ialah cara anda menyokong pencipta yang siarannya anda bina. Gas rangkaian adalah berasingan. Jika anda berinteraksi dengan siaran asal anda sendiri, anda tetap membayar yuran, tetapi bahagian pengarang pergi ke treasury supaya anda tidak boleh menggelembungkan pendapatan sendiri."
    },
    scenarios: {
      heading: "Rasanya seperti apa setiap hari",
      intro: "Beberapa detik harian. Tiada jargon, hanya apa yang berlaku.",
      items: [
        {
          answer:
            "Mereka mengesahkan yuran kecil. Bahagian anda tiba secara automatik. Anda terus mencipta; bayaran mengurus dirinya sendiri.",
          question: "Seseorang mengomen siaran anda."
        },
        {
          answer:
            "Anda tetap dibayar. Balasan bersarang menyokong pengarang siaran asal (anda), bukan hanya orang terakhir yang bercakap.",
          question: "Perbualan terus berjalan di bawah siaran anda."
        },
        {
          answer:
            "Petikan dan repost mengikuti idea yang sama: mereka membayar untuk memperkuatkan siaran anda, dan bahagian pengarang anda ikut.",
          question: "Seseorang memetik atau merepost anda."
        },
        {
          answer:
            "Anda membayar yuran kecil untuk menyokong siaran asal mereka. Jika anda membalas di bawah komen, bahagian itu tetap pergi kepada orang yang memulakan thread, bukan pengomen di tengah.",
          question: "Anda menyertai siaran orang lain."
        },
        {
          answer:
            "Boleh. Yuran tetap dikenakan, tetapi bahagian pengarang pergi ke treasury. Penglibatan jujur, tiada tipu daya self-boost.",
          question: "Anda mengomen siaran sendiri."
        },
        {
          answer:
            "Menerbitkan siaran baharu juga menggunakan Social Payment supaya tetapan yuran kekal terpasang. Pada siaran baharu, jadual hari ini menghantar jumlah penuh ke treasury protokol. Lihat jadual di bawah.",
          question: "Anda menerbitkan sesuatu yang baharu."
        }
      ]
    }
  },
  title: "Hey Social Payment",
  updatedAt: "30 Ogos 2026",
  updatedLabel: "Dikemas kini"
};
