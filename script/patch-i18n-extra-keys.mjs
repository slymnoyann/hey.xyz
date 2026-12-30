import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const overridesDir = path.join(__dirname, "../src/i18n/overrides");

const extraByLocale = {
  de: {
    "common.goBack": "Zurück",
    "home.composer.characterCountAria":
      "{count} von {max} Zeichen, {remaining} übrig",
    "home.composer.emojiCategories.activities": "Aktivitäten",
    "home.composer.emojiCategories.animalsNature": "Tiere und Natur",
    "home.composer.emojiCategories.flags": "Flaggen",
    "home.composer.emojiCategories.foodDrink": "Essen und Trinken",
    "home.composer.emojiCategories.objects": "Objekte",
    "home.composer.emojiCategories.recent": "Zuletzt verwendet",
    "home.composer.emojiCategories.smileysPeople": "Smileys und Menschen",
    "home.composer.emojiCategories.symbols": "Symbole",
    "home.composer.emojiCategories.travelPlaces": "Reisen und Orte",
    "home.highlightsListUpdated": "Liste aktualisiert",
    "home.highlightsListUpdatedShowAria": "Aktualisierte Highlights anzeigen",
    "post.actions.reactionAddFailed":
      "Reaktion konnte nicht hinzugefügt werden",
    "post.actions.reactionUndoFailed":
      "Reaktion konnte nicht zurückgenommen werden",
    "post.editHistory.empty": "Kein Bearbeitungsverlauf verfügbar.",
    "post.editHistory.failedToLoad":
      "Bearbeitungsverlauf konnte nicht geladen werden",
    "post.editHistory.noContent": "Kein Textinhalt in dieser Version.",
    "post.editHistory.title": "Bearbeitungsverlauf",
    "search.clearQuery": "Suche löschen"
  },
  es: {
    "common.goBack": "Volver",
    "home.composer.characterCountAria":
      "{count} de {max} caracteres, {remaining} restantes",
    "home.composer.emojiCategories.activities": "Actividades",
    "home.composer.emojiCategories.animalsNature": "Animales y naturaleza",
    "home.composer.emojiCategories.flags": "Banderas",
    "home.composer.emojiCategories.foodDrink": "Comida y bebida",
    "home.composer.emojiCategories.objects": "Objetos",
    "home.composer.emojiCategories.recent": "Recientes",
    "home.composer.emojiCategories.smileysPeople": "Emoticonos y personas",
    "home.composer.emojiCategories.symbols": "Símbolos",
    "home.composer.emojiCategories.travelPlaces": "Viajes y lugares",
    "home.highlightsListUpdated": "Lista actualizada",
    "home.highlightsListUpdatedShowAria": "Mostrar destacados actualizados",
    "post.actions.reactionAddFailed": "No se pudo añadir la reacción",
    "post.actions.reactionUndoFailed": "No se pudo deshacer la reacción",
    "post.editHistory.empty": "No hay historial de edición disponible.",
    "post.editHistory.failedToLoad":
      "No se pudo cargar el historial de edición",
    "post.editHistory.noContent": "No hay contenido de texto en esta versión.",
    "post.editHistory.title": "Historial de edición",
    "search.clearQuery": "Borrar búsqueda"
  },
  fr: {
    "common.goBack": "Retour",
    "home.composer.characterCountAria":
      "{count} sur {max} caractères, {remaining} restants",
    "home.composer.emojiCategories.activities": "Activités",
    "home.composer.emojiCategories.animalsNature": "Animaux et nature",
    "home.composer.emojiCategories.flags": "Drapeaux",
    "home.composer.emojiCategories.foodDrink": "Nourriture et boissons",
    "home.composer.emojiCategories.objects": "Objets",
    "home.composer.emojiCategories.recent": "Récents",
    "home.composer.emojiCategories.smileysPeople": "Smileys et personnes",
    "home.composer.emojiCategories.symbols": "Symboles",
    "home.composer.emojiCategories.travelPlaces": "Voyages et lieux",
    "home.highlightsListUpdated": "Liste mise à jour",
    "home.highlightsListUpdatedShowAria": "Afficher les temps forts mis à jour",
    "post.actions.reactionAddFailed": "Impossible d'ajouter la réaction",
    "post.actions.reactionUndoFailed": "Impossible d'annuler la réaction",
    "post.editHistory.empty": "Aucun historique de modification disponible.",
    "post.editHistory.failedToLoad":
      "Impossible de charger l'historique de modification",
    "post.editHistory.noContent": "Aucun contenu texte dans cette version.",
    "post.editHistory.title": "Historique de modification",
    "search.clearQuery": "Effacer la recherche"
  },
  id: {
    "common.goBack": "Kembali",
    "home.composer.characterCountAria":
      "{count} dari {max} karakter, {remaining} tersisa",
    "home.composer.emojiCategories.activities": "Aktivitas",
    "home.composer.emojiCategories.animalsNature": "Hewan dan alam",
    "home.composer.emojiCategories.flags": "Bendera",
    "home.composer.emojiCategories.foodDrink": "Makanan dan minuman",
    "home.composer.emojiCategories.objects": "Objek",
    "home.composer.emojiCategories.recent": "Terbaru",
    "home.composer.emojiCategories.smileysPeople": "Smiley dan orang",
    "home.composer.emojiCategories.symbols": "Simbol",
    "home.composer.emojiCategories.travelPlaces": "Perjalanan dan tempat",
    "home.highlightsListUpdated": "Daftar diperbarui",
    "home.highlightsListUpdatedShowAria": "Tampilkan sorotan yang diperbarui",
    "post.actions.reactionAddFailed": "Gagal menambahkan reaksi",
    "post.actions.reactionUndoFailed": "Gagal membatalkan reaksi",
    "post.editHistory.empty": "Riwayat edit tidak tersedia.",
    "post.editHistory.failedToLoad": "Gagal memuat riwayat edit",
    "post.editHistory.noContent": "Tidak ada konten teks di versi ini.",
    "post.editHistory.title": "Riwayat edit",
    "search.clearQuery": "Hapus pencarian"
  },
  ja: {
    "common.goBack": "戻る",
    "home.composer.characterCountAria":
      "{max}文字中{count}文字、残り{remaining}文字",
    "home.composer.emojiCategories.activities": "アクティビティ",
    "home.composer.emojiCategories.animalsNature": "動物と自然",
    "home.composer.emojiCategories.flags": "旗",
    "home.composer.emojiCategories.foodDrink": "食べ物と飲み物",
    "home.composer.emojiCategories.objects": "オブジェクト",
    "home.composer.emojiCategories.recent": "最近",
    "home.composer.emojiCategories.smileysPeople": "スマイリーと人物",
    "home.composer.emojiCategories.symbols": "記号",
    "home.composer.emojiCategories.travelPlaces": "旅行と場所",
    "home.highlightsListUpdated": "リストを更新しました",
    "home.highlightsListUpdatedShowAria": "更新されたハイライトを表示",
    "post.actions.reactionAddFailed": "リアクションを追加できませんでした",
    "post.actions.reactionUndoFailed": "リアクションを取り消せませんでした",
    "post.editHistory.empty": "編集履歴はありません。",
    "post.editHistory.failedToLoad": "編集履歴を読み込めませんでした",
    "post.editHistory.noContent": "このバージョンにテキストはありません。",
    "post.editHistory.title": "編集履歴",
    "search.clearQuery": "検索をクリア"
  },
  ms: {
    "common.goBack": "Kembali",
    "home.composer.characterCountAria":
      "{count} daripada {max} aksara, {remaining} lagi",
    "home.composer.emojiCategories.activities": "Aktiviti",
    "home.composer.emojiCategories.animalsNature": "Haiwan dan alam",
    "home.composer.emojiCategories.flags": "Bendera",
    "home.composer.emojiCategories.foodDrink": "Makanan dan minuman",
    "home.composer.emojiCategories.objects": "Objek",
    "home.composer.emojiCategories.recent": "Terkini",
    "home.composer.emojiCategories.smileysPeople": "Smiley dan orang",
    "home.composer.emojiCategories.symbols": "Simbol",
    "home.composer.emojiCategories.travelPlaces": "Perjalanan dan tempat",
    "home.highlightsListUpdated": "Senarai dikemas kini",
    "home.highlightsListUpdatedShowAria": "Tunjukkan sorotan dikemas kini",
    "post.actions.reactionAddFailed": "Gagal menambah reaksi",
    "post.actions.reactionUndoFailed": "Gagal membatalkan reaksi",
    "post.editHistory.empty": "Tiada sejarah suntingan tersedia.",
    "post.editHistory.failedToLoad": "Gagal memuatkan sejarah suntingan",
    "post.editHistory.noContent": "Tiada kandungan teks dalam versi ini.",
    "post.editHistory.title": "Sejarah suntingan",
    "search.clearQuery": "Kosongkan carian"
  },
  ru: {
    "common.goBack": "Назад",
    "home.composer.characterCountAria":
      "{count} из {max} символов, осталось {remaining}",
    "home.composer.emojiCategories.activities": "Деятельность",
    "home.composer.emojiCategories.animalsNature": "Животные и природа",
    "home.composer.emojiCategories.flags": "Флаги",
    "home.composer.emojiCategories.foodDrink": "Еда и напитки",
    "home.composer.emojiCategories.objects": "Предметы",
    "home.composer.emojiCategories.recent": "Недавние",
    "home.composer.emojiCategories.smileysPeople": "Смайлы и люди",
    "home.composer.emojiCategories.symbols": "Символы",
    "home.composer.emojiCategories.travelPlaces": "Путешествия и места",
    "home.highlightsListUpdated": "Список обновлён",
    "home.highlightsListUpdatedShowAria": "Показать обновлённые хайлайты",
    "post.actions.reactionAddFailed": "Не удалось добавить реакцию",
    "post.actions.reactionUndoFailed": "Не удалось отменить реакцию",
    "post.editHistory.empty": "История редактирования недоступна.",
    "post.editHistory.failedToLoad":
      "Не удалось загрузить историю редактирования",
    "post.editHistory.noContent": "В этой версии нет текстового содержимого.",
    "post.editHistory.title": "История редактирования",
    "search.clearQuery": "Очистить поиск"
  },
  ta: {
    "common.goBack": "பின்செல்",
    "home.composer.characterCountAria":
      "{max} எழுத்துகளில் {count}, {remaining} மீதம்",
    "home.composer.emojiCategories.activities": "செயல்பாடுகள்",
    "home.composer.emojiCategories.animalsNature": "விலங்குகள் மற்றும் இயற்கை",
    "home.composer.emojiCategories.flags": "கொடிகள்",
    "home.composer.emojiCategories.foodDrink": "உணவு மற்றும் பானம்",
    "home.composer.emojiCategories.objects": "பொருட்கள்",
    "home.composer.emojiCategories.recent": "சமீபத்திய",
    "home.composer.emojiCategories.smileysPeople": "ஸ்மைலிகள் மற்றும் மக்கள்",
    "home.composer.emojiCategories.symbols": "குறியீடுகள்",
    "home.composer.emojiCategories.travelPlaces": "பயணம் மற்றும் இடங்கள்",
    "home.highlightsListUpdated": "பட்டியல் புதுப்பிக்கப்பட்டது",
    "home.highlightsListUpdatedShowAria": "புதுப்பிக்கப்பட்ட சிறப்புகளைக் காட்டு",
    "post.actions.reactionAddFailed": "எதிர்வினையைச் சேர்க்க முடியவில்லை",
    "post.actions.reactionUndoFailed": "எதிர்வினையை ரத்து செய்ய முடியவில்லை",
    "post.editHistory.empty": "திருத்த வரலாறு இல்லை.",
    "post.editHistory.failedToLoad": "திருத்த வரலாற்றை ஏற்ற முடியவில்லை",
    "post.editHistory.noContent": "இந்த பதிப்பில் உரை உள்ளடக்கம் இல்லை.",
    "post.editHistory.title": "திருத்த வரலாறு",
    "search.clearQuery": "தேடலை அழி"
  },
  uk: {
    "common.goBack": "Назад",
    "home.composer.characterCountAria":
      "{count} з {max} символів, залишилось {remaining}",
    "home.composer.emojiCategories.activities": "Діяльність",
    "home.composer.emojiCategories.animalsNature": "Тварини та природа",
    "home.composer.emojiCategories.flags": "Прапори",
    "home.composer.emojiCategories.foodDrink": "Їжа та напої",
    "home.composer.emojiCategories.objects": "Об'єкти",
    "home.composer.emojiCategories.recent": "Нещодавні",
    "home.composer.emojiCategories.smileysPeople": "Смайли та люди",
    "home.composer.emojiCategories.symbols": "Символи",
    "home.composer.emojiCategories.travelPlaces": "Подорожі та місця",
    "home.highlightsListUpdated": "Список оновлено",
    "home.highlightsListUpdatedShowAria": "Показати оновлені хайлайти",
    "post.actions.reactionAddFailed": "Не вдалося додати реакцію",
    "post.actions.reactionUndoFailed": "Не вдалося скасувати реакцію",
    "post.editHistory.empty": "Історія редагування недоступна.",
    "post.editHistory.failedToLoad":
      "Не вдалося завантажити історію редагування",
    "post.editHistory.noContent": "У цій версії немає текстового вмісту.",
    "post.editHistory.title": "Історія редагування",
    "search.clearQuery": "Очистити пошук"
  },
  vi: {
    "common.goBack": "Quay lại",
    "home.composer.characterCountAria":
      "{count}/{max} ký tự, còn lại {remaining}",
    "home.composer.emojiCategories.activities": "Hoạt động",
    "home.composer.emojiCategories.animalsNature": "Động vật và thiên nhiên",
    "home.composer.emojiCategories.flags": "Cờ",
    "home.composer.emojiCategories.foodDrink": "Đồ ăn và thức uống",
    "home.composer.emojiCategories.objects": "Đồ vật",
    "home.composer.emojiCategories.recent": "Gần đây",
    "home.composer.emojiCategories.smileysPeople":
      "Biểu tượng cảm xúc và người",
    "home.composer.emojiCategories.symbols": "Ký hiệu",
    "home.composer.emojiCategories.travelPlaces": "Du lịch và địa điểm",
    "home.highlightsListUpdated": "Danh sách đã cập nhật",
    "home.highlightsListUpdatedShowAria":
      "Hiển thị nội dung nổi bật đã cập nhật",
    "post.actions.reactionAddFailed": "Không thể thêm phản ứng",
    "post.actions.reactionUndoFailed": "Không thể hoàn tác phản ứng",
    "post.editHistory.empty": "Không có lịch sử chỉnh sửa.",
    "post.editHistory.failedToLoad": "Không thể tải lịch sử chỉnh sửa",
    "post.editHistory.noContent":
      "Không có nội dung văn bản trong phiên bản này.",
    "post.editHistory.title": "Lịch sử chỉnh sửa",
    "search.clearQuery": "Xóa tìm kiếm"
  },
  zh: {
    "common.goBack": "返回",
    "home.composer.characterCountAria":
      "已输入 {count}/{max} 个字符，剩余 {remaining}",
    "home.composer.emojiCategories.activities": "活动",
    "home.composer.emojiCategories.animalsNature": "动物和自然",
    "home.composer.emojiCategories.flags": "旗帜",
    "home.composer.emojiCategories.foodDrink": "食物和饮料",
    "home.composer.emojiCategories.objects": "物品",
    "home.composer.emojiCategories.recent": "最近",
    "home.composer.emojiCategories.smileysPeople": "表情和人物",
    "home.composer.emojiCategories.symbols": "符号",
    "home.composer.emojiCategories.travelPlaces": "旅行和地点",
    "home.highlightsListUpdated": "列表已更新",
    "home.highlightsListUpdatedShowAria": "显示更新的精选",
    "post.actions.reactionAddFailed": "无法添加反应",
    "post.actions.reactionUndoFailed": "无法撤销反应",
    "post.editHistory.empty": "暂无编辑历史。",
    "post.editHistory.failedToLoad": "无法加载编辑历史",
    "post.editHistory.noContent": "此版本没有文本内容。",
    "post.editHistory.title": "编辑历史",
    "search.clearQuery": "清除搜索"
  }
};

for (const [locale, extras] of Object.entries(extraByLocale)) {
  const filePath = path.join(overridesDir, `${locale}.json`);
  const current = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const merged = { ...current, ...extras };
  fs.writeFileSync(filePath, `${JSON.stringify(merged, null, 2)}\n`);
  console.log(`${locale}: patched ${Object.keys(extras).length} keys`);
}
