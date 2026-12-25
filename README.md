# 多益 600 複習

手機用的多益複習工具（PWA）。進度只存在手機瀏覽器裡，沒有帳號，也不會上傳。

目前完成階段 1：首次設定、單字卡（150 個）、Part 5（60 題）、今日清單、錯題重現、離線使用。規格見 `SPEC.md`，取捨見 `DECISIONS.md`。

## 本機啟動

需要 Node.js 24 以上。這台 Mac 的 Node 裝在 `~/.local/node`，沒有加入系統路徑，開新的終端機時先執行：

```bash
export PATH="$HOME/.local/node/bin:$PATH"
```

安裝套件與啟動：

```bash
npm install
```

```bash
npm run dev
```

想先用手機看畫面，讓手機與電腦連同一個 Wi-Fi，改用下面的指令，再用手機開啟它顯示的 Network 網址。這種方式沒有 HTTPS，不能離線，進度也不會帶到正式網址。

```bash
npm run dev -- --host
```

## 檢查

| 指令 | 用途 |
|---|---|
| `npm run validate` | 題庫格式檢查 |
| `npm run typecheck` | 型別檢查 |
| `npm test` | 演算法單元測試 |
| `npm run build` | 建置，會先檢查題庫 |
| `npm run test:e2e` | 手機尺寸流程測試，需先建置，使用電腦上的 Chrome |
| `npm run blind -- 1` | 產生盲測題目 `blind/questions-1.json` |
| `npm run blind:compare -- 1` | 比對 `blind/answers-1.json` |

題庫 ID 發布後不可更改或重複使用，否則會弄壞進度。

## 部署到 GitHub Pages

1. 在 GitHub 建立 repo，把專案推到 `main` 分支。免費帳號的 Pages 需要公開 repo。
2. 到 repo 的 Settings → Pages，Source 選「GitHub Actions」。
3. 之後每次推送到 `main` 都會自動檢查並部署，網址是 `https://<帳號>.github.io/<repo 名稱>/`。

## 加到手機主畫面

請先加到主畫面，再從主畫面開啟並完成首次設定。iPhone 上 Safari 與主畫面 App 的進度是分開的。

- **iPhone**：用 Safari 開啟網址 → 分享 → 加入主畫面 → 加入。
- **Android**：用 Chrome 開啟網址 → 右上角選單 → 加到主畫面 → 安裝。

第一次請在有網路時開啟並等幾秒，之後就能離線使用。移除 App 或清除瀏覽資料會刪掉進度；匯出備份功能在階段 3 加入。
