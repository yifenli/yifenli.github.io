# Liz Li 李奕芬: try her job

https://liz.hauze.site

The same site is also at https://yifenli.github.io and https://yifenli.vercel.app, and every push to `main` updates all three. Put the first one on a CV or in a message: some company networks block github.io.

Every section is a small 3D scene about one real result or one real decision, and the visitor does the work: sweep a messy process into order, fix an AI-made schedule, choose how to retire an old version and see what each choice costs, decide whether an AI-built service may be released. Nobody has to play. After a few seconds each scene shows its result by itself.

Cool light is the product, warm light is people, red means something broke. The facts and the calls are mine. AI did the building. December 2026.

## 專屬連結

在網址後面加公司名和職缺，第一屏會直接寫「給 Appier 的招募團隊」，邀約信也會先填好：

```
https://liz.hauze.site/?to=Appier&role=Senior PM
```

| 想做的事 | 網址 |
| --- | --- |
| 指定語言 | `?lang=zh` 或 `?lang=en` |
| 直接開到某一段 | `#impact`（營收）`#share`（市占）`#roster`（AI 排班）`#summary`（AI 摘要）`#adoption` `#services` `#made` `#career` `#next` `#talk` |
| 分辨從哪裡來的人 | `?from=linkedin`（任何短字都可以） |

可以一起用：`?to=Appier&from=email&lang=en#roster`

## 在 PostHog 看什麼

| 想知道的事 | 看哪些事件 |
| --- | --- |
| 看完首頁，有沒有想深入了解 | `open_case`（`page` 是 home）÷ 首頁的 `$pageview` |
| 案例有沒有讀完 | `read_case` ÷ 案例頁的 `$pageview` |
| 有沒有再看第二篇 | `open_case`（`page` 是某一篇案例）÷ 案例頁的 `$pageview` |
| 有沒有開始評估 | `open_cv` |
| 願不願意推薦給別人 | `forward`，以及網址帶 `from=fwd` 的 `$pageview` |
| 有沒有想聯絡 | `email`（`kind` 是 interview 或 chat）、`open_linkedin` |
| 哪裡不合適 | `not_a_fit`（點選的原因）、`not_a_fit_note`（自己寫的，在 `note` 欄位） |

最後要看的是真的收到幾封邀約，以及其中有幾封是想去的團隊。玩了幾次動畫、停留多久，只能參考。

用專屬連結來的人，每一筆的 `to` 欄位會有公司名，換到案例頁也會跟著。這個網站不記錄個人，所以上面看的是次數的比例，不是同一個人的路徑。

## 要改內容時

- 文字都在 `index.html` 和三個 `case-*.html`，中文和英文寫在一起。
- 數字也畫在 3D 裡。改了營收、家數或每月比例，`lights.js`、`play.js` 裡的同一個數字也要改。
- 遷移案例的三群客戶：40.6% 只用新版，37.4% 用過新版（78% 減 40.6%），22% 從沒用過。
- 經歷的月數會自己往上加，不用改。

## Files

- `lights.js`: the 3D scenes, plain WebGL2 without a library. `play.js`: tabs, decisions and what a visitor can do in each scene. `scenes.js`: which section shows which scene, and where. `contact.js`: the contact box. `roster.js`: the week you can fix on the case page. `common.js`: language, links, counts.
- `stills/`: finished pictures of the same scenes, used only on devices without 3D. The words, tabs and decisions work there too.
- `fonts/`: subsets with only the characters in use. New Chinese characters fall back to the system typeface until the subsets are made again.
- `og.jpg`: the picture shown when the link is shared.
- `posthog/`: posthog-js 1.457.10 (MIT, see `posthog/LICENSE`). No cookies, no personal profiles, no recordings.
- The outline of Taiwan comes from Natural Earth (public domain). The lit places are illustrative.

Events counted: `play` (which scene someone tried), `tab`, `choose` (which option in a decision), `see_work`, `open_case`, `read_case`, `open_cv`, `open_linkedin`, `screening_result` (yes, chat, fwd, no), `email`, `forward`, `not_a_fit`, `not_a_fit_note`, `roster_fix`, `language`, plus page views.
