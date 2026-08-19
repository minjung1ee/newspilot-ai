# NewsPilot AI 무료 자동 수집 설정

## 1. Firebase와 Firestore 만들기

1. Firebase Console에서 프로젝트를 생성합니다.
2. Build > Firestore Database에서 Standard edition 데이터베이스를 생성합니다.
3. 테스트 모드 대신 Production mode를 선택합니다.
4. Project Settings > Service accounts > Firebase Admin SDK에서 새 비공개 키를 생성합니다.
5. 내려받은 JSON에서 `project_id`, `client_email`, `private_key` 값을 확인합니다.

서비스 계정 JSON 파일은 프로젝트 폴더에 복사하거나 GitHub에 올리지 않습니다. 필요한 세 값만 Vercel 서버 환경 변수로 등록합니다. Firestore 클라이언트 접근은 `firestore.rules`처럼 모두 차단하고, Vercel의 Admin SDK만 접근하도록 구성합니다.

## 2. Vercel 환경 변수

Vercel 프로젝트의 Production 환경에 다음 값을 등록합니다.

```text
NCP_APIGW_API_KEY_ID
NCP_APIGW_API_KEY
FIREBASE_PROJECT_ID
FIREBASE_CLIENT_EMAIL
FIREBASE_PRIVATE_KEY
COLLECT_SECRET
OPENAI_API_KEY
OPENAI_MODEL
```

`FIREBASE_PRIVATE_KEY`는 JSON의 `private_key` 전체를 등록합니다. 줄바꿈은 실제 줄바꿈 또는 `\\n` 문자열 형태 모두 처리됩니다.

`COLLECT_SECRET`은 32자 이상의 임의 문자열을 사용합니다. 등록 후 Production으로 다시 배포합니다. Firebase Admin SDK 14 사용을 위해 Vercel 프로젝트의 Node.js Runtime은 22 이상이어야 합니다.

## 3. GitHub Actions Secrets

GitHub 저장소의 Settings > Secrets and variables > Actions에 다음 두 Repository secret을 추가합니다.

```text
NEWS_COLLECT_URL=https://YOUR-PROJECT.vercel.app/api/collect-news
NEWS_COLLECT_SECRET=Vercel의 COLLECT_SECRET과 동일한 값
```

GitHub에는 Firebase 서비스 계정이나 네이버 API 키를 등록할 필요가 없습니다.

## 4. 최초 실행과 확인

1. GitHub 저장소의 Actions > Collect latest news로 이동합니다.
2. Run workflow로 한 번 수동 실행합니다.
3. Firebase Console의 Firestore Data에서 `news_articles` 컬렉션에 데이터가 들어왔는지 확인합니다.
4. 배포된 사이트를 새로 열어 수집된 기사가 표시되는지 확인합니다.

이후 workflow는 UTC 기준 짝수 시간 정각에 실행됩니다. GitHub Actions의 예약 실행은 혼잡도에 따라 늦어질 수 있습니다.
