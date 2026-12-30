import type { SocialPaymentPageContent } from "./en";

export const socialPaymentPageTr: SocialPaymentPageContent = {
  metaDescription:
    "Hey’de gerçek etkileşim üreticiye döner. Yorum, yeniden paylaşım ve alıntı; yazar payını otomatik olarak ana gönderi sahibine ulaştırır.",
  pageTitle: "Hey Sosyal Ödeme",
  sections: {
    earn: {
      bullets: [
        "Sen yazarsın. Biri yorumlar, yeniden paylaşır veya alıntılar; küçük bir ücret öder.",
        "Payın, işlem tamamlanınca cüzdanına düşer. Talep butonu yok, bekleme odası yok.",
        "Thread uzasa da kazanç ana gönderinin sahibine gider, yani sana.",
        "Beğeni ücretsiz kalır. Üreticiyi besleyen şey ücretli etkileşimdir.",
        "Herkes için aynı kurallar. Takipçi barı, özel kademe yok."
      ],
      heading: "Neden üreticiler sever?",
      paragraph:
        "İyi bir gönderi yalnızca beğeniden fazlasını hak eder. Hey’de biri gönderinde gerçek bir adım attığında, ödediği tutarın bir kısmı sana gelir. Uygulamanın içinde, zincir üzerinde, ekstra bir başvuru olmadan. Sen üretmeye devam edersin; ödeme kendi yolunu bulur."
    },
    fees: {
      example:
        "Şöyle düşün: gönderi paylaşırsın, biri yorum için öder. {symbol} nereye gider? (ağ gas ücreti hariç)",
      heading: "Ne kadar?",
      note: "Her şey tek onayda tamamlanır. Sonradan ödeme kovalamazsın.",
      tableIntro: "Hey’deki güncel tutarlar ({symbol}, gas öncesi):"
    },
    intro: {
      heading: "Yaz. İnsanlar gelince kazan.",
      paragraph:
        "Hey Sosyal Ödeme; yorumu, yeniden paylaşımı ve alıntıyı üretici için gerçek bir desteğe çevirir. Etkileşimi yapan kişi küçük bir {symbol} ücreti öder. Bir kısmı ana gönderinin sahibine gider, bir kısmı ağı ayakta tutar. Tutarlar zincirde sabittir; onaydan önce cüzdanında tam miktarı görürsün."
    },
    more: {
      heading: "Sırada ne var?",
      items: {
        changes: {
          afterLink:
            " sayfasına bak. Ücret bir gün farklı görünürse, cüzdanındaki tutar esastır.",
          beforeLink: "Ücretler güncellenebilir. Hey’in genel resmi için ",
          linkLabel: "Hey nasıl çalışır?"
        },
        leaderboard: {
          afterLink: " ile bu dönem kimlerin öne çıktığını görün.",
          beforeLink: "Göz atın: ",
          linkLabel: "içerik üretici ödülleri sıralaması"
        },
        ownPosts: {
          afterLink: ".",
          beforeLink: "Yeni misin? Başlangıç için ",
          linkLabel: "Hey nasıl çalışır?"
        },
        wallet: {
          afterTerms: ".",
          beforeWalletLink: "Bakiyen için ",
          betweenLinks: ". Hukuki metinler: ",
          termsLabel: "Şartlar ve Koşullar",
          walletLabel: "Hesap cüzdanı"
        }
      }
    },
    pay: {
      heading: "Sen etkileşim kurunca",
      paragraph:
        "Yorum, yeniden paylaşım veya alıntıdan sonra kısa bir cüzdan onayı görürsün. Bu ücret, üzerine yazı yazdığın gönderinin üreticisini desteklemenin yoludur. Ağ gas ücreti ayrıdır. Kendi ana gönderinle etkileşirsen ücreti yine ödersin, ama yazar payı hazineye gider; kendi kazancını şişiremezsin."
    },
    scenarios: {
      heading: "Günün içinde nasıl işler?",
      intro: "Birkaç tanıdık an. Teknik jargon yok, net sonuç var.",
      items: [
        {
          answer:
            "Küçük ücreti onaylar. Payın otomatik sana gelir. Sen üretmeye devam edersin; ödeme kendi işini görür.",
          question: "Gönderine biri yorum yazdı."
        },
        {
          answer:
            "Yine sen kazanırsın. Alt yanıtlar da ana gönderinin sahibini (seni) destekler; sadece son konuşanı değil.",
          question: "Konuşma gönderinin altında devam etti."
        },
        {
          answer:
            "Aynı fikir: gönderini büyütmek için ödediler, yazar payın sana gelir.",
          question: "Biri seni alıntıladı veya yeniden paylaştı."
        },
        {
          answer:
            "Küçük bir ücretle onların ana gönderisini desteklersin. Bir yoruma yanıt versen bile pay, ortadaki yorumcuya değil konuşmayı başlatan kişiye gider.",
          question: "Başkasının gönderisine katıldın."
        },
        {
          answer:
            "Yapabilirsin. Ücret yine vardır, ama yazar payı hazineye gider. Dürüst etkileşim; kendi kendine şişirme yok.",
          question: "Kendi gönderine yorum yazdın."
        },
        {
          answer:
            "Yeni gönderi de Sosyal Ödeme ile kurulur ki ücret düzeni yerinde kalsın. Yeni gönderide güncel tarife tutarın tamamını protokol hazinesine yollar. Ayrıntı tabloda.",
          question: "Yeni bir gönderi yayınladın."
        }
      ]
    }
  },
  title: "Hey Sosyal Ödeme",
  updatedAt: "30 Ağustos 2026",
  updatedLabel: "Güncellendi"
};
