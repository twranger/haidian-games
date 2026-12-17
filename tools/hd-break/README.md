# hd-break.js 怎麼產生

```
npm i budoux@0.7.0 esbuild@0.24.0
npx esbuild entry.js --bundle --minify --format=iife --platform=browser --outfile=../../hd-break.js
```

（entry.js 裡的 `./node_modules/...` 路徑以這個資料夾為準。打包後在檔案第一行補回授權註解。）
BudouX：Apache License 2.0，© Google LLC。
