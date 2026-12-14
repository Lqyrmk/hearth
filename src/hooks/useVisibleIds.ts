import { useEffect } from "react";
import { useUi } from "@/stores/ui";

/** 把当前视图的行顺序交给全局键盘导航。 */
export function useVisibleIds(ids: string[]): void {
  const setVisibleIds = useUi((state) => state.setVisibleIds);

  useEffect(() => {
    setVisibleIds(ids);
  }, [ids, setVisibleIds]);

  useEffect(() => () => setVisibleIds([]), [setVisibleIds]);
}
