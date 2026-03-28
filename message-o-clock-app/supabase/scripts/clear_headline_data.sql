-- 출시 전 헤드라인 데이터 초기화
-- 실행 방법: Supabase 대시보드 → SQL Editor → 새 쿼리 → 아래 붙여넣기 → Run

-- 메시지(헤드라인) 전체 삭제
DELETE FROM messages_message_o_clock;

-- 랭킹용 사용자 통계 초기화
DELETE FROM users_message_o_clock;
