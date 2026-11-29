# 프로젝트 DKK 댓글 운영

- Cloudflare D1 Free 데이터베이스를 Worker의 `DKK_COMMENTS`에 연결하고 `0001-comments.sql`을 적용한다. 로컬에서는 Wrangler의 `d1 execute --local`로 같은 스키마를 적용한다.
- Worker에 `DKK_COMMENT_IP_KEY`와 `DKK_COMMENT_OWNER_KEY`를 서로 다른 비밀 값으로 설정한다. 운영자 키는 32자 이상 무작위로 생성하고 상세 페이지의 「운영자 작성」에 입력한다. IP 키가 바뀌면 기존 IP 작성 제한이 다음 글부터 새로 적용된다.
- 댓글 API는 Worker의 `TURNSTILE_SECRET_KEY`를 사용한다. 웹에는 이 키와 짝이 맞는 공개 사이트 키를 `NEXT_PUBLIC_DKK_COMMENT_SITE_KEY`로 설정한다. 로컬에서는 [Turnstile 공식 테스트 키](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)를 사용한다.
- Vercel 운영 배포에서는 기존 제보 API 주소와 Turnstile 공개 키를 기본으로 사용한다. 로컬에서는 `NEXT_PUBLIC_DKK_COMMENT_API_URL`로 Worker 주소를 설정한다. Worker의 `ALLOWED_ORIGINS`에는 웹 출처가 들어 있어야 한다.
- 댓글과 답글이 등록되면 제보와 같은 `DISCORD_WEBHOOK_URL`로 게임, 닉네임, 내용 미리보기와 상세 페이지의 「의견 및 제보」 링크를 보낸다. 전송에 실패하면 기존 알림 재전송을 사용한다.
