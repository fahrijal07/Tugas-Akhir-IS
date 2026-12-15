"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";

// Kotak cari yang mengarah ke katalog (?q=...). Dipakai di navbar dan hero.
export function SearchBox({ large = false }: { large?: boolean }) {
  const router = useRouter();
  const { t } = usePrefs();
  const [value, setValue] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = value.trim();
    router.push(q ? `/customer/catalog?q=${encodeURIComponent(q)}` : "/customer/catalog");
  }

  return (
    <form className={large ? "cp-search cp-search-lg" : "cp-search"} onSubmit={submit} role="search">
      <Search size={large ? 20 : 17} aria-hidden="true" />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={t.search}
        aria-label={t.search}
      />
      {value && (
        <button type="button" className="cp-search-clear" onClick={() => setValue("")} aria-label={t.clear}>
          <X size={16} />
        </button>
      )}
    </form>
  );
}
