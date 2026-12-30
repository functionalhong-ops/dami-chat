# 담이랑 채팅 💌

준혁과 담이, 둘만 쓰는 1:1 실시간 채팅. 텔레그램처럼 생겼고 텍스트·이모티콘·사진·동영상을 보낼 수 있어요.

- 배포 주소: https://functionalhong-ops.github.io/dami-chat/
- 백엔드: Supabase (인증 + 실시간 + 사진·동영상 스토리지), 운동 루틴과 같은 프로젝트 재사용
- 각자 비밀번호를 설정하고 입력해야 들어갈 수 있어요. 비밀번호 조건: **8자 이상, 영문·숫자·특수기호 필수**

## 처음 한 번만 하는 설정 (Supabase)

1. [Supabase 대시보드](https://supabase.com/dashboard/project/bplxpdwdcuwqhnlaveda/sql/new) > SQL Editor 열기
2. 이 저장소의 `supabase-setup.sql` 내용을 붙여넣고 **Run**
3. Authentication > Sign In / Providers > Email 에서 **Confirm email 끄기**
   (고정 이메일 `junhyeok@dami-chat.app` / `dami@dami-chat.app` 로 가입하므로 메일 확인이 불가능해요)

그다음 배포 주소에서 각자 이름 고르고 비밀번호를 입력하면, 처음에는 그 비밀번호로 계정이 만들어지고 다음부터는 입력해서 들어가요.

## 기능

- 텍스트 / 이모티콘 (이모티콘만 보내면 크게 표시)
- 사진 (자동 압축) · 동영상 (32MB 이하), 캡션
- 실시간 수신, 읽음 표시 ✓✓, 입력 중 표시, 온라인 표시
- 날짜 구분선, 내 메시지 삭제, 비밀번호 변경, 로그아웃
- 다크 모드 자동

## 보안 메모

- 저장소가 공개라 코드에 Supabase publishable key가 들어 있지만, 이 키는 공개용이고 실제 접근은 RLS 정책이 막아요. 두 사람 계정으로 로그인해야만 메시지와 파일을 읽고 쓸 수 있어요.
- 사진·동영상은 비공개 버킷에 저장되고 서명 URL(1시간)로만 열려요.

## 푸시알림 설정 (처음 한 번)

홈 화면에 추가한 앱(iOS 16.4+)에서 상대 메시지를 푸시로 받으려면 서버 쪽 설정이 한 번 필요해요.

1. Supabase 대시보드 > SQL Editor에서 `push-setup.sql` 실행 (구독 테이블 생성)
2. Supabase 대시보드 > Edge Functions > **Deploy a new function** > 이름 `send-push`,
   `supabase/functions/send-push/index.ts` 내용을 붙여넣고 배포
3. Edge Functions > Secrets에 아래 3개 등록
   - `VAPID_PUBLIC_KEY` = `BOFjdasHfRd80J7S99QK78QC5Ci0UM3Or-dAop8RQCPkxk9t-F23Hh8l2Cal_-3DZWbuIsuiJ_nhU3xgyoyswCE`
   - `VAPID_PRIVATE_KEY` = (비밀키 — 저장소에 없음. Muse에게 물어보면 알려줘요)
   - `VAPID_SUBJECT` = `mailto:functional.hong@gmail.com`
4. 각자 홈 화면 앱을 열고 **알림 켜기** 버튼 누르기 (설정 ⋮ 안에도 있어요)

그다음부터 메시지를 보내면 상대 기기로 푸시가 가요. 비밀키는 코드/저장소에 넣지 마세요.
