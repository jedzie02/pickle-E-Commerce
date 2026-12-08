"use client";

import { useActionState } from "react";
import {
  createCategoryAction,
  toggleCategoryActiveAction,
  type CatalogActionState,
} from "@/app/actions/catalog.actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Category } from "@/types/domain.types";

const initialState: CatalogActionState = {};

export function CategoryManager({ categories }: { categories: Category[] }) {
  const [state, formAction, isPending] = useActionState(
    createCategoryAction,
    initialState
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Add Category</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Category Name</Label>
              <Input
                id="cat-name"
                name="name"
                required
                placeholder="e.g. Pickleball Paddles"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">Description</Label>
              <Input
                id="cat-desc"
                name="description"
                placeholder="Optional short description"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-sort">Sort Order</Label>
              <Input
                id="cat-sort"
                name="sortOrder"
                type="number"
                min={0}
                defaultValue={0}
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-neutral-700">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked
                className="h-4 w-4 rounded border-neutral-300"
              />
              Active on storefront
            </label>

            {state.error ? (
              <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                {state.error}
              </p>
            ) : null}

            {state.successMessage ? (
              <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                {state.successMessage}
              </p>
            ) : null}

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Saving..." : "Create Category"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All Categories ({categories.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {categories.length === 0 ? (
            <p className="text-sm text-neutral-500">
              No categories yet. Add categories like Pickleball Paddles, Balls, Bags, or Grips.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
                  <tr>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Slug</th>
                    <th className="py-2 pr-4">Order</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {categories.map((cat) => (
                    <tr key={cat.id}>
                      <td className="py-3 pr-4 font-medium text-neutral-900">
                        {cat.name}
                      </td>
                      <td className="py-3 pr-4 text-neutral-500">{cat.slug}</td>
                      <td className="py-3 pr-4 text-neutral-600">
                        {cat.sort_order}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={
                            cat.is_active
                              ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                              : "rounded-full bg-neutral-200 px-2.5 py-0.5 text-xs font-medium text-neutral-700"
                          }
                        >
                          {cat.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <form action={toggleCategoryActiveAction}>
                          <input type="hidden" name="id" value={cat.id} />
                          <input
                            type="hidden"
                            name="nextActive"
                            value={String(!cat.is_active)}
                          />
                          <Button type="submit" variant="outline" size="sm">
                            {cat.is_active ? "Deactivate" : "Activate"}
                          </Button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
