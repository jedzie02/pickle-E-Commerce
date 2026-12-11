"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CsvDownloadButton({
  csvContent,
  filename,
  label = "Export CSV",
  disabled = false,
}: {
  csvContent: string;
  filename: string;
  label?: string;
  disabled?: boolean;
}) {
  function handleDownload() {
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleDownload}
      disabled={disabled}
      className="gap-1.5"
    >
      <Download className="h-3.5 w-3.5" />
      {label}
    </Button>
  );
}
