# 상가픽

부산 연산동과 장전동 상가 5건의 임대 조건과 시설 정보를 제공하는 정적 사이트입니다.
검색과 관심 매물 기능은 app.js에서 구현하며 관심 목록은 브라우저에 저장됩니다.

이 폴더에서 `python3 -m http.server 8080`을 실행하고 http://localhost:8080/ 을 여세요.

[Zipfinder](https://zipfinder-ten.vercel.app/)의 공개 HTML과 CSS 기반입니다. 메인의 외관, 실내, 골목 사진은 AI로 생성한 예시 이미지이며 글꼴은 Google Fonts에서 불러옵니다.

## 회원가입과 로그인

홈페이지의 회원가입, 로그인, 문자 인증, 회원정보 수정, 로그아웃은 Supabase JS 2.120.1을 사용합니다. 설정이 비어 있으면 입력폼만 열리며 가입과 로그인 요청은 전송되지 않습니다.

- Supabase에서 Phone 인증을 활성화합니다. 문자 인증을 사용하는 경우 SMS 발송 서비스가 필요합니다.
- 가입 시 이름은 Auth 메타데이터의 `name`에 전달하며, 연락처는 국제번호 형식으로 변환합니다. 가입 트리거로 `auth.users`에서 `public.users(id, name, phone)`로 복사하는 구성을 전제로 합니다. RLS로 본인 행만 조회하고 본인 이름만 수정하도록 제한합니다. 가입 후 이름은 `public.users.name`을 기준으로 표시합니다.
- `supabase-config.js`에 프로젝트 URL과 브라우저용 Publishable key만 설정하고 재배포합니다. 이 파일은 공개됩니다. 비밀 키와 DB 비밀번호는 절대 넣지 마세요.
