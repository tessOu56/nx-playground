# External exhibition fixtures (category A)

Official event pages used for `libs/api-fixtures/src/events.json`. Dates are UTC ISO start/end in the fixture; verify local opening hours on the linked page.

**Venue opening rules** (weekly closed days + venue-wide closure windows) live in `src/catalog/venue-schedules.ts` and are merged in `loadFixtureEvents()`. Only sources with `visitSchedule.hoursConfirmed: true` participate in `visitMode=open_that_day`; others remain `summaryOnly` until a template is added.

| id | title | official URL | verified date |
| --- | --- | --- | --- |
| event_ext_tfam_ispy_love | I Spy Love，發現愛 | https://www.tfam.museum/Exhibition/Exhibition_Special.aspx?ddlLang=zh-tw&id=816 | 2026-10-03 … 2027-02-21 |
| event_ext_tfam_skmt | 坂本龍一︱觀音．聽時 | https://www.tfam.museum/Exhibition/Exhibition_Special.aspx?ddlLang=zh-tw&id=817 | 2026-10-31 … 2027-03-14 |
| event_ext_tfam_wang_voyager | 王雅慧：旅行者 | https://www.tfam.museum/Exhibition/Exhibition_Special.aspx?ddlLang=zh-tw&id=813 | 2026-09-12 … 2027-01-03 |
| event_ext_tfam_taa2026 | 2026臺北美術獎 | https://www.tfam.museum/Exhibition/Exhibition_Special.aspx?ddlLang=zh-tw&id=818 | 2026-10-24 … 2027-02-14 |
| event_ext_huashan_invisible_measure | 《看不見的刻度》 | https://www.huashan1914.com/exhibition/%E7%9C%8B%E4%B8%8D%E8%A6%8B%E7%9A%84%E5%88%BB%E5%BA%A6%E5%B1%95 | 2026-10-30 … 2027-01-12 |
| event_ext_huashan_odash2027 | 《好事成群》大石曉規 2027 新春個展 | https://www.donnaart.com.tw/fair_show.php?fair_id=717&lc=tc | 2026-12-30 … 2027-02-21 |
| event_ext_songshan_golden_pin | 2026 金點設計展 | https://www.songshanculturalpark.org/exhibition/activity/ef7b55b4-2233-4615-91d4-52b85290628a | 2026-11-17 … 2027-04-25 |
| event_ext_songshan_life_era_vr | 《生命的紀元》VR 沉浸探險 | https://www.songshanculturalpark.org/exhibition/activity/840b0803-826e-407f-bd62-8447b51cf9c2 | 2027-01-01 … 2027-06-30 |
| event_ext_songshan_art_window | 藝術窗框計畫｜海潮如息：水、土地與我們 | https://www.songshanculturalpark.org/exhibition/activity/0a51550c-418c-462f-8f38-c795418625b5 | 2026-11-06 … 2027-01-03 |
| event_ext_songshan_hsi_italia | High Street Italia Taipei（巧有義思） | https://www.songshanculturalpark.org/exhibition/activity/91589122-0101-4317-aa46-83fd9766ee1c | 2026-10-17 … 2027-03-26 |
| event_ext_huashan_jimmy_heads | 《與幾米頭碰頭》全境式沉浸互動展 | https://www.huashan1914.com/exhibition/%E3%80%8A%E8%88%87%E5%B9%BE%E7%B1%B3%E9%A0%AD%E7%A2%B0%E9%A0%AD%E3%80%8B%E5%85%A8%E5%A2%83%E5%BC%8F%E6%B2%89%E6%B5%B8%E4%BA%92%E5%8B%95%E5%B1%95 | 2026-12-24 … 2027-02-14 |
| event_ext_songshan_gakuensai2027 | 2027 松山文創學園祭 | https://www.songshanculturalpark.org/gallery/1786935902_5b255b9f558ebe1d644e.pdf | 2027-05-05 … 2027-06-15 |
| event_ext_huashan_finding_vincent | 尋找梵谷：SVR 實境探索之旅 | https://www.huashan1914.com/exhibition/%E5%B0%8B%E6%89%BE%E6%A2%B5%E8%B0%B7%EF%BC%9ASVR%E5%AF%A6%E5%A2%83%E6%8E%A2%E7%B4%A2%E4%B9%8B%E6%97%85%20%20Finding%20Vincent%20SVR | 2026-12-24 … 2027-04-06 |
| event_ext_nact_shojo_manga | 少女漫画・インフィニティ 萩尾望都×山岸凉子×大和和紀 三人展（少女漫畫無限：三人聯展） | https://www.nact.jp/exhibition_special/2026/shojomanga/ | 2026-10-28 … 2027-02-08 |
| event_ext_mori_mariko_sansan | 森万里子：燦燦（さんさん）（森萬里子：燦燦） | https://www.mori.art.museum/jp/exhibitions/marikomori/ | 2026-10-31 … 2027-03-28 |
| event_ext_teien_lithuania_craft | 愛を紡ぎ、祈りを刻む―リトアニアの手仕事―（編織愛、刻畫祈願—立陶宛手作） | https://www.teien-art-museum.ne.jp/exhibition/270116-0328_lithuania/ | 2027-01-16 … 2027-03-28 |
| event_ext_nact_diva | ディーヴァ展（Diva 展） | https://nact.jp/exhibition_special/2027/diva2027/ | 2027-03-24 … 2027-07-19 |
| event_ext_nact_20th_anniversary | 国立新美術館 開館20周年記念展（仮称）（開館20週年紀念展） | https://www.nact.jp/pr/media/Exhibition2027_Ja.pdf | 2027-04-21 … 2027-07-26 |
| event_ext_mori_play | 世界はあそびでできている：アート・子ども・社会（世界由遊戲構成：藝術・兒童・社會） | https://www.mori.art.museum/jp/exhibitions/play/ | 2027-04-29 … 2027-06-23 |
| event_ext_mot_haacke | ハンス・ハーケ：インフォメーション・フロー（漢斯・哈克：資訊流） | https://www.mot-art-museum.jp/exhibitions/Haacke/ | 2027-02-06 … 2027-05-16 |
| event_ext_mot_sunpride | スペクトロシンセシスⅤ｜ならば、発明せよ（光譜合成Ⅴ｜那麼，發明吧） | https://www.mot-art-museum.jp/exhibitions/SUNPRIDE/ | 2027-02-06 … 2027-05-16 |
| event_ext_mot_annual_2027 | MOTアニュアル2027　身を通す（MOT 年度展：經身而行） | https://www.mot-art-museum.jp/exhibitions/mot-annual-2026/ | 2027-02-20 … 2027-05-30 |
| event_ext_2121_hojoki | 方丈記に学ぶ –生きるを編み直す小さな建築–（從方丈記學習—編織生活的小型建築） | https://www.2121designsight.jp/program/hojoki/ | 2026-08-28 … 2027-01-11 |
| event_ext_2121_time | 時間展（時間展） | https://2121designsight.jp/program/time/ | 2027-02-05 … 2027-05-23 |
| event_ext_2121_suzu | 珠洲のこと — 中世・奥能登のやきもの（珠洲之事—中世奧能登陶瓷） | https://www.2121designsight.jp/gallery3/suzu/ | 2026-12-19 … 2027-01-11 |
