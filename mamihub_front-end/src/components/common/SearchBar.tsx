import { Icon } from "./Icon";
import { useState } from "react";
import { useNavigate } from "react-router";

export function SearchBar() {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  return (
    <form
      className="mamihub-search min-w-0"
      onSubmit={(event) => {
        event.preventDefault();
        navigate("/products?q=" + encodeURIComponent(query));
      }}
    >
      <div className="relative flex items-center w-full">
<button type="submit" aria-label="Tìm sản phẩm" className="absolute right-1.5 flex size-8 items-center justify-center rounded-full text-primary hover:bg-secondary-container focus-visible:outline-primary"><Icon name="search" className="text-[20px]" /></button>
        <input
          className="w-full pl-4 pr-12 py-2 bg-surface-container-low rounded-full font-body-md text-body-md text-on-surface placeholder:text-outline border border-secondary-container focus:bg-surface-container-lowest focus:outline-hidden focus:border-primary-container transition-all"
          placeholder="Tìm kiếm sản phẩm cho mẹ và bé..."
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Tìm kiếm sản phẩm"
        />
      </div>
    </form>
  );
}
