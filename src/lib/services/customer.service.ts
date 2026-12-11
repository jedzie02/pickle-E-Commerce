import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/services/auth.service";

export interface CustomerSummary {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  created_at: string;
  order_count: number;
  total_spent_centavos: number;
}

export async function listCustomersWithStats(): Promise<CustomerSummary[]> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  const [{ data: profiles, error: profErr }, { data: orders, error: ordErr }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, email, full_name, phone, created_at")
        .eq("role", "customer")
        .order("created_at", { ascending: false }),
      supabase
        .from("orders")
        .select("user_id, payment_status, total_centavos"),
    ]);

  if (profErr) throw new Error(profErr.message);
  if (ordErr) throw new Error(ordErr.message);

  const statsMap = new Map<
    string,
    { orderCount: number; totalSpentCentavos: number }
  >();

  for (const ord of orders ?? []) {
    if (!ord.user_id) continue;
    const cur = statsMap.get(ord.user_id) ?? {
      orderCount: 0,
      totalSpentCentavos: 0,
    };
    statsMap.set(ord.user_id, {
      orderCount: cur.orderCount + 1,
      totalSpentCentavos:
        cur.totalSpentCentavos +
        (ord.payment_status === "paid" ? ord.total_centavos : 0),
    });
  }

  return (profiles ?? []).map((p) => {
    const st = statsMap.get(p.id) ?? {
      orderCount: 0,
      totalSpentCentavos: 0,
    };
    return {
      id: p.id,
      email: p.email,
      full_name: p.full_name,
      phone: p.phone,
      created_at: p.created_at,
      order_count: st.orderCount,
      total_spent_centavos: st.totalSpentCentavos,
    };
  });
}
