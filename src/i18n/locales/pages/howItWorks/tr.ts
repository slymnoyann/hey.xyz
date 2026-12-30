export const howItWorksPageTr = {
  lensDocsUrl: "https://docs.lens.xyz/docs/what-is-lens",
  lensUrl: "https://www.lens.xyz",
  pageTitle: "Hey nasıl çalışır?",
  sections: {
    costs: {
      heading: "6. Maliyetler, ücretler ve kesinlik",
      p1: "Yukarıda özetlenen Sosyal Ödeme tutarlarının dışında ücret ve gas maliyetleri Hey’den çok ağ ile piyasa koşullarına bağlıdır. Tutarlar değişebilir; ödeyeceğiniz miktar konusunda kesin bilgi kaynağı cüzdanınızdır. Hey’in denetimi dışındaki nedenlerle bir işlem sonradan başarısız olsa bile maliyet doğmuş olabilir.",
      p2After: " (10. bölüm dahil) bakınız.",
      p2Before:
        "Blockchain üzerinde başarıyla tamamlanan işlemler geri döndürülemezdir. İade ve zincir üstü kesinlik koşulları için ",
      termsLink: "Şartlar ve Koşullarımıza"
    },
    creating: {
      heading:
        "3. Gönderi, yorum, alıntı gönderi ve yeniden paylaşım oluşturma",
      p1: "Hey üzerinden içerik yayınladığınızda veya etkileşime girdiğinizde uygulama, nihai olarak blockchain’de doğrulanacak istekleri hazırlar. İşleme bağlı olarak bu; zincir üstü kayıt oluşturma veya güncelleme, protokol modülleri ekleme veya ağın beklediği yerel para biriminde protokol ücreti ödemeyi (uygun olduğunda Lens Chain üzerinde yerel {symbol} gibi) kapsayabilir. Metin ve medya genellikle Lens yığını aracılığıyla merkeziyetsiz depolamaya yüklenir; Site bu içeriği kullanıcı arayüzünde sunar.",
      p2After:
        " kabul edin; Hey üzerinden geri alınamaz. Üründe düzenleyebildiğiniz veya silebildiğiniz içerikler bile Lens ve ağ kuralları uyarınca zincir üstünde veya dizinlerde iz bırakmaya devam edebilir.",
      p2Before: "Başarılı zincir üstü adımları ",
      p2Bold: "kalıcı"
    },
    learnMore: {
      heading: "8. Daha fazla bilgi",
      lensDocs: "Lens belgeleri",
      privacy: "Gizlilik politikası",
      support: "Destek",
      terms: "Şartlar ve koşullar"
    },
    networkFees: {
      heading: "5. Yayınlardaki ağ ücretleri (yerel {symbol})",
      p1: "Birçok işlemde içeriğiniz zincire işlendikten ve dizinlendikten sonra Hey size bir Sosyal Ödeme adımından geçirir: yayına bir ücret modülü eklersiniz, ardından gerekli yerel {symbol} tutarını ayrı bir işlemle gönderirsiniz. Bu ödeme zincir üzerinde protokol hazinesi ile, bazı işlemlerde ayrıca ",
      p1After:
        " (yorum yaptığınız, yeniden paylaştığınız veya alıntıladığınız gönderinin hesabı) arasında paylaştırılır. Bölüşüm, Hey’nin kullandığı protokol modülüyle sabittir; manuel bir Hey faturasıyla değişmez.",
      p1Bold: "etkileşim kurduğunuz gönderinin yazarı",
      p2: "Ağ gas ücretinden önce Hey’de tanımlı güncel toplamlar (aşağıdaki tüm tutarlar {symbol} cinsindendir):",
      p3After:
        " ödersiniz: hem yayın işlemi hem de her ücret adımı için. Gas, yukarıdaki yerel tutarlardan ayrıdır. Lens protokolü veya bu uygulama güncellenirse rakamlar değişebilir; cüzdanınız göndermek üzere olduğunuz yerel tutarı her zaman doğru şekilde gösterir.",
      p3Before: "Ayrıca ",
      p3Bold: "gas"
    },
    storage: {
      afterPrivacy:
        ", Site üzerindeki (analitik dâhil) verilerin Hey tarafından nasıl işlendiğini anlatır.",
      beforePrivacy:
        "Medya ve üst veriler Lens ile bağlantılı depolama ve altyapı sağlayıcıları aracılığıyla saklanabilir veya yönlendirilebilir. Hey’i kullanmak ayrıca cüzdan sağlayıcınıza, RPC sağlayıcılarına ve her biri kendi hüküm ile gizlilik uygulamalarına tabi olan kamuya açık blockchain ağlarına güvenmeyi gerektirir. ",
      heading: "7. İçerik depolaması ve üçüncü taraflar",
      privacyLink: "Gizlilik Politikamız"
    },
    summary: {
      heading: "Beş maddede",
      points: [
        "Hey bir Lens istemcisidir: sosyal grafınız ve gönderileriniz kapalı bir Hey veritabanında değil, kamuya açık ağlarda tutulur.",
        "Kontrol ettiğiniz bir cüzdanla giriş yaparsınız. Hey anahtarlarınızı saklamaz ve bakiyenize el koymaz.",
        "Yayınlamak ve etkileşim kurmak zincir üstü kayıt oluşturabilir, başarılı adımları kalıcı kabul edin.",
        "Bazı akışlar birden fazla cüzdan onayı ister; sekmeyi açık tutun ve her istemi okuyun.",
        "Sosyal Ödeme ücretleri ({symbol}) gas’tan ayrıdır; göndermeden önce tutar cüzdanınızda görünür."
      ] as const
    },
    wallet: {
      heading: "2. Cüzdanınız ve hesabınız",
      paragraph:
        "EVM uyumlu bir cüzdan ile oturum açarsınız. Cüzdanınız, Lens hesabınızı zincir üstünde denetleyen anahtarları tutar. Hey özel anahtarlarınızın saklayıcısı değildir; cüzdanınızdaki varlıkları kontrol etmez ve siz ile ağ ve akıllı sözleşmeler arasındaki işlemlerde taraf değildir. Cüzdanınızı ve kurtarma ifadenizi güvende tutmak ile cüzdanınızda görünen her onay ve işlemi gözden geçirmek sizin sorumluluğunuzdadır."
    },
    walletPrompts: {
      afterBold:
        " ayrı cüzdan onayı gerektirebilir. Örneğin bir adım yayına protokol ücret modülünü kaydedebilir veya ekleyebilir; bir diğeri ilişkili ağ ücretini öder. Her adım ayrı bir işlemdir. Akış tamamlanana dek bu tarayıcı sekmesini açık tutun ve onaylamadan önce cüzdanınızdaki her istemi dikkatle okuyun.",
      beforeBold: "Bazı akışlar ",
      bold: "birkaç",
      heading: "4. Cüzdanınız neden birden çok kez sorabilir"
    },
    whatHeyIs: {
      afterLink:
        " için bir istemcidir. Protokol, kamuya açık blockchain ağları üzerinde merkeziyetsiz bir sosyal graftır. Site, doğruluk kaynağı olarak Hey’nin kapalı bir veritabanında değil, zincir üstüne bağlanmış ve protokolle ilişkili altyapıda tutulan içerikleri - gönderiler, yeniden paylaşımlar, alıntı gönderiler, yorumlar ve daha fazlasını - okumanıza, oluşturmanıza ve bunlarla etkileşime girmenize yardımcı olur.",
      beforeLink: "Hey, ",
      heading: "1. Hey nedir?"
    }
  },
  title: "Hey nasıl çalışır?",
  updatedAt: "15 Mayıs 2026",
  updatedLabel: "Güncellendi"
};
