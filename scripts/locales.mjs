/** Writes src/_locales from one table, so each language has each text. */
import { mkdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const folders = ["en", "es", "pt_BR", "fr", "de", "ru", "ar", "hi", "id", "ja", "zh_CN"];

/** @type {Record<string, string[]>} One text in the order of `folders`. $1 is the name of a site. */
const TEXTS = {
  name: folders.map(() => "onthisdevice: file tools without upload"),
  title: folders.map(() => "onthisdevice"),
  description: [
    "Right-click an image, PDF or text to compress, convert or redact it on your own device. No upload, no account.",
    "Haz clic derecho en una imagen, un PDF o un texto para comprimirlo, convertirlo o censurarlo en tu dispositivo. Sin subidas.",
    "Clique com o botão direito em uma imagem, PDF ou texto para comprimir, converter ou censurar no seu dispositivo. Sem envio.",
    "Clic droit sur une image, un PDF ou un texte pour le compresser, le convertir ou le caviarder sur votre appareil. Sans envoi.",
    "Rechtsklick auf Bild, PDF oder Text: auf dem eigenen Gerät komprimieren, umwandeln oder schwärzen. Ohne Upload und Konto.",
    "Нажмите правой кнопкой на картинку, PDF или текст: сжатие, конвертация и скрытие данных на вашем устройстве. Без загрузки.",
    "انقر بالزر الأيمن على صورة أو ملف PDF أو نص لضغطه أو تحويله أو حجب بياناته على جهازك. من دون رفع ومن دون حساب.",
    "इमेज, PDF या टेक्स्ट पर राइट-क्लिक करें और उसे अपने डिवाइस पर कंप्रेस, कन्वर्ट या रिडैक्ट करें। न अपलोड, न अकाउंट।",
    "Klik kanan gambar, PDF, atau teks untuk mengompres, mengonversi, atau menyensornya di perangkat Anda. Tanpa unggah.",
    "画像、PDF、テキストを右クリックして、お使いのデバイス上で圧縮、変換、墨消し。アップロードもアカウントも不要です。",
    "右键点击图片、PDF 或文本，在你自己的设备上压缩、转换或遮盖。无需上传，无需账户。",
  ],
  imageAny: ["Choose a tool for this image", "Elegir una herramienta para esta imagen", "Escolher uma ferramenta para esta imagem", "Choisir un outil pour cette image", "Tool für dieses Bild auswählen", "Выбрать инструмент для картинки", "اختيار أداة لهذه الصورة", "इस इमेज के लिए टूल चुनें", "Pilih alat untuk gambar ini", "この画像に使うツールを選択", "为此图片选择工具"],
  imageCompress: ["Compress this image", "Comprimir esta imagen", "Comprimir esta imagem", "Compresser cette image", "Bild komprimieren", "Сжать картинку", "ضغط هذه الصورة", "इस इमेज को कंप्रेस करें", "Kompres gambar ini", "この画像を圧縮", "压缩此图片"],
  imageBackground: ["Remove the background", "Quitar el fondo", "Remover o fundo", "Supprimer l’arrière-plan", "Hintergrund entfernen", "Удалить фон", "إزالة الخلفية", "बैकग्राउंड हटाएँ", "Hapus latar belakang", "背景を削除", "移除背景"],
  imageConvert: ["Convert to another format", "Convertir a otro formato", "Converter para outro formato", "Convertir dans un autre format", "In ein anderes Format umwandeln", "Конвертировать в другой формат", "التحويل إلى صيغة أخرى", "दूसरे फ़ॉर्मैट में बदलें", "Konversi ke format lain", "別の形式に変換", "转换为其他格式"],
  imageCensor: ["Hide parts of this image", "Ocultar partes de esta imagen", "Ocultar partes desta imagem", "Masquer des parties de cette image", "Teile des Bildes verdecken", "Скрыть части картинки", "إخفاء أجزاء من هذه الصورة", "इस इमेज के हिस्से छिपाएँ", "Sembunyikan bagian gambar ini", "この画像の一部を隠す", "遮盖此图片的部分内容"],
  imageRead: ["Read the text in this image", "Leer el texto de esta imagen", "Ler o texto desta imagem", "Lire le texte de cette image", "Text im Bild erkennen", "Распознать текст на картинке", "قراءة النص في هذه الصورة", "इस इमेज का टेक्स्ट पढ़ें", "Baca teks di gambar ini", "この画像の文字を読み取る", "识别此图片中的文字"],
  linkAny: ["Open the linked file in a tool", "Abrir el archivo enlazado en una herramienta", "Abrir o arquivo do link em uma ferramenta", "Ouvrir le fichier lié dans un outil", "Verlinkte Datei in einem Tool öffnen", "Открыть файл по ссылке в инструменте", "فتح الملف المرتبط في أداة", "लिंक की फ़ाइल को टूल में खोलें", "Buka file tertaut di alat", "リンク先のファイルをツールで開く", "在工具中打开链接的文件"],
  selectionRedact: ["Hide personal data in this text", "Ocultar datos personales en este texto", "Ocultar dados pessoais neste texto", "Masquer les données personnelles de ce texte", "Persönliche Daten im Text schwärzen", "Скрыть личные данные в тексте", "إخفاء البيانات الشخصية في هذا النص", "इस टेक्स्ट से निजी डेटा छिपाएँ", "Sembunyikan data pribadi di teks ini", "このテキストの個人情報を隠す", "遮盖此文本中的个人数据"],
  screenshot: ["Screenshot this page and redact it", "Capturar esta página y censurarla", "Capturar esta página e censurar", "Capturer cette page et la caviarder", "Screenshot der Seite schwärzen", "Сделать снимок страницы и скрыть данные", "التقاط لقطة لهذه الصفحة وحجب بياناتها", "इस पेज का स्क्रीनशॉट लेकर रिडैक्ट करें", "Ambil tangkapan layar halaman ini dan sensor", "このページを撮影して墨消し", "截取此页面并遮盖"],
  thisFile: ["Open this file in a tool", "Abrir este archivo en una herramienta", "Abrir este arquivo em uma ferramenta", "Ouvrir ce fichier dans un outil", "Diese Datei in einem Tool öffnen", "Открыть этот файл в инструменте", "فتح هذا الملف في أداة", "इस फ़ाइल को टूल में खोलें", "Buka file ini di alat", "このファイルをツールで開く", "在工具中打开此文件"],
  search: ["Search tools", "Buscar herramientas", "Buscar ferramentas", "Rechercher un outil", "Tools suchen", "Поиск инструментов", "البحث عن أداة", "टूल खोजें", "Cari alat", "ツールを検索", "搜索工具"],
  nothing: ["No tool has these words.", "Ninguna herramienta tiene estas palabras.", "Nenhuma ferramenta tem essas palavras.", "Aucun outil ne contient ces mots.", "Kein Tool enthält diese Wörter.", "Нет инструментов с такими словами.", "لا توجد أداة بهذه الكلمات.", "इन शब्दों वाला कोई टूल नहीं है।", "Tidak ada alat dengan kata-kata ini.", "この語句に合うツールはありません。", "没有包含这些词的工具。"],
  offline: ["The list of tools did not load. Check your connection.", "La lista de herramientas no se cargó. Comprueba tu conexión.", "A lista de ferramentas não carregou. Verifique sua conexão.", "La liste des outils ne s’est pas chargée. Vérifiez votre connexion.", "Die Tool-Liste wurde nicht geladen. Prüfen Sie Ihre Verbindung.", "Список инструментов не загрузился. Проверьте соединение.", "لم يتم تحميل قائمة الأدوات. تحقق من الاتصال.", "टूल की सूची लोड नहीं हुई। अपना कनेक्शन जाँचें।", "Daftar alat tidak dimuat. Periksa koneksi Anda.", "ツールの一覧を読み込めませんでした。接続を確認してください。", "工具列表未能加载。请检查网络连接。"],
  accessTitle: ["Allow access to $1?", "¿Permitir el acceso a $1?", "Permitir o acesso a $1?", "Autoriser l’accès à $1 ?", "Zugriff auf $1 erlauben?", "Разрешить доступ к $1?", "هل تسمح بالوصول إلى $1؟", "$1 का एक्सेस दें?", "Izinkan akses ke $1?", "$1 へのアクセスを許可しますか？", "允许访问 $1？"],
  accessReason: [
    "This site does not let the page read the file. With your permission, the extension reads it and gives it to the tool in your browser. It is not uploaded.",
    "Este sitio no deja que la página lea el archivo. Con tu permiso, la extensión lo lee y se lo da a la herramienta en tu navegador. No se sube.",
    "Este site não deixa a página ler o arquivo. Com a sua permissão, a extensão o lê e o entrega à ferramenta no seu navegador. Ele não é enviado.",
    "Ce site ne laisse pas la page lire le fichier. Avec votre accord, l’extension le lit et le donne à l’outil dans votre navigateur. Il n’est pas envoyé.",
    "Diese Website lässt die Seite die Datei nicht lesen. Mit Ihrer Erlaubnis liest die Erweiterung sie und gibt sie dem Tool in Ihrem Browser. Sie wird nicht hochgeladen.",
    "Этот сайт не даёт странице прочитать файл. С вашего разрешения расширение прочитает его и передаст инструменту в браузере. Файл никуда не загружается.",
    "لا يسمح هذا الموقع للصفحة بقراءة الملف. بإذنك، تقرؤه الإضافة وتعطيه للأداة داخل متصفحك. لا يتم رفعه.",
    "यह साइट पेज को फ़ाइल पढ़ने नहीं देती। आपकी अनुमति से एक्सटेंशन उसे पढ़ता है और आपके ब्राउज़र में टूल को देता है। फ़ाइल अपलोड नहीं होती।",
    "Situs ini tidak mengizinkan halaman membaca file. Dengan izin Anda, ekstensi membacanya dan memberikannya ke alat di browser Anda. File tidak diunggah.",
    "このサイトでは、ページからファイルを読み取れません。許可すると、拡張機能がファイルを読み取り、ブラウザ内のツールに渡します。アップロードはされません。",
    "此网站不允许页面读取该文件。经你允许后，扩展会读取文件并交给浏览器中的工具。文件不会上传。",
  ],
  allow: ["Allow and open the file", "Permitir y abrir el archivo", "Permitir e abrir o arquivo", "Autoriser et ouvrir le fichier", "Erlauben und Datei öffnen", "Разрешить и открыть файл", "السماح وفتح الملف", "अनुमति दें और फ़ाइल खोलें", "Izinkan dan buka file", "許可してファイルを開く", "允许并打开文件"],
  cannotRead: ["The extension cannot read this.", "La extensión no puede leer esto.", "A extensão não consegue ler isto.", "L’extension ne peut pas lire ceci.", "Die Erweiterung kann das nicht lesen.", "Расширение не может это прочитать.", "لا يمكن للإضافة قراءة هذا.", "एक्सटेंशन इसे नहीं पढ़ सकता।", "Ekstensi tidak dapat membacanya.", "拡張機能はこれを読み取れません。", "扩展无法读取此内容。"],
  tooLarge: ["The file is larger than 40 MB.", "El archivo ocupa más de 40 MB.", "O arquivo tem mais de 40 MB.", "Le fichier dépasse 40 Mo.", "Die Datei ist größer als 40 MB.", "Файл больше 40 МБ.", "حجم الملف أكبر من 40 ميغابايت.", "फ़ाइल 40 MB से बड़ी है।", "File lebih besar dari 40 MB.", "ファイルが 40 MB を超えています。", "文件大于 40 MB。"],
  saveFirst: ["Save the file, then drop it on onthisdevice.com.", "Guarda el archivo y suéltalo en onthisdevice.com.", "Salve o arquivo e solte-o em onthisdevice.com.", "Enregistrez le fichier, puis déposez-le sur onthisdevice.com.", "Speichern Sie die Datei und ziehen Sie sie auf onthisdevice.com.", "Сохраните файл и перетащите его на onthisdevice.com.", "احفظ الملف ثم أفلته في onthisdevice.com.", "फ़ाइल सेव करें, फिर उसे onthisdevice.com पर छोड़ें।", "Simpan file, lalu letakkan di onthisdevice.com.", "ファイルを保存してから、onthisdevice.com にドロップしてください。", "先保存文件，再将其拖放到 onthisdevice.com。"],
};

const root = fileURLToPath(new URL("../src/_locales/", import.meta.url));
await rm(root, { recursive: true, force: true });
for (const [i, folder] of folders.entries()) {
  /** @type {Record<string, { message: string }>} */
  const messages = {};
  for (const [key, list] of Object.entries(TEXTS)) {
    if (list.length !== folders.length || list.some((t) => !t)) throw new Error(`${key} needs ${folders.length} texts`);
    messages[key] = { message: list[i] };
  }
  if (messages.description.message.length > 132) throw new Error(`description in ${folder} is ${messages.description.message.length} characters, the limit is 132`);
  await mkdir(root + folder, { recursive: true });
  await writeFile(`${root}${folder}/messages.json`, `${JSON.stringify(messages, null, 2)}\n`);
}
