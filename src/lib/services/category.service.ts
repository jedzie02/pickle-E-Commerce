import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/services/auth.service";
import { slugify } from "@/lib/utils/slug";
import type { CategoryInput } from "@/lib/validators/catalog.validator";
import type { Category } from "@/types/domain.types";
import type { TablesUpdate } from "@/types/database.types";

export async function listCategories(options?: {
  activeOnly?: boolean;
}): Promise<Category[]> {
  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (options?.activeOnly) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to load categories: ${error.message}`);
  }
  return data ?? [];
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();
  const slug = slugify(input.name);

  if (!slug) {
    throw new Error("Category name must include letters or numbers.");
  }

  const { data, error } = await supabase
    .from("categories")
    .insert({
      name: input.name,
      slug,
      description: input.description ? input.description : null,
      sort_order: input.sortOrder,
      is_active: input.isActive,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create category.");
  }
  return data;
}

export async function updateCategory(
  id: string,
  input: Partial<CategoryInput>
): Promise<Category> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  const patch: TablesUpdate<"categories"> = {};
  if (input.name !== undefined) {
    patch.name = input.name;
    patch.slug = slugify(input.name);
  }
  if (input.description !== undefined) {
    patch.description = input.description ? input.description : null;
  }
  if (input.sortOrder !== undefined) {
    patch.sort_order = input.sortOrder;
  }
  if (input.isActive !== undefined) {
    patch.is_active = input.isActive;
  }

  const { data, error } = await supabase
    .from("categories")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to update category.");
  }
  return data;
}
