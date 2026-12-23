import { useCallback, useEffect, useState } from "react";
import { loadBook } from "./tradingService";

export default function useBook() {
  const [book, setBook] = useState({ accounts: [], trades: [], loading: true, error: null, setupNeeded: false });

  const reload = useCallback(async () => {
    const res = await loadBook();
    setBook({
      accounts: res.accounts || [],
      trades: res.trades || [],
      loading: false,
      error: res.success ? null : res.error.message,
      setupNeeded: !!res.setupNeeded,
    });
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...book, reload };
}
