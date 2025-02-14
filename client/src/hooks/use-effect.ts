import { useEffect as ReactUseEffect } from "react";
function useCustomEffect(callback: () => void, dependencies: any[]) {
  ReactUseEffect(() => {
    callback();
  }, dependencies);
}
export default useCustomEffect;
