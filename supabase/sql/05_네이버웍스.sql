-- ============================================================
-- 네이버웍스 로그인 — DB 준비 (5단계)
-- SQL Editor 에 붙여넣고 RUN. 여러 번 실행해도 안전합니다.
-- ============================================================

-- ------------------------------------------------------------
-- ① 사용자 표에 네이버웍스 신원 칸 추가
-- ------------------------------------------------------------
alter table partner."사용자" add column if not exists "이메일"       text;
alter table partner."사용자" add column if not exists "네이버웍스ID" text;  -- OIDC sub (바뀌지 않는 고유값)
alter table partner."사용자" add column if not exists "최근로그인"   timestamptz;
alter table partner."사용자" add column if not exists "로그인방식"   text;   -- '네이버웍스' / '비밀번호'

-- 네이버웍스만 쓰는 계정은 비밀번호가 없을 수 있다
alter table partner."사용자" alter column "비번해시" drop not null;

comment on column partner."사용자"."이메일"       is '네이버웍스 회사 이메일. 로그인할 때 이 값으로 직원을 찾는다.';
comment on column partner."사용자"."네이버웍스ID" is '첫 로그인 때 자동으로 채워진다. 이메일이 바뀌어도 같은 사람을 알아보기 위함.';

-- 같은 이메일로 두 계정이 생기면 누구로 로그인되는지 알 수 없다
create unique index if not exists "사용자_이메일_uniq"
  on partner."사용자" (lower("이메일")) where "이메일" is not null;
create unique index if not exists "사용자_네이버웍스ID_uniq"
  on partner."사용자" ("네이버웍스ID") where "네이버웍스ID" is not null;

-- ------------------------------------------------------------
-- ② 로그인 진행 중 임시 저장소
--    state·티켓은 "원본을 저장하지 않고" 해시만 남긴다 (새어나가도 쓸 수 없게)
-- ------------------------------------------------------------
create table if not exists partner."로그인상태" (
  "상태해시"  text primary key,
  "만든시각"  timestamptz not null default now(),
  "만료시각"  timestamptz not null,
  "돌아갈곳"  text
);
comment on table partner."로그인상태" is 'OAuth state. 1회용·10분 만료. 재사용·위조를 막는다.';

create table if not exists partner."로그인티켓" (
  "티켓해시"  text primary key,
  "아이디"    text not null,
  "만든시각"  timestamptz not null default now(),
  "만료시각"  timestamptz not null
);
comment on table partner."로그인티켓" is
  '네이버웍스 인증 후 화면으로 돌려보낼 때 쓰는 1회용 교환권(60초). 실제 세션 토큰이 주소창·방문기록에 남지 않게 한다.';

alter table partner."로그인상태" enable row level security;
alter table partner."로그인티켓" enable row level security;

-- ------------------------------------------------------------
-- ③ 확인 — 이메일은 SQL 로 넣지 않습니다.
--    앱 [계정관리] 화면에서 직원별로 네이버웍스 이메일을 넣고 저장하세요.
--    퇴사자도 거기서 상태를 '정지' 로 바꾸면 됩니다.
-- ------------------------------------------------------------
select "아이디", "이름", "권한", "상태",
       coalesce("이메일", '— 계정관리에서 입력') as "네이버웍스 이메일"
from partner."사용자" order by "권한", "아이디";
