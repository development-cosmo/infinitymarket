/**
 * src/components/Common/RouteLoadingSpinner.js
 * Spinner circular en azul índigo con card de vidrio opaco translúcido (Frosted Glass).
 * Implementa debounce de 120ms y limpieza estricta de temporizadores (React Doctor Compliant).
 */

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/router";

export function RouteLoadingSpinner() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    const handleStart = (url) => {
      if (url !== router.asPath) {
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          setLoading(true);
        }, 120);
      }
    };

    const handleStop = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setLoading(false);
    };

    router.events.on("routeChangeStart", handleStart);
    router.events.on("routeChangeComplete", handleStop);
    router.events.on("routeChangeError", handleStop);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      router.events.off("routeChangeStart", handleStart);
      router.events.off("routeChangeComplete", handleStop);
      router.events.off("routeChangeError", handleStop);
    };
  }, [router]);

  if (!loading) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        zIndex: 99999,
        pointerEvents: "none",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.75rem",
        padding: "1.5rem 2.25rem",
        backgroundColor: "rgba(248, 250, 252, 0.78)",
        backdropFilter: "blur(16px) saturate(180%)",
        WebkitBackdropFilter: "blur(16px) saturate(180%)",
        borderRadius: "1.25rem",
        border: "1px solid rgba(255, 255, 255, 0.6)",
        boxShadow: "0 16px 36px -8px rgba(79, 70, 229, 0.18), 0 0 0 1px rgba(255, 255, 255, 0.5)",
        minWidth: "150px",
      }}
    >
      <div
        style={{
          width: "46px",
          height: "46px",
          border: "4px solid rgba(79, 70, 229, 0.16)",
          borderTopColor: "#4f46e5",
          borderRadius: "50%",
          animation: "uva-route-spin 0.8s linear infinite",
          filter: "drop-shadow(0 2px 8px rgba(79, 70, 229, 0.25))",
        }}
      />
      <span
        style={{
          color: "#4338ca",
          fontWeight: 700,
          fontSize: "0.95rem",
          letterSpacing: "0.6px",
          textTransform: "uppercase",
        }}
      >
        Cargando...
      </span>
      <style>{`
        @keyframes uva-route-spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
