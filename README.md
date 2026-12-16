# 新潟県バスネットワークマップ

[地図を開く](https://kumi0708.github.io/shibata-bus-network-map/) ｜ [English](README.en.md)

**初期表示は新発田市のあやめバス**。上部の「市町村を切り替え」から、新潟県全体や新潟市・長岡市・佐渡市など30市町村の停留所と路線に移れます。

![PC：新発田駅から新発田城址公園までの路線候補](docs/images/ayame-default-v2.webp)

## 新潟県全体・市町村別

![県全体：市町村ごとの停留所件数と事業者別の路線](docs/images/prefecture-overview-v2.webp)

- 県全体を俯瞰し、番号を押すか、上部の一覧で市町村を選択。新潟市を含む30市町村の**停留所8,653件**を収録しています。同じ停留所名でも、場所・事業者が別の場合は別件です。
- 停留所名・掲載路線名・事業者で絞り込み。地図や一覧で停留所を選ぶと掲載路線を確認できます。現在地を許可すると直線距離順に表示します。
- 県の画面は**2022年度版の路線・停留所**で、現在の営業状況や時刻は保証しません。新潟市画面などから各公式情報を開けます。

![スマホ：新潟市の停留所を検索](docs/images/niigata-mobile-v2.webp)

## 新発田市のあやめバス

1. **停留所を探す**：地図・停留所名・現在地から選択。現在地は許可を求め、掲載停留所を直線距離の近い順に並べます。
2. **路線を比べる**：「例：新発田駅 → 城址公園」で、内回り・外回りと停留所の順番を確認できます。色に加え、方向と愛称を表示します。
3. **発車予定を見る**：乗車停留所と日付で切り替え。日本時間と祝日を使い、当日は次の時刻を強調します。

## データと注意点

- **県データ**：[P11 バス停留所](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-P11-2022.html)・[N07 バスルート](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N07-2022.html)の2022年度版および[N03 行政区域](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html)の2026年1月1日版（国土交通省 国土数値情報）を加工。新潟市は区を統合。停留所を位置で市町村に分類し、路線は各市町村内で分割・簡略化し事業者別に色分け。N07の線は個別の停留所に掲載される系統名との厳密な対応付けをしていません。
- **新発田の時刻表**：あやめバス4方面（中央・東西の内回りと外回り）。[新発田市の公式時刻表](https://www.city.shibata.lg.jp/kurashi/kotsu/bus/ayame/1001437.html)の2026年4月1日改正、平日と土日祝。運行後の行き先を示す記号は公式表をご確認ください。
- 公開停留所名68件のうち、座標が照合できた44件を地図に掲載。座標は[国土数値情報 バス停留所 P11 2022年版](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-P11-2022.html)（国土交通省、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)）を選別・丸め処理。2026年に移設された停留所など、位置を確認できないものは一覧と時刻のみ。ピンは乗り場の正確な位置や道路のどちら側かを示すものではありません。
- 線は位置が確認できた連続停留所をつないだ**概略線**で、道路上の実走行軌跡ではありません。正式な経路は[市の路線図](https://www.city.shibata.lg.jp/kurashi/kotsu/bus/ayame/1001436.html)へ。
- 乗り方は停留所順からの候補です。一部の便は停留所を通過するため、表示の発車時刻と降車停留所を便単位で紐付けていません。新発田駅をまたぐ乗り継ぎ・通し乗車は提案しません。
- 実車位置・遅延・一般の臨時変更は取得しません。年末年始は公式表へ誘導し、確認済みの2027年1月10日の3停留所休止のみ反映。[市の運行変更案内](https://www.city.shibata.lg.jp/kurashi/kotsu/bus/1024502.html)を確認してください。祝日判定：[内閣府](https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html)。背景：[地理院タイル](https://maps.gsi.go.jp/)（淡色地図）。Leafletのライセンスは `vendor/leaflet/LICENSE-Leaflet.txt`。
- 位置情報は押したときだけ取得。アプリは端末の現在地を保存・送信しません。地図を移動すると背景タイルの提供元に表示範囲のタイルをリクエストします。

## ローカル実行・検証

```sh
python -m http.server 8000  # http://localhost:8000
node --test scripts/test*.mjs
python scripts/build-data.py         # 新発田の時刻表を再生成
python -m pip install -r scripts/requirements-prefecture.txt
python scripts/build-prefecture.py   # 県の圧縮済み地図データを再生成
```

署名やAPIキーは不要。静的HTML/CSS/JavaScriptとLeaflet。新発田データの変換はPython標準ライブラリのみ、県データの行政区域処理には Shapely を使用。県データは初回切り替え時に読み込みます。
