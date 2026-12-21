# Komatta（困った）

**日本で困ったら、一行打つだけ。**
いま開くべきサービスを一つに決めて、その先まで手伝う。
Type one line about your problem in Japan. We pick the one service that solves it, then help you after the link.

ShipLab Hackathon 2026（テーマ「2026」）提出作品。

- **公開デモ**：https://japan-decided-app.vercel.app （スマホで開くのがおすすめ。デモモード、下記）
- 紹介動画（78秒）：https://youtu.be/T4ir3cEf0bo

![ホーム・緊急時・近くのゴミ箱・店員に見せる画面](docs/img/screens.png)

## 何をするアプリか

翻訳アプリではありません。困りごとを **正しい既存サービスへ振り分ける** のが中心です。

| 困りごと（入力例） | 行き先 |
|---|---|
| "Don Quijote charged me full tax" | 観光庁の免税制度（2026年11月から「あとで返金」方式） |
| "my friend collapsed and isn't breathing" | AI を待たずに 119 を表示 |
| "where can I throw away this trash" | 地図でコンビニ・駅を探す ＋ 現在地から近いゴミ箱（OpenStreetMap） |
| "where can I leave my suitcase" | Coin Locker Navi（現在地検索） |
| "I need a toilet" | Toilet Search（App Store）、または Google マップ |

カタログは 55 件、うち 41 件にリンクがあります（30 件は公式サイト）。12/21 に追加した 15 件（観光案内所、新幹線、JR パス、バス、遅延証明、予約、チップ、郵便、コインランドリー、交番、地震、写真、充電、荷物預け、「困った」カード）は、学習済みモデルの対象外で、デモの類似検索と一覧から開けます。リンク切れは GitHub Actions が毎日確認します（[.github/workflows/links.yml](.github/workflows/links.yml)）。

### リンクの先まで手伝う
- **この先の手順**：25 枚のカードに「開いたあと何が起きるか」を 2〜4 段で表示
- **標識の読み方**：ゴミの分別表示、コインロッカー、券売機、トイレの操作パネル（「呼出」「非常」は注意表示）
- **うまくいかないとき（Plan B）**：ロッカーが満杯 → 手荷物配送、終電を逃した → タクシーなど 9 件
- **時刻に合わせた案内**：22 時以降は終電、深夜はタクシー、夜間の病院は救急相談窓口
- **店員に見せる日本語**：全画面表示、店員は「はい／いいえ／ありません」をタップで返事し、旅行者には英語で見える
- **自分専用のカード**：ホテル住所・アレルギー・食事制限を端末内にだけ保存し、タクシーや飲食店のカードに自動で入れる
- **電波がなくても**：全カードと SOS 画面をすべて端末に保存（Service Worker）
- **ホーム画面に追加**：Android はワンタップ、iPhone は手順を表示。追加すれば電波がなくても一瞬で開く
- **選べる項目**：アレルギー 28 品目（日本の表示義務・推奨品目）、食事制限 7 種、店員の返事 8 種
- **4 言語**：英語・簡体字・繁体字・韓国語（中国語・韓国語の訳はネイティブの確認前）

## 仕組み

```
一行の入力
 ├─ ① 固定ルール層（正規表現）… 命の危険・暴力・地震を検知したら 119 / 110 を即表示
 ├─ ② ルーター … Adaption で学習した Qwen3-4B（LoRA, 4bit, Ollama）が JSON を1つ返す
 ├─ ③ 検証層 … JSON か / item_id がカタログにあるか / 日本語の一言に数字がないか
 └─ ④ カタログ … カードとして表示。電話番号はコードに固定（モデルには書かせない）
```

### Adaption の使い方
40 の行き先 × 6 つの書き方（plain / broken / indirect / conditional / multi / tricky）で 1,956 件のデータを作り、Adaptive Data で品質評価、AutoScientist で Qwen3-4B-Base の LoRA を探索しました（r=32, α=64, lr=1.5e-4, 4 epoch）。

学習に使っていない 151 件での評価：

| 指標 | 学習前 | **学習後（4bit, デモで使用）** |
|---|---|---|
| 行き先の正解率 | 69% | **93%** |
| 緊急の検出 | 5/10 | **10/10** |
| 2026 年の制度 | 25/30 | **30/30** |
| 応答時間（中央値） | 3.0 s | **1.22 s**（ノート PC） |

詳しくは [docs/SERVICE.md](docs/SERVICE.md)。

### デモモードと本番
公開サイトにはモデルを置いていません。`ROUTER_BASE_URL` が未設定のときは **デモモード** で、学習後モデルの記録済みの回答と簡単な類似検索で答えます（画面上部に表示）。発表ではノート PC の Ollama につないで、学習後のモデルが実際に答えます。状態は `/api/health` で確認できます。

## プライバシー
アカウントなし。ルーターに渡すのは一行の文と端末の時刻だけ。位置情報は「Bins near me」を押したときだけ、その 1 回の検索のために OpenStreetMap へ送ります。ホテル住所とアレルギーは端末内にだけ保存します。

## 動かす

```bash
cd web
npm install
DEMO_MODE=on npm run dev          # モデルなし（デモモード）
```

学習後モデルを Ollama で動かす手順は [RUN.md](RUN.md)。確認用のスクリプト：

```bash
node web/scripts/smoke.mjs http://localhost:3123   # 主要な操作 12 本（オフライン含む）
node scripts/demo_day_check.mjs                   # 発表前：本物の AI につながっているか
node scripts/check_links.mjs                      # カタログのリンク確認
```

## 構成
- `web/` … Next.js 16 / React 19 / Tailwind v4 のアプリ（Vercel 東京リージョン）
- `data/` … カタログ、学習・評価データ、結果
- `ollama/` … Modelfile とチャットテンプレート
- `scripts/` … データ生成・評価・リンク確認
- `docs/` … サービス説明、動画台本、スクリーンショット
