"use client";

import { useState } from "react";
import { Provider } from "react-redux";
import { makeStore } from "./store";

// Creates the store once for this client session and shares it with the tree.
// The lazy initializer runs a single time per mounted provider.
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store] = useState(() => makeStore());
  return <Provider store={store}>{children}</Provider>;
}
