# 한국법경영학회 홈페이지

- `content/`: 공지, 임원진, 자료실, 정관 등 홈페이지에 실리는 내용
- `src/`, `build.mjs`: 디자인과 페이지 생성

## 공개 순서

저장소가 비공개인 동안에는 배포가 실행되지 않습니다.

1. 저장소를 공개(Public)로 바꿉니다.
2. 저장소 Settings > Pages에서 Source를 GitHub Actions로 정합니다.
3. Actions > 홈페이지 배포에서 Run workflow를 누릅니다. 이후에는 저장할 때마다 자동으로 배포됩니다.

## 도메인 연결 (klnba.or.kr)

1. 도메인을 등록합니다.
2. 홈페이지를 공개한 뒤 저장소 Settings > Pages의 Custom domain에 `klnba.or.kr`을 넣습니다.
3. 도메인 업체의 DNS 설정에 아래 값을 넣습니다.

| 종류 | 호스트 | 값 |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | james-moo.github.io |

4. 인증서가 준비되면 Enforce HTTPS를 켭니다.
5. `content/site.json`의 domain에 `klnba.or.kr`을 넣습니다.

## 공지 올리기

Pages CMS에서 '공지사항'을 열고 새 글을 저장하면 홈페이지가 자동으로 다시 만들어집니다. 분류를 '외부 소식'이나 '회원동정'으로 고르면 첫 화면의 해당 칸에, 나머지는 '학회 소식' 칸에 실립니다.

## 내 컴퓨터에서 만들기

`npm install` 후 `npm run build -- --preview`를 실행하면 한 파일로 된 미리보기가 만들어집니다.
