import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/supabase";

export interface MessageRow {
  id: string;
  hour_slot: number;
  slot_date: string;
  message: string;
  user_key: number;
  user_display_name: string;
  created_at: string;
}

export function useMessages(limit = 50) {
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMessages = useCallback(async () => {
    const { data, error } = await supabase
      .from("messages_message_o_clock")
      .select("*")
      .order("slot_date", { ascending: false })
      .order("hour_slot", { ascending: false })
      .limit(limit);

    if (error) {
      console.error(error);
      setMessages([]);
    } else {
      setMessages(data || []);
    }
    setLoading(false);
  }, [limit]);

  useEffect(() => {
    fetchMessages();
    const sub = supabase
      .channel("messages")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages_message_o_clock" }, fetchMessages)
      .subscribe();
    return () => {
      sub.unsubscribe();
    };
  }, [fetchMessages]);

  return { messages, loading, refetch: fetchMessages };
}
