import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/supabase";

export interface RankingUser {
  user_key: number;
  display_name: string;
  message_count: number;
  hour_slots: number[];
  slotCount?: number;
}

export function useMessageCountRanking(limit = 10) {
  const [ranking, setRanking] = useState<RankingUser[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRanking = useCallback(async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("users_message_o_clock")
      .select("user_key, display_name, message_count, hour_slots")
      .order("message_count", { ascending: false })
      .limit(limit);

    if (error) {
      console.error(error);
      setRanking([]);
    } else {
      setRanking(data || []);
    }

    setLoading(false);
  }, [limit]);

  useEffect(() => {
    void fetchRanking();
  }, [fetchRanking]);

  return { ranking, loading, refetch: fetchRanking };
}

export function useHourSlotRanking(limit = 10) {
  const [ranking, setRanking] = useState<RankingUser[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRanking = useCallback(async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("users_message_o_clock")
      .select("user_key, display_name, message_count, hour_slots")
      .limit(200);

    if (error) {
      setRanking([]);
      setLoading(false);
      return;
    }

    const withSlotCount = (data || []).map((user) => ({
      ...user,
      slotCount: (user.hour_slots || []).length,
    }));

    withSlotCount.sort((firstUser, secondUser) => {
      const firstSlotCount = firstUser.slotCount ?? 0;
      const secondSlotCount = secondUser.slotCount ?? 0;
      return secondSlotCount - firstSlotCount;
    });

    setRanking(withSlotCount.slice(0, limit));
    setLoading(false);
  }, [limit]);

  useEffect(() => {
    void fetchRanking();
  }, [fetchRanking]);

  return { ranking, loading, refetch: fetchRanking };
}
