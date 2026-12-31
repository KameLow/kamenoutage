/* ==========================================================
   INFORMATION.js : お知らせの記事データ
   記事を追加するときは、下の配列に { ... } を1つ足すだけです。
   ・id       : 記事ごとに重複しない英数字（詳細ページのURLに使われます）
   ・date     : 2026-10-10 の形式（一覧は日付の新しい順に自動で並びます）
   ・category : 自由に付けられます（絞り込みの選択肢に自動で出ます）
   ・body     : 本文。1要素 = 1ブロックで、上から順に表示されます。次の書き方ができます
        "文章"                       … 段落になります（文章中の https:// で始まるURLは自動でリンクになります。
                                       [表示名](https://…) と書くと、表示名のリンクになります）
        { img: "images/information/xxx.webp", caption: "説明", alt: "代替テキスト", full: "拡大用の画像" }
                                     … 画像（クリックで拡大。caption・alt・full は省略できます）
        { url: "https://…", label: "リンクの表示名", text: "リンクの横の補足" }
                                     … ボタンのリンク（label・text は省略できます）
        画像は images/information フォルダに置きます
   ・url      : 外部サイトの記事のURL（noteやブログなど）。書くと「外部サイト」と表示され、
                タイトルをクリックすると外部の記事が新しいタブで開きます（body は不要です）
   ・site     : 外部サイトの名前（例："note"）。書かなければURLのドメイン名が表示されます
   ========================================================== */
/* Informationページの説明文（1要素 = 1段落） */
const INFORMATION_DESCRIPTION = [
  "新刊やイベント参加、お仕事の受付など、活動に関するお知らせをまとめています。",
  ""
];

const INFORMATION = [
  {
    id: "20261231_01",
    date: "2026-12-31",
    category: "FANBOX",
    title: "12月が終わる…？",
    url: "https://kamelow.fanbox.cc/posts/13200843",
    site: "FANBOX"
  },
  {
    id: "20261130_01",
    date: "2026-11-30",
    category: "FANBOX",
    title: "11月が終わる…？",
    url: "https://kamelow.fanbox.cc/posts/13023307",
    site: "FANBOX"
  },
  {
    id: "20261031_01",
    date: "2026-10-31",
    category: "FANBOX",
    title: "10月が終わる…？",
    url: "https://kamelow.fanbox.cc/posts/12850429",
    site: "FANBOX"
  },
  {
    id: "20261023_01",
    date: "2026-10-23",
    category: "お知らせ",
    title: "ホームページ作りました！",
    body: [
      "おこがましくもホームページを作らせていただきました。",
      "イラストやイベント等の最新情報はこちらに載せていこうと思います。"
    ]
  },
  {
    id: "20261015_01",
    date: "2026-10-15",
    category: "イベント",
    title: "九州コミティア11に申し込みました！",
    body: [
      "2027年3月28日に北九州メッセで開催される[九州コミティア11](https://www.q-comitia.com/event/11_2027/)に申し込みました！",
      { img: "images/events/20270328_QCOMITIA11.jpg", caption: "サークルカット" },
      "新刊はアイドル×百合本を予定しています。",
      "よろしくお願いします！"
    ]
  },
  {
    id: "20260930_01",
    date: "2026-09-30",
    category: "FANBOX",
    title: "9月が終わる…？",
    url: "https://kamelow.fanbox.cc/posts/12685968",
    site: "FANBOX"
  }
];
