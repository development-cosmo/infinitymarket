import React, { useState, useRef, useEffect, useCallback } from "react";
import styles from "./SearchTable.module.scss";
import classNames from "classnames";
import { Search } from "./Search";
import { marketplaceService } from "@/api/marketplaceService";
import { Spinner } from "reactstrap";

export function SearchTable() {
  const inputRef = useRef(null);
  const debounceRef = useRef(null);

  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    inputRef.current?.focus();
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const executeSearch = useCallback(async (query) => {
    const term = query.trim();
    if (!term) {
      setResults([]);
      setLoading(false);
      setHasSearched(false);
      return;
    }

    setLoading(true);
    setHasSearched(true);
    try {
      const response = await marketplaceService.getCatalog({}, term, 1, null, 40);
      const items = Array.isArray(response) ? response : (response?.results || []);
      setResults(items);
    } catch (err) {
      console.error("[SearchTable] Error en búsqueda de productos:", err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleInputChange = (e) => {
    const value = e.target.value;
    setSearch(value);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!value.trim()) {
      setResults([]);
      setLoading(false);
      setHasSearched(false);
      return;
    }

    setLoading(true);
    debounceRef.current = setTimeout(() => {
      executeSearch(value);
    }, 300);
  };

  return (
    <>
      <div className={styles.searchTable}>
        <div style={{ position: "relative", width: "100%" }}>
          <input
            ref={inputRef}
            onChange={handleInputChange}
            value={search}
            placeholder="Buscar por nombre, código o marca..."
            aria-label="Buscar productos por nombre, código o marca"
            className={styles.searchOption}
          />
          {loading && (
            <div
              style={{
                position: "absolute",
                right: "1rem",
                top: "50%",
                transform: "translateY(-50%)",
              }}
            >
              <Spinner size="sm" color="primary" />
            </div>
          )}
        </div>
      </div>

      {hasSearched && (
        <div className={styles.busqueda}>
          <Search products={results} />
        </div>
      )}
    </>
  );
}
