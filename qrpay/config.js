/*
 * QR 송금 — 광고 슬롯 설정
 * 기본값: 꺼짐(enabled: false). 켜면 생성기 화면과 송금 화면 하단 슬롯에 광고가 붙습니다.
 * 활성화 방법은 같은 폴더의 README.md 참고.
 */
window.AD_CONFIG = {
  enabled: false,
  // 'iframe' | 'adsense' | 'html' | 'script'
  type: 'iframe',
  // iframe: 쿠팡 파트너스 배너 등 iframe 주소
  src: '',
  // adsense: 애드센스 게시자 ID와 광고 슬롯 ID
  adsenseClient: '',
  adsenseSlot: '',
  // html: 슬롯에 그대로 넣을 HTML
  html: '',
  // script: 불러올 외부 스크립트 주소
  scriptSrc: '',
  minHeight: 100
};
