# 十三支計分

給一起打十三支的朋友用的計分網頁。每人用自己的手機填結果，分數即時同步，最後列出誰要付誰多少。

- 房主開房間後傳邀請連結，其他人打開就能加入。
- 房主可以改規則、換下一局、改舊局、替任何人填。其他人只能填自己這一局的結果。
- 自己看牌型，網頁只負責記錄。

## 同步方式

每支手機都存有完整紀錄，更新經由公開的 MQTT 中繼站（EMQX、HiveMQ、Mosquitto）轉送，內容以房號加密。房主的操作有數位簽章，其他手機會驗證。公開中繼站不保證穩定，所以同時使用三個。

## 修改

原始碼在 `src/`，改完執行 `node src/build.mjs` 產生 `index.html`。QR Code 使用 [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator)（MIT）。
