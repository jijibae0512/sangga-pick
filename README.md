# 상가픽

부산 연산동과 장전동 상가 5건의 임대 조건과 시설 정보를 제공하는 정적 사이트입니다.
검색과 관심 매물 기능은 app.js에서 구현하며 관심 목록은 브라우저에 저장됩니다.

이 폴더에서 `python3 -m http.server 8080`을 실행하고 http://localhost:8080/ 을 여세요.

[Zipfinder](https://zipfinder-ten.vercel.app/)의 공개 HTML과 CSS 기반입니다. 메인의 외관, 실내, 골목 사진은 AI로 생성한 예시 이미지이며 글꼴은 Google Fonts에서 불러옵니다.

## 회원가입과 로그인

상가픽은 이름, 국내 휴대폰 번호, 비밀번호로 가입합니다. 010 번호는 로그인 아이디로만 사용합니다. 문자 인증을 하지 않으므로 전화번호 소유권이나 본인 확인 근거로 사용할 수 없습니다. 문자나 이메일을 통한 비밀번호 재설정은 제공하지 않습니다.

- `supabase/functions/member-auth`에서 입력값을 검사하고 가입 및 로그인 시도 횟수를 제한합니다. Supabase Auth의 이메일·비밀번호 방식을 사용하고, 내부 식별용으로 무작위 `@members.invalid` 주소를 만듭니다. 연락처는 인증하지 않은 상태로 저장합니다.
- 기존 `public.users` 테이블과 `on_auth_user_created` 트리거, 본인 정보에 대한 RLS가 필요합니다. `supabase/migrations`의 변경을 반영한 후 `supabase functions deploy member-auth --no-verify-jwt`로 함수를 배포합니다. 이 함수는 세션 발급 전 호출되며 비밀번호 검증은 Supabase Auth가 수행합니다. Supabase에서 이메일 제공자와 신규 가입을 활성화해야 합니다.
- 브라우저에는 프로젝트 URL과 공개 키만 제공합니다. 관리자 키는 함수의 서버 환경에서만 읽습니다. 로그인 후 본인 정보는 `public.users`에서 조회하며 이름만 수정할 수 있습니다.
