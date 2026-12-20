// Guruh talabalarining bonus so'mi (ustoz va admin uchun)
import { useCallback, useEffect, useState } from "react";
import api from "../../services/axios";

export function useGroupBonus(groupId) {
  const [map, setMap] = useState({});
  const [max, setMax] = useState(100);
  const reload = useCallback(() => {
    if (!groupId) return Promise.resolve();
    return api
      .get(`/bonus/groups/${groupId}`)
      .then((r) => {
        setMap(r.data?.data || {});
        setMax(r.data?.teacher_max || 100);
      })
      .catch(() => setMap({}));
  }, [groupId]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { bonus: map, teacherMax: max, reloadBonus: reload };
}
