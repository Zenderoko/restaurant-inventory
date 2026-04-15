import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { Table } from '../types';

export function useTables() {
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTables = useCallback(async () => {
    const { data, error } = await supabase
      .from('tables')
      .select('*')
      .order('table_number');
    
    if (!error && data) setTables(data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchTables(); }, [fetchTables]);

  const updateTableStatus = async (tableId: string, status: Table['status']) => {
    await supabase.from('tables').update({ status }).eq('id', tableId);
    fetchTables();
  };

  return { tables, loading, refetch: fetchTables, updateTableStatus };
}