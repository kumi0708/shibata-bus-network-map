# 新発田バスネットワークマップ

[地図を開く](https://kumi0708.github.io/shibata-bus-network-map/) ｜ [English](README.en.md)

新発田の市街地循環バス「あやめバス」で、**どこから乗り、どこで降りるか**を停留所の地図と一覧から調べられます。初期表示は新発田駅周辺です。

![PC：新発田駅から新発田城址公園までの路線候補](docs/images/desktop-v1.webp)

## 使い方

1. **停留所を探す**：地図・停留所名・現在地から選択。現在地は許可を求め、掲載停留所を直線距離の近い順に並べます。
2. **路線を比べる**：「例：新発田駅 → 城址公園」で、内回り・外回りと停留所の順番を確認できます。色に加え、方向と愛称を表示します。
3. **発車予定を見る**：乗車停留所と日付で切り替え。日本時間と祝日を使い、当日は次の時刻を強調します。

![スマホ：近くの停留所とあやめバスの検索](docs/images/mobile-v1.webp)

## データと注意点

- 対象：あやめバス4方面（中央・東西の内回りと外回り）。[新発田市の公式時刻表](https://www.city.shibata.lg.jp/kurashi/kotsu/bus/ayame/1001437.html)の2026年4月1日改正、平日と土日祝。運行後の行き先を示す記号は公式表をご確認ください。
- 公開停留所名68件のうち、座標が照合できた44件を地図に掲載。座標は[国土数値情報 バス停留所 P11 2022年版](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-P11-2022.html)（国土交通省、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)）を選別・丸め処理。2026年に移設された停留所など、位置を確認できないものは一覧と時刻のみ。ピンは乗り場の正確な位置や道路のどちら側かを示すものではありません。
- 線は位置が確認できた連続停留所をつないだ**概略線**で、道路上の実走行軌跡ではありません。正式な経路は[市の路線図](https://www.city.shibata.lg.jp/kurashi/kotsu/bus/ayame/1001436.html)へ。
- 乗り方は停留所順からの候補です。一部の便は停留所を通過するため、表示の発車時刻と降車停留所を便単位で紐付けていません。新発田駅をまたぐ乗り継ぎ・通し乗車は提案しません。
- 実車位置・遅延・運休・年末年始や臨時ダイヤは扱いません。[市の運行変更案内](https://www.city.shibata.lg.jp/kurashi/kotsu/bus/1024502.html)を確認してください。祝日判定：[内閣府](https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html)。背景：[地理院タイル](https://maps.gsi.go.jp/)（淡色地図）。Leafletのライセンスは `vendor/leaflet/LICENSE-Leaflet.txt`。
- 位置情報は押したときだけ取得。アプリは端末の現在地を保存・送信しません。地図を移動すると背景タイルの提供元に表示範囲のタイルをリクエストします。

## ローカル実行・検証

```sh
python -m http.server 8000  # http://localhost:8000
node --test scripts/test.mjs
python scripts/build-data.py  # 公開元を取得し data/network.json を再生成
```

署名やAPIキーは不要。静的HTML/CSS/JavaScriptとLeaflet。データ変換はPython標準ライブラリのみ。
