/* QR 송금 — 은행·앱 딥링크 데이터 (24개 은행 / 28개 앱 항목)
 * 안드로이드 패키지·딥링크 스킴은 실기기 검증 데이터를 그대로 사용합니다.
 * 외부 이미지 없이 컬러 이니셜 원형 배지(BADGES)를 사용합니다. */
window.QRPAY_BANKS = [
  {
    "code": "004",
    "name": "국민은행",
    "copyName": "국민은행",
    "alias": [
      "KB",
      "국민",
      "kb",
      "kookmin"
    ],
    "tier": 1,
    "category": "시중은행",
    "icon": "kb",
    "prefill": false,
    "scheme": {
      "ios": "kbbank://",
      "android": "kbbank://call"
    },
    "androidPackage": "com.kbstar.kbbank",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "088",
    "name": "신한은행",
    "copyName": "신한은행",
    "alias": [
      "신한",
      "shinhan"
    ],
    "tier": 1,
    "category": "시중은행",
    "icon": "shinhan",
    "prefill": false,
    "scheme": {
      "ios": "shinhanSol://",
      "android": "shinhansol://"
    },
    "androidPackage": "com.shinhan.sbanking",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "020",
    "name": "우리은행",
    "copyName": "우리은행",
    "alias": [
      "우리",
      "woori"
    ],
    "tier": 1,
    "category": "시중은행",
    "icon": "woori",
    "prefill": false,
    "scheme": {
      "ios": "NewSmartPib://",
      "android": "wooribank://"
    },
    "androidPackage": "com.wooribank.smart.npib",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "081",
    "name": "하나은행",
    "copyName": "하나은행",
    "alias": [
      "하나",
      "KEB",
      "hana"
    ],
    "tier": 1,
    "category": "시중은행",
    "icon": "hana",
    "prefill": false,
    "scheme": {
      "ios": "hanabank-oqf://",
      "android": "hanabank-oqf://"
    },
    "androidPackage": "com.hanabank.oqf",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "011",
    "name": "NH농협은행",
    "copyName": "농협은행",
    "alias": [
      "농협",
      "NH",
      "nonghyup",
      "올원뱅크",
      "allone"
    ],
    "tier": 1,
    "category": "특수은행",
    "icon": "nh",
    "prefill": false,
    "scheme": {
      "ios": null,
      "android": null
    },
    "androidPackage": null,
    "schemeVerified": false,
    "iosSchemeVerified": false,
    "apps": [
      {
        "id": "nhbank",
        "label": "NH스마트뱅킹",
        "scheme": {
          "ios": "newnhsmartbanking://",
          "android": "newnhsmartbanking://"
        },
        "androidPackage": "nh.smart.banking",
        "schemeVerified": true,
        "iosSchemeVerified": true
      },
      {
        "id": "nhcok",
        "label": "NH콕뱅크",
        "scheme": {
          "ios": "nhcok://",
          "android": "nhcok://"
        },
        "androidPackage": "nh.smart.nhcok",
        "schemeVerified": true,
        "iosSchemeVerified": true
      },
      {
        "id": "nhallone",
        "label": "NH올원뱅크",
        "scheme": {
          "ios": "nhallone://",
          "android": "nhallone://"
        },
        "androidPackage": "com.nonghyup.nhallonebank",
        "schemeVerified": true,
        "iosSchemeVerified": true
      }
    ]
  },
  {
    "code": "003",
    "name": "IBK기업은행",
    "copyName": "기업은행",
    "alias": [
      "기업은행",
      "IBK"
    ],
    "tier": 1,
    "category": "특수은행",
    "icon": "ibk",
    "prefill": false,
    "scheme": {
      "ios": "ionebank://",
      "android": "ionebank://"
    },
    "androidPackage": "com.ibk.android.ionebank",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "090",
    "name": "카카오뱅크",
    "copyName": "카카오뱅크",
    "alias": [
      "카카오",
      "kakaobank"
    ],
    "tier": 1,
    "category": "인터넷은행",
    "icon": "kakaobank",
    "prefill": false,
    "scheme": {
      "ios": "kakaobank://",
      "android": "kakaobank://"
    },
    "androidPackage": "com.kakaobank.channel",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "092",
    "name": "토스뱅크",
    "copyName": "토스뱅크",
    "alias": [
      "토스",
      "toss",
      "tossbank"
    ],
    "tier": 1,
    "category": "인터넷은행",
    "icon": "tossbank",
    "prefill": true,
    "scheme": {
      "ios": "supertoss://send?accountNo={계좌번호}",
      "android": "supertoss://send?accountNo={계좌번호}"
    },
    "androidPackage": null,
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "089",
    "name": "케이뱅크",
    "copyName": "케이뱅크",
    "alias": [
      "케이뱅크",
      "kbank"
    ],
    "tier": 1,
    "category": "인터넷은행",
    "icon": "kbank",
    "prefill": false,
    "scheme": {
      "ios": "ukbanksmartbankrelay://",
      "android": "ukbanksmartbankshortcut://"
    },
    "androidPackage": "com.kbankwith.smartbank",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "023",
    "name": "SC제일은행",
    "copyName": "제일은행",
    "alias": [
      "SC제일",
      "제일은행",
      "SC"
    ],
    "tier": 1,
    "category": "시중은행",
    "icon": "sc",
    "prefill": false,
    "scheme": {
      "ios": "scbmobile://",
      "android": "scbmobile://"
    },
    "androidPackage": "com.scbank.ma30",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "027",
    "name": "씨티은행",
    "copyName": "한국씨티은행",
    "alias": [
      "씨티",
      "citibank",
      "citi"
    ],
    "tier": 1,
    "category": "시중은행",
    "icon": "citi",
    "prefill": false,
    "scheme": {
      "ios": "citimobileapp://",
      "android": "citimobileapp://smartpay"
    },
    "androidPackage": "kr.co.citibank.citimobile",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "071",
    "name": "우체국",
    "copyName": "우체국뱅킹",
    "alias": [
      "우체국예금",
      "postbank"
    ],
    "tier": 1,
    "category": "특수은행",
    "icon": "post",
    "prefill": false,
    "scheme": {
      "ios": "com.epost.psf.sd://",
      "android": "com.epost.psf.sd://"
    },
    "androidPackage": "com.epost.psf.sdsi",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "032",
    "name": "부산은행",
    "copyName": "부산은행",
    "alias": [
      "BNK부산"
    ],
    "tier": 2,
    "category": "지방은행",
    "icon": "busan",
    "prefill": false,
    "scheme": {
      "ios": "bslink://call",
      "android": "bslink://call"
    },
    "androidPackage": "kr.co.busanbank.mbp",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "039",
    "name": "경남은행",
    "copyName": "경남은행",
    "alias": [
      "BNK경남"
    ],
    "tier": 2,
    "category": "지방은행",
    "icon": "gyeongnam",
    "prefill": false,
    "scheme": {
      "ios": "kakaoed1616004f7cc49ecf503b70e9221365://kakaolink",
      "android": "alopex://psb"
    },
    "androidPackage": "com.knb.psb",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "034",
    "name": "광주은행",
    "copyName": "광주은행",
    "alias": [],
    "tier": 2,
    "category": "지방은행",
    "icon": "gwangju",
    "prefill": false,
    "scheme": {
      "ios": "kakao6ec8812a5d4d44c18cadd24f2dd65eca://kakaolink",
      "android": "kjbank://asb"
    },
    "androidPackage": "com.kjbank.asb.pbanking",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "037",
    "name": "전북은행",
    "copyName": "전북은행",
    "alias": [],
    "tier": 2,
    "category": "지방은행",
    "icon": "jeonbuk",
    "prefill": false,
    "scheme": {
      "ios": "jbprivatebank://",
      "android": "jbprivatebank://"
    },
    "androidPackage": "kr.co.jbbank.privatebank",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "035",
    "name": "제주은행",
    "copyName": "제주은행",
    "alias": [],
    "tier": 2,
    "category": "지방은행",
    "icon": "jeju",
    "prefill": false,
    "scheme": {
      "ios": "newjbanksmart://action",
      "android": "newjbanksmart://action"
    },
    "androidPackage": "com.jejubank.smartnew",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "031",
    "name": "iM뱅크",
    "copyName": "iM뱅크",
    "alias": [
      "대구은행",
      "iM"
    ],
    "tier": 2,
    "category": "지방은행",
    "icon": "im",
    "prefill": false,
    "scheme": {
      "ios": "mbanking://open",
      "android": "mbanking://open"
    },
    "androidPackage": "kr.co.dgb.dgbm",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "002",
    "name": "산업은행",
    "copyName": "산업은행",
    "alias": [
      "KDB",
      "산은"
    ],
    "tier": 2,
    "category": "특수은행",
    "icon": "kdb",
    "prefill": false,
    "scheme": {
      "ios": "smartkdb://",
      "android": "smartkdbnvs://"
    },
    "androidPackage": "co.kr.kdb.android.smartkdb",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "007",
    "name": "수협은행",
    "copyName": "수협은행",
    "alias": [
      "Sh수협"
    ],
    "tier": 2,
    "category": "특수은행",
    "icon": "suhyup",
    "prefill": false,
    "scheme": {
      "ios": "kakao4251fde6ccd98c9326127797ddd3aad0://kakaolink",
      "android": "suhyuppsmb://suhyuplink"
    },
    "androidPackage": "com.suhyup.psmb",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "045",
    "name": "새마을금고",
    "copyName": "새마을금고",
    "alias": [
      "MG새마을금고",
      "MG"
    ],
    "tier": 3,
    "category": "상호금융",
    "icon": "mg",
    "prefill": false,
    "scheme": {
      "ios": "kfccsb://",
      "android": "kfccsb://"
    },
    "androidPackage": "com.smg.spbs",
    "schemeVerified": true,
    "iosSchemeVerified": true
  },
  {
    "code": "048",
    "name": "신협",
    "copyName": "신협",
    "alias": [
      "신용협동조합"
    ],
    "tier": 3,
    "category": "상호금융",
    "icon": "shinhyup",
    "prefill": false,
    "scheme": {
      "ios": null,
      "android": "cuonbank://onbank.cu.co.kr?SCHEME_ACTION=REQUEST_SCHEME_WIDGET_TRANSFER&SCHEME_PARAM="
    },
    "androidPackage": "kr.co.cu.onbank",
    "schemeVerified": true,
    "iosSchemeVerified": false
  },
  {
    "code": "012",
    "name": "지역농협·축협",
    "copyName": "농협은행",
    "alias": [
      "단위농협",
      "지역농협",
      "축협"
    ],
    "tier": 3,
    "category": "상호금융",
    "icon": "nhcoop",
    "prefill": false,
    "scheme": {
      "ios": null,
      "android": null
    },
    "androidPackage": null,
    "schemeVerified": false,
    "iosSchemeVerified": false,
    "apps": [
      {
        "id": "nhcok",
        "label": "NH콕뱅크",
        "scheme": {
          "ios": "nhcok://",
          "android": "nhcok://"
        },
        "androidPackage": "nh.smart.nhcok",
        "schemeVerified": true,
        "iosSchemeVerified": true
      },
      {
        "id": "nhbank",
        "label": "NH스마트뱅킹",
        "scheme": {
          "ios": "newnhsmartbanking://",
          "android": "newnhsmartbanking://"
        },
        "androidPackage": "nh.smart.banking",
        "schemeVerified": true,
        "iosSchemeVerified": true
      },
      {
        "id": "nhallone",
        "label": "NH올원뱅크",
        "scheme": {
          "ios": "nhallone://",
          "android": "nhallone://"
        },
        "androidPackage": "com.nonghyup.nhallonebank",
        "schemeVerified": true,
        "iosSchemeVerified": true
      }
    ]
  },
  {
    "code": "050",
    "name": "SBI저축은행",
    "copyName": "저축은행",
    "alias": [
      "SBI",
      "사이다뱅크",
      "SBI저축",
      "sbi",
      "saidabank"
    ],
    "tier": 3,
    "category": "저축은행",
    "icon": "savingbank",
    "prefill": false,
    "scheme": {
      "ios": "saidabank://deep_link_url",
      "android": "sbi://sbi_url"
    },
    "androidPackage": "com.sbi.saidabank",
    "schemeVerified": true,
    "iosSchemeVerified": true
  }
];

window.QRPAY_BADGES = {
  "kb": {
    "bg": "#FFBC00",
    "fg": "#201600",
    "text": "KB"
  },
  "shinhan": {
    "bg": "#0046FF",
    "fg": "#FFFFFF",
    "text": "신한"
  },
  "woori": {
    "bg": "#0067AC",
    "fg": "#FFFFFF",
    "text": "우리"
  },
  "hana": {
    "bg": "#008485",
    "fg": "#FFFFFF",
    "text": "하나"
  },
  "nh": {
    "bg": "#009A44",
    "fg": "#FFFFFF",
    "text": "NH"
  },
  "nhcoop": {
    "bg": "#009A44",
    "fg": "#FFFFFF",
    "text": "NH"
  },
  "ibk": {
    "bg": "#0060A9",
    "fg": "#FFFFFF",
    "text": "IBK"
  },
  "kakaobank": {
    "bg": "#FFE100",
    "fg": "#201600",
    "text": "카뱅"
  },
  "tossbank": {
    "bg": "#3182F6",
    "fg": "#FFFFFF",
    "text": "토스"
  },
  "kbank": {
    "bg": "#E11D48",
    "fg": "#FFFFFF",
    "text": "케이"
  },
  "sc": {
    "bg": "#007A5E",
    "fg": "#FFFFFF",
    "text": "SC"
  },
  "citi": {
    "bg": "#003B70",
    "fg": "#FFFFFF",
    "text": "씨티"
  },
  "post": {
    "bg": "#D6001C",
    "fg": "#FFFFFF",
    "text": "우체국"
  },
  "busan": {
    "bg": "#0B4EA2",
    "fg": "#FFFFFF",
    "text": "부산"
  },
  "gyeongnam": {
    "bg": "#1D4ED8",
    "fg": "#FFFFFF",
    "text": "경남"
  },
  "gwangju": {
    "bg": "#D2232A",
    "fg": "#FFFFFF",
    "text": "광주"
  },
  "jeonbuk": {
    "bg": "#1E3A8A",
    "fg": "#FFFFFF",
    "text": "전북"
  },
  "jeju": {
    "bg": "#0E7490",
    "fg": "#FFFFFF",
    "text": "제주"
  },
  "im": {
    "bg": "#004C97",
    "fg": "#FFFFFF",
    "text": "iM"
  },
  "kdb": {
    "bg": "#1F4E9C",
    "fg": "#FFFFFF",
    "text": "KDB"
  },
  "suhyup": {
    "bg": "#0B5FA5",
    "fg": "#FFFFFF",
    "text": "수협"
  },
  "mg": {
    "bg": "#007A3D",
    "fg": "#FFFFFF",
    "text": "MG"
  },
  "shinhyup": {
    "bg": "#1D6FB8",
    "fg": "#FFFFFF",
    "text": "신협"
  },
  "savingbank": {
    "bg": "#475569",
    "fg": "#FFFFFF",
    "text": "저축"
  }
};
