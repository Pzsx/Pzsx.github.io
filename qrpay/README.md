# QR 송금 (`/qrpay/`)

계좌번호를 QR 코드로 만들어 전달하는 서버리스 정적 웹앱입니다. 공개 주소: <https://pzsx.github.io/qrpay/>

- 모든 처리는 브라우저 안에서만 일어나고, QR 주소는 `#해시`에 담겨 서버(깃허브)로 계좌번호가 전송되지 않습니다.
- `qrcode.js` — 외부 CDN 없는 순수 JS QR 인코더(바이트 모드·오류정정 M·버전 1~15)
- `banks.js` — 24개 은행 / 28개 앱 항목의 딥링크 스킴·안드로이드 패키지·컬러 배지 데이터
- `config.js` — 광고 슬롯 `AD_CONFIG` (기본 `enabled: false`)
- `app.js` — 생성기 화면, 송금 화면(`#v=1&b=...`), 포스터 PNG(1080×1350)·미니 3×5cm PNG(900×1500, 아크릴 키링 인쇄용, 메모가 제목, 콘텐츠 전체 `MINI_SCALE` 0.9배 축소·QR 모둘 정수 픽셀) 저장, 최근 사용 앱 정렬

## 광고 슬롯 활성화 (5줄)

1. `config.js`를 열고 `enabled: false`를 `enabled: true`로 바꿉니다.
2. `type`을 `'iframe'`(쿠팡 파트너스 배너) · `'adsense'`(애드센스) · `'html'` · `'script'` 중 하나로 고릅니다.
3. 쿠팡 파트너스는 `src`에 배너 iframe 주소를, 애드센스는 `adsenseClient`·`adsenseSlot`을, 직접 코드는 `html` 또는 `scriptSrc`를 채웁니다.
4. `main`에 커밋·푸시하면 생성기 화면과 송금 화면 하단(`#ad-generator`, `#ad-pay`) 슬롯에 바로 표시됩니다.
5. 다시 숨기려면 `enabled: false`로 되돌리면 됩니다.
