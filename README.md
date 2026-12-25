# Pzsx.github.io

Pz Lab 앱 공식 링크(Android App Links)용 GitHub Pages 사이트입니다.

| 주소 | 앱 | 패키지 |
| --- | --- | --- |
| https://pzsx.github.io/open/dualapp | 듀얼앱 설치기 | `com.pzlab.dualappinstaller` |
| https://pzsx.github.io/open/photo-frame | 디지털 액자 | `com.pzs.photoframe` |

- `/.well-known/assetlinks.json`: 두 앱의 release 서명 인증서 SHA-256 지문 (Digital Asset Links, `delegate_permission/common.handle_all_urls`)
- `/open/*/index.html`: 앱 미설치 시 보여 주는 안내 페이지(최신 GitHub Release 다운로드 링크)
- `.nojekyll`: Jekyll이 `.well-known` 폴더를 무시하지 않도록 함
