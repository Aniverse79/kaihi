# Kaihi — 会費回収・支払い管理 (2-Step Group Fee Tracker)

로그인 없이 URL 하나로 모임 회비를 수금·확인하는 2단계 회비 관리 웹앱입니다.  
기본 언어는 **일본어(`ja`)**이며, 헤더에서 **한국어(`ko`)** / **영어(`en`)**로 즉시 전환할 수 있습니다.

## 주요 기능

- **다국어 지원**: 일본어 기본 + 한국어/영어 실시간 전환 (`JPY` / `KRW` / `USD` 지원)
- **핵심 2단계 확인 흐름**
  1. **총무**: 모임명, 1인당 회비(인원별 개별 수정 가능), 은행 계좌 / PayPay 안내, 총무용 4자리 PIN 설정 후 공유 URL 생성
  2. **참가자**: 로그인 없이 링크 접속 → 본인 이름 직접 등록 및 **미납 / 송금 완료** 선택 + PayPay 표시 이름 입력
  3. **총무**: 4자리 PIN 입력 후 실제 입금 내역 대조 → **확인 완료 ✅** 원클릭 처리 (연한 연두색 강조 표시)
- **편의 기능**
  - 전체 수금 현황 진행률 바 (`확인 완료 수금액 / 총액`, 확인대기 보조 게이지 포함)
  - 전체 / 미납 / 확인대기 / 완료 필터 + 이름 검색
  - Excel 호환 UTF-8 BOM CSV 다운로드 (현재 선택 언어로 출력)
  - PWA 지원 (모바일 홈 화면 추가, 매니페스트, 서비스 워커, 앱 아이콘)

## Vercel 배포 (추천 · 무료)

1. 이 저장소를 GitHub에 Push합니다.
2. [Vercel](https://vercel.com/new)에서 해당 GitHub 저장소를 **Import** 후 배포합니다.
3. Vercel 프로젝트 → **Storage** 탭 → **Create Database** → **Neon (Serverless Postgres)** 를 선택해 프로젝트에 연결합니다 (`DATABASE_URL` / `POSTGRES_URL` 자동 주입).
   - Supabase 등 외부 PostgreSQL을 쓰려면 **Settings → Environment Variables**에 `DATABASE_URL`만 추가하면 됩니다.
4. **Deployments → Redeploy** 하면 첫 요청 시 DB 테이블이 자동 생성되며 바로 사용할 수 있습니다.

## 로컬 실행

> Node.js 24+ (로컬에서는 `DATABASE_URL`이 비어 있으면 내장 SQLite `./data/kaihi.db` 자동 사용)

```bash
npm install
npm run dev
```

Docker 배포:

```bash
docker compose up -d --build
```
