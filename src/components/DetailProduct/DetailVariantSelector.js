import React from "react";

export function DetailVariantSelector({
  availableAttributes,
  attributeOptions,
  selections,
  onSelect,
}) {
  if (!availableAttributes || availableAttributes.length === 0) return null;

  return (
    <div style={{ margin: "1rem auto", maxWidth: "340px", textAlign: "left" }}>
      {availableAttributes.map((attrName) => {
        const options = attributeOptions[attrName] || [];
        if (options.length === 0) return null;
        return (
          <div key={attrName} style={{ marginBottom: "0.75rem" }}>
            <label
              style={{
                fontSize: "0.85rem",
                fontWeight: 700,
                textTransform: "uppercase",
                color: "#36404b",
              }}
            >
              {attrName}:{" "}
              <span style={{ color: "#4f46e5" }}>
                {selections[attrName] || "Seleccionar"}
              </span>
            </label>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "0.4rem",
                marginTop: "0.25rem",
              }}
            >
              {options.map((option) => {
                const isSelected = selections[attrName] === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onSelect(attrName, option)}
                    style={{
                      padding: "0.35rem 0.75rem",
                      fontSize: "0.85rem",
                      fontWeight: isSelected ? 700 : 500,
                      borderRadius: "0.35rem",
                      border: isSelected
                        ? "2px solid #4f46e5"
                        : "1px solid #d1d5db",
                      backgroundColor: isSelected ? "#eef2ff" : "#ffffff",
                      color: isSelected ? "#4338ca" : "#374151",
                      cursor: "pointer",
                      transition:
                        "border-color 0.15s ease, background-color 0.15s ease",
                    }}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
